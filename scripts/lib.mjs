import { LEAGUES, MARKETS, RULES, TIMEZONE, CALIBRATION } from '../config/settings.mjs';

const env = (k, req = true) => {
  const v = process.env[k];
  if (req && !v) throw new Error(`Variable d'environnement manquante : ${k}`);
  return v;
};

// ---------- Dates (fuseau local) ----------
export function localDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function localTime(d) {
  return new Intl.DateTimeFormat('fr-FR', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' }).format(d).replace(':', 'h');
}
export function localHour(d) {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', hour12: false }).format(d));
}

// ---------- API-Football ----------
let calls = 0;
export async function api(path, params = {}) {
  const url = new URL('https://v3.football.api-sports.io/' + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const r = await fetch(url, { headers: { 'x-apisports-key': env('API_FOOTBALL_KEY') } });
  calls++;
  if (!r.ok) throw new Error(`API-Football ${path} : HTTP ${r.status}`);
  const j = await r.json();
  if (j.errors && Object.keys(j.errors).length) throw new Error(`API-Football ${path} : ${JSON.stringify(j.errors)}`);
  return j.response || [];
}
export const apiCalls = () => calls;

// ---------- Supabase (REST) ----------
function sbHeaders(extra = {}) {
  const key = env('SUPABASE_SERVICE_KEY');
  return { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...extra };
}
export async function sbUpsert(table, rows) {
  if (!rows.length) return;
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${table}?on_conflict=id`, {
    method: 'POST', headers: sbHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(rows),
  });
  if (!r.ok) throw new Error(`Supabase upsert ${table} : ${r.status} ${await r.text()}`);
}
export async function sbSelect(table, query) {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${table}?${query}`, { headers: sbHeaders() });
  if (!r.ok) throw new Error(`Supabase select ${table} : ${r.status} ${await r.text()}`);
  return r.json();
}
export async function sbPatch(table, id, data) {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH', headers: sbHeaders({ Prefer: 'return=minimal' }), body: JSON.stringify(data),
  });
  if (!r.ok) throw new Error(`Supabase patch ${table} : ${r.status} ${await r.text()}`);
}

// ---------- Telegram ----------
export async function telegram(text) {
  const token = env('TELEGRAM_BOT_TOKEN', false), chat = env('TELEGRAM_CHAT_ID', false);
  if (!token || !chat) { console.log('[Telegram non configuré]\n' + text); return; }
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
  });
  if (!r.ok) console.error('Telegram :', r.status, await r.text());
}

// ---------- Modèle de Poisson ----------
const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
export const poisson = (k, l) => Math.exp(-l) * l ** k / fact(k);
export const pUnderOrEqual = (n, l) => { let s = 0; for (let k = 0; k <= n; k++) s += poisson(k, l); return s; };

const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

// Buts attendus à partir des moyennes domicile/extérieur fournies par /predictions
export function expectedGoals(pred) {
  const h = pred?.teams?.home?.league?.goals, a = pred?.teams?.away?.league?.goals;
  if (!h || !a) return null;
  const hFor = num(h.for?.average?.home) ?? num(h.for?.average?.total);
  const hAg = num(h.against?.average?.home) ?? num(h.against?.average?.total);
  const aFor = num(a.for?.average?.away) ?? num(a.for?.average?.total);
  const aAg = num(a.against?.average?.away) ?? num(a.against?.average?.total);
  if ([hFor, hAg, aFor, aAg].some(x => x === null)) return null;
  const lh = Math.max(0.2, (hFor + aAg) / 2), la = Math.max(0.2, (aFor + hAg) / 2);
  return { lh, la };
}
export function modelProbs({ lh, la }) {
  const btts = (1 - Math.exp(-lh)) * (1 - Math.exp(-la));
  return {
    btts, btts_no: 1 - btts,
    u35: pUnderOrEqual(3, lh + la),
    u25: pUnderOrEqual(2, lh + la),
    o25: 1 - pUnderOrEqual(2, lh + la),
  };
}

// ---------- Correction du modèle (calibration) ----------
function interp(x, xs, ys) {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
}
export function calibrate(market, raw, probs) {
  if (market === 'btts_no') return 1 - interp(probs.btts, ...CALIBRATION.btts);
  return CALIBRATION[market] ? interp(raw, ...CALIBRATION[market]) : raw;
}

// ---------- Cotes : meilleure cote + probabilité « marché » sans marge ----------
export function oddsInfo(oddsResp) {
  const out = Object.fromEntries(Object.keys(MARKETS).map(k => [k, { best: null, bk: null, fair: [] }]));
  const add = (mk, yes, no, bk) => {
    if (!out[mk] || !yes) return;
    if (!out[mk].best || yes > out[mk].best) { out[mk].best = yes; out[mk].bk = bk; }
    if (no) out[mk].fair.push((1 / yes) / (1 / yes + 1 / no));
  };
  for (const item of oddsResp) for (const bk of item.bookmakers || []) for (const bet of bk.bets || []) {
    const v = Object.fromEntries((bet.values || []).map(x => [String(x.value), num(x.odd)]));
    if (bet.id === 8 || /both teams score/i.test(bet.name)) {
      add('btts', v.Yes, v.No, bk.name); add('btts_no', v.No, v.Yes, bk.name);
    } else if (bet.id === 5 || /goals over\/under/i.test(bet.name)) {
      add('u35', v['Under 3.5'], v['Over 3.5'], bk.name);
      add('u25', v['Under 2.5'], v['Over 2.5'], bk.name);
      add('o25', v['Over 2.5'], v['Under 2.5'], bk.name);
    }
  }
  for (const mk of Object.keys(out)) {
    const f = out[mk].fair;
    out[mk].market = f.length ? f.reduce((s, x) => s + x, 0) / f.length : null;
    delete out[mk].fair;
  }
  return out;
}

// ---------- Décision par candidat ----------
export function decide(c) {
  const m = MARKETS[c.market];
  const pct = x => Math.round(x * 100) + ' %';
  const raw = c.p_raw ?? c.p_model;
  if (!c.best_odd) return ['Écarté', 'Pas de cote disponible.'];
  if (c.best_odd < m.minOdd || c.best_odd > m.maxOdd) return ['Écarté', `Cote ${c.best_odd} hors plage (${m.minOdd}–${m.maxOdd}).`];
  if (raw < RULES.minModel) return ['Écarté', `Modèle sous 65 % (${pct(raw)}).`];
  if (c.p_market !== null && Math.abs(raw - c.p_market) > RULES.maxGap) return ['Écarté', `Désaccord modèle ${pct(raw)} / marché ${pct(c.p_market)}.`];
  if (c.value < RULES.minValue) return ['Écarté', `Value insuffisante (${c.value >= 0 ? '+' : ''}${Math.round(c.value * 100)} points, modèle corrigé ${pct(c.p_model)}).`];
  return ['Retenu', `Modèle ${pct(raw)} (corrigé ${pct(c.p_model)}), marché ${c.p_market !== null ? pct(c.p_market) : '–'}, meilleure cote ${c.best_odd} (${c.bookmaker}) : value +${Math.round(c.value * 100)} points.`];
}

// ---------- Construction du coupon ----------
export function bestCoupon(cands) {
  const ok = cands.filter(c => c.decision === 'Retenu');
  let best = null;
  for (let i = 0; i < ok.length; i++) for (let j = i + 1; j < ok.length; j++) {
    const a = ok[i], b = ok[j];
    if (a.fixture_id === b.fixture_id) continue;
    const odds = a.best_odd * b.best_odd;
    if (odds < RULES.couponMin || odds > RULES.couponMax) continue;
    const prob = a.p_avg * b.p_avg, ev = prob * odds;
    if (prob <= 1 / odds) continue;
    if (!best || ev > best.ev) best = { sel: [a, b], odds, prob, ev };
  }
  if (best) return { ...best, type: 'combiné' };
  // Aucune paire : meilleur pari simple, avec des exigences plus strictes
  const singles = ok.filter(c => c.best_odd >= RULES.singleMin && c.best_odd <= RULES.singleMax && c.value >= RULES.singleMinValue && (c.p_market === null || c.p_market >= 1 / c.best_odd));
  singles.sort((x, y) => y.p_avg * y.best_odd - x.p_avg * x.best_odd);
  return singles[0] ? { sel: [singles[0]], odds: singles[0].best_odd, prob: singles[0].p_avg, ev: singles[0].p_avg * singles[0].best_odd, type: 'simple' } : null;
}

export function selectionOf(c) {
  return {
    match: `${c.home} – ${c.away}`, heure: localTime(new Date(c.kickoff)), championnat: c.league,
    marche: MARKETS[c.market].label, cote: c.best_odd, bookmaker: c.bookmaker,
    coteMin: Math.round(100 / Math.max(0.01, c.p_avg - RULES.minValue)) / 100,
    probaModele: c.p_model, probaMarche: c.p_market,
  };
}

export function couponMessage(title, coupon, appUrl) {
  if (!coupon) return `${title} : aucun match ne passe la méthode. On ne joue pas.\nAucun pronostic n'est garanti.`;
  const lines = coupon.sel.map(c => {
    const s = selectionOf(c);
    return `• ${s.heure} ${s.match} — ${s.marche}\n  cote ${s.cote} (${s.bookmaker}), minimum ${s.coteMin}`;
  });
  return `${title}${coupon.type === 'simple' ? ' (pari simple)' : ''} — cote ≈ ${coupon.odds.toFixed(2)}, chances ≈ ${Math.round(coupon.prob * 100)} %\n${lines.join('\n')}\nVérifie les cotes chez ton bookmaker. Mise : 2 % de ta bankroll.${appUrl ? '\n' + appUrl : ''}\nAucun pronostic n'est garanti.`;
}

export { LEAGUES, MARKETS, RULES };
