import pandas as pd, numpy as np, itertools, json
d = pd.read_pickle('matches.pkl')
d['season'] = d.Season.map({'data(2).zip': '2023-24', 'data(1).zip': '2024-25', 'data.zip': '2025-26'})
out = {}

# ---------- 1. Calibration du modèle (tous marchés) ----------
cal = []
for mk in ['btts', 'o25', 'u25', 'u35']:
    p, w = d['p_' + mk], d['w_' + mk]
    for lo in np.arange(0.40, 0.95, 0.05):
        s = (p >= lo) & (p < lo + 0.05)
        if s.sum() >= 60:
            cal.append(dict(marche=mk, tranche=f'{lo:.0%}-{lo+0.05:.0%}', n=int(s.sum()), predit=round(p[s].mean(), 3), reel=round(w[s].mean(), 3)))
out['calibration'] = cal

# ---------- 2. Paris simples o25 / u25 avec cotes réelles ----------
rows = []
for mk, oc, ac in [('o25', 'O25', 'AO25'), ('u25', 'U25', 'AU25')]:
    x = d.dropna(subset=[oc, ac]).copy()
    x['pm'] = x['p_' + mk]; x['mm'] = x['m_' + mk]; x['w'] = x['w_' + mk]
    x['odd_best'] = x[oc]; x['odd_avg'] = x[ac]
    rows.append(x.assign(mk=mk)[['Date', 'League', 'season', 'HomeTeam', 'AwayTeam', 'mk', 'pm', 'mm', 'w', 'odd_best', 'odd_avg']])
bets = pd.concat(rows, ignore_index=True)

def roi(s, oddcol='odd_best'):
    if len(s) == 0: return dict(n=0)
    gain = np.where(s.w, s[oddcol] - 1, -1)
    return dict(n=int(len(s)), reussite=round(s.w.mean(), 3), cote_moy=round(s[oddcol].mean(), 2), roi=round(gain.mean(), 4))

out['baseline'] = {mk: {'meilleure_cote': roi(bets[bets.mk == mk]), 'cote_moyenne': roi(bets[bets.mk == mk], 'odd_avg')} for mk in ['o25', 'u25']}

grid = []
for mode in ['modele', 'moyenne']:
    for minp in [0.50, 0.55, 0.60, 0.65, 0.70]:
        for minv in [0.0, 0.03, 0.05, 0.08, 0.10, 0.15]:
            for gap in [None, 0.15, 0.10]:
                b = bets.copy()
                b['p'] = b.pm if mode == 'modele' else (b.pm + b.mm) / 2
                s = b[(b.pm >= minp) & (b.p - 1 / b.odd_best >= minv)]
                if gap is not None: s = s[(s.pm - s.mm).abs() <= gap]
                r = roi(s); r2 = roi(s, 'odd_avg')
                if r['n'] >= 100:
                    grid.append(dict(mode=mode, minp=minp, minv=minv, gap=gap, n=r['n'], reussite=r['reussite'], cote=r['cote_moy'],
                                     roi_best=r['roi'], roi_avg=r2['roi'],
                                     roi_par_saison={k: roi(g)['roi'] for k, g in s.groupby('season')}))
grid.sort(key=lambda g: -g['roi_best'])
out['grille_top'] = grid[:15]
out['grille_regle_actuelle'] = [g for g in grid if g['mode'] == 'moyenne' and g['minp'] == 0.65 and g['minv'] == 0.05 and g['gap'] == 0.15]

# ---------- 3. Par championnat (règle actuelle, 2 marchés) ----------
b = bets.copy(); b['p'] = (b.pm + b.mm) / 2
cur = b[(b.pm >= 0.65) & (b.p - 1 / b.odd_best >= 0.05) & ((b.pm - b.mm).abs() <= 0.15)]
out['par_championnat_regle_actuelle'] = {lg: roi(g) for lg, g in cur.groupby('League')}
out['par_marche_regle_actuelle'] = {mk: roi(g) for mk, g in cur.groupby('mk')}

# Marché seul : parier la sélection où le marché est le plus sûr (pour comparer)
for th in [0.60, 0.65, 0.70]:
    s = b[b.mm >= th]
    out[f'marche_seul_{int(th*100)}'] = roi(s)

# ---------- 4. Coupon de 2 matchs par jour ----------
def coupons(sel, lo=2.2, hi=3.0, oddcol='odd_best'):
    res = []
    for day, g in sel.groupby(sel.Date.dt.date):
        g = g.drop_duplicates(['HomeTeam', 'AwayTeam'])
        best = None
        for (_, a), (_, c) in itertools.combinations(g.iterrows(), 2):
            if a.HomeTeam == c.HomeTeam: continue
            o = a[oddcol] * c[oddcol]
            if not (lo <= o <= hi): continue
            ev = a.p * c.p * o
            if best is None or ev > best[0]: best = (ev, o, a.w and c.w)
        if best: res.append(dict(day=day, odd=best[1], win=bool(best[2])))
    r = pd.DataFrame(res)
    if r.empty: return dict(jours=0)
    gain = np.where(r.win, r.odd - 1, -1)
    # bankroll : 10 000, mise 2 % de la bankroll courante
    bk = 10000.0; low = bk
    for g_ in gain:
        bk += bk * 0.02 * g_; low = min(low, bk)
    return dict(jours_avec_coupon=len(r), jours_total=int(sel.Date.dt.date.nunique()), reussite=round(r.win.mean(), 3), cote_moy=round(r.odd.mean(), 2),
                roi=round(gain.mean(), 4), bankroll_finale=round(bk), bankroll_min=round(low))

out['coupon_regle_actuelle'] = coupons(cur)
best_rule = out['grille_top'][0]
bb = bets.copy(); bb['p'] = bb.pm if best_rule['mode'] == 'modele' else (bb.pm + bb.mm) / 2
bs = bb[(bb.pm >= best_rule['minp']) & (bb.p - 1 / bb.odd_best >= best_rule['minv'])]
if best_rule['gap'] is not None: bs = bs[(bs.pm - bs.mm).abs() <= best_rule['gap']]
out['coupon_meilleure_regle'] = coupons(bs)
out['nb_matchs'] = int(len(d)); out['periode'] = [str(d.Date.min().date()), str(d.Date.max().date())]
json.dump(out, open('resultats.json', 'w'), ensure_ascii=False, indent=1, default=str)
print(json.dumps({k: out[k] for k in ['baseline', 'grille_regle_actuelle', 'par_marche_regle_actuelle', 'coupon_regle_actuelle', 'coupon_meilleure_regle', 'marche_seul_65']}, ensure_ascii=False, indent=1, default=str))
print('TOP', json.dumps(out['grille_top'][:8], ensure_ascii=False, default=str))
