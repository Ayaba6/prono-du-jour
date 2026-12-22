"""Backtest de la méthode sur les données football-data.co.uk.
Usage : python backtest.py <dossier contenant les CSV ou ZIP>
Modèle : buts attendus = moyenne(attaque dom. à domicile, défense ext. à l'extérieur) etc.,
calculés uniquement sur les matchs déjà joués avant la date (pas de triche).
"""
import sys, glob, os, zipfile, io, math, itertools
import pandas as pd

LEAGUES = {'E0':'Premier League','E1':'Championship','E2':'League One','E3':'League Two','SC0':'Écosse','D1':'Bundesliga','D2':'2. Bundesliga',
 'I1':'Serie A','I2':'Serie B','SP1':'Liga','SP2':'Liga 2','F1':'Ligue 1','F2':'Ligue 2','N1':'Eredivisie','B1':'Belgique','P1':'Portugal','T1':'Turquie','G1':'Grèce'}
MIN_GAMES = 5

def load(folder):
    frames = []
    for path in glob.glob(os.path.join(folder, '**', '*'), recursive=True):
        if path.endswith('.zip'):
            with zipfile.ZipFile(path) as z:
                for n in z.namelist():
                    code = os.path.splitext(os.path.basename(n))[0]
                    if code in LEAGUES:
                        frames.append(read(z.read(n), code, os.path.basename(path)))
        elif path.endswith('.csv'):
            code = os.path.splitext(os.path.basename(path))[0]
            if code in LEAGUES:
                frames.append(read(open(path, 'rb').read(), code, os.path.dirname(path)))
    df = pd.concat(frames, ignore_index=True)
    return df.sort_values('Date').reset_index(drop=True)

def read(raw, code, season):
    d = pd.read_csv(io.BytesIO(raw), encoding='latin-1', on_bad_lines='skip')
    d = d.dropna(subset=['HomeTeam', 'AwayTeam', 'FTHG', 'FTAG'])
    d['Date'] = pd.to_datetime(d['Date'], dayfirst=True, errors='coerce')
    d['League'] = LEAGUES[code]; d['Season'] = season
    # meilleures cotes de clôture si dispo, sinon moyennes / Pinnacle / Bet365
    def col(*names):
        for n in names:
            if n in d.columns: return pd.to_numeric(d[n], errors='coerce')
        return pd.Series([float('nan')] * len(d))
    d['O25'] = col('MaxC>2.5', 'Max>2.5', 'PC>2.5', 'P>2.5', 'B365C>2.5', 'B365>2.5')
    d['U25'] = col('MaxC<2.5', 'Max<2.5', 'PC<2.5', 'P<2.5', 'B365C<2.5', 'B365<2.5')
    d['AO25'] = col('AvgC>2.5', 'Avg>2.5', 'BbAv>2.5'); d['AU25'] = col('AvgC<2.5', 'Avg<2.5', 'BbAv<2.5')
    return d[['Date', 'League', 'Season', 'HomeTeam', 'AwayTeam', 'FTHG', 'FTAG', 'O25', 'U25', 'AO25', 'AU25']]

def pois_le(n, l):
    return sum(math.exp(-l) * l ** k / math.factorial(k) for k in range(n + 1))

def add_model(df):
    hist = {}  # (league, season, team) -> lists
    rows = []
    for r in df.itertuples():
        kh, ka = (r.League, r.Season, r.HomeTeam), (r.League, r.Season, r.AwayTeam)
        h, a = hist.get(kh, {'hf': [], 'ha': []}), hist.get(ka, {'af': [], 'aa': []})
        hf, ha, af, aa = h.get('hf', []), h.get('ha', []), a.get('af', []), a.get('aa', [])
        if min(len(hf), len(af)) >= MIN_GAMES:
            lh = max(0.2, (sum(hf) / len(hf) + sum(aa) / len(aa)) / 2)
            la = max(0.2, (sum(af) / len(af) + sum(ha) / len(ha)) / 2)
            rows.append((r.Index, lh, la))
        hist.setdefault(kh, {}).setdefault('hf', []).append(r.FTHG); hist[kh].setdefault('ha', []).append(r.FTAG)
        hist.setdefault(ka, {}).setdefault('af', []).append(r.FTAG); hist[ka].setdefault('aa', []).append(r.FTHG)
    m = pd.DataFrame(rows, columns=['i', 'lh', 'la']).set_index('i')
    df = df.join(m).dropna(subset=['lh'])
    t = df.lh + df.la
    df['p_btts'] = (1 - (-df.lh).apply(math.exp)) * (1 - (-df.la).apply(math.exp))
    df['p_u25'] = t.apply(lambda l: pois_le(2, l)); df['p_o25'] = 1 - df.p_u25
    df['p_u35'] = t.apply(lambda l: pois_le(3, l))
    g = df.FTHG + df.FTAG
    df['w_btts'] = (df.FTHG > 0) & (df.FTAG > 0); df['w_o25'] = g >= 3; df['w_u25'] = g <= 2; df['w_u35'] = g <= 3
    # probabilité « marché » sans marge
    df['m_o25'] = (1 / df.AO25) / (1 / df.AO25 + 1 / df.AU25); df['m_u25'] = 1 - df.m_o25
    return df

if __name__ == '__main__':
    df = add_model(load(sys.argv[1] if len(sys.argv) > 1 else 'raw'))
    df.to_pickle('matches.pkl')
    print(len(df), 'matchs avec modèle')
