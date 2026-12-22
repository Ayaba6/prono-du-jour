// Récupère les scores et coche automatiquement candidats et coupons (jours précédents).
import { api, sbSelect, sbPatch, telegram } from './lib.mjs';

const open = await sbSelect('candidates', 'result=is.null&select=id,fixture_id,market,kickoff&order=kickoff.asc&limit=200');
const past = open.filter(c => new Date(c.kickoff).getTime() < Date.now() - 3 * 3600e3);
const ids = [...new Set(past.map(c => c.fixture_id))];

const scores = {};
for (let i = 0; i < ids.length; i += 20) {
  const res = await api('fixtures', { ids: ids.slice(i, i + 20).join('-') });
  for (const f of res) if (['FT', 'AET', 'PEN'].includes(f.fixture.status.short)) scores[f.fixture.id] = f.score?.fulltime || f.goals;
}

const resultOf = {};
for (const c of past) {
  const s = scores[c.fixture_id];
  if (!s || s.home === null) continue;
  const t = s.home + s.away, both = s.home > 0 && s.away > 0;
  const win = { btts: both, btts_no: !both, u35: t <= 3, u25: t <= 2, o25: t >= 3 }[c.market];
  resultOf[c.id] = win ? 'Oui' : 'Non';
  await sbPatch('candidates', c.id, { result: resultOf[c.id], score: `${s.home}-${s.away}` });
}

const coupons = await sbSelect('coupons', 'result=eq.En%20attente&select=*');
let lines = [];
for (const cp of coupons) {
  const all = (cp.candidate_ids || []).map(id => resultOf[id]);
  let res = null;
  if (all.includes('Non')) res = 'Perdu';
  else if (all.length && all.every(r => r === 'Oui')) res = 'Gagné';
  if (!res) continue;
  await sbPatch('coupons', cp.id, { result: res });
  lines.push(`${cp.kind === 'jour' ? 'Coupon du jour' : 'Coupon ' + cp.slot} du ${cp.date} : ${res}`);
}
if (lines.length) await telegram('Résultats :\n' + lines.join('\n'));
console.log(`${Object.keys(resultOf).length} candidats cochés, ${lines.length} coupons réglés.`);
