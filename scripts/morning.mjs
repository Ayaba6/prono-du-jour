// Passage du matin : récupère les matchs du jour, calcule les candidats et le coupon du jour.
import {
  api, apiCalls, sbUpsert, telegram, localDate, localHour, expectedGoals, modelProbs, oddsInfo, calibrate,
  decide, bestCoupon, selectionOf, couponMessage, LEAGUES, RULES, MARKETS,
} from './lib.mjs';

const today = localDate();
const appUrl = process.env.APP_URL || '';

const fixtures = await api('fixtures', { date: today, timezone: 'Africa/Ouagadougou' });
const upcoming = fixtures
  .filter(f => LEAGUES[f.league.id] && f.fixture.status.short === 'NS')
  .filter(f => localHour(new Date(f.fixture.date)) >= RULES.firstKickoffHour)
  .sort((a, b) => new Date(a.fixture.date) - new Date(b.fixture.date))
  .slice(0, RULES.maxCandidates);

console.log(`${fixtures.length} matchs au total, ${upcoming.length} retenus pour analyse.`);

const cands = [];
for (const f of upcoming) {
  const id = f.fixture.id;
  let pred, odds;
  // Cotes d'abord : sans cotes, inutile de dépenser un appel « predictions »
  try { odds = await api('odds', { fixture: id }); } catch (e) { console.error(e.message); continue; }
  if (!odds.length) continue;
  try { [pred] = await api('predictions', { fixture: id }); } catch (e) { console.error(e.message); continue; }
  const xg = expectedGoals(pred);
  if (!xg) continue;
  const probs = modelProbs(xg), oi = oddsInfo(odds);
  for (const market of Object.keys(MARKETS)) {
    const p_raw = probs[market], p_model = calibrate(market, p_raw, probs), p_market = oi[market].market, best_odd = oi[market].best;
    const p_avg = p_market !== null ? (p_model + p_market) / 2 : p_model;
    const c = {
      id: `${id}_${market}`, date: today, fixture_id: id, kickoff: f.fixture.date,
      league: LEAGUES[f.league.id], home: f.teams.home.name, away: f.teams.away.name, market,
      p_raw, p_model: +p_model.toFixed(3), p_market: p_market !== null ? +p_market.toFixed(3) : null, p_avg: +p_avg.toFixed(3),
      best_odd, bookmaker: oi[market].bk, value: best_odd ? +(p_avg - 1 / best_odd).toFixed(3) : null,
      xg_home: +xg.lh.toFixed(2), xg_away: +xg.la.toFixed(2),
    };
    [c.decision, c.reason] = decide(c);
    cands.push(c);
  }
}

await sbUpsert('candidates', cands.map(({ p_raw, ...c }) => ({ ...c, result: null })));

const coupon = bestCoupon(cands);
await sbUpsert('coupons', [{
  id: `${today}_jour`, date: today, kind: 'jour',
  status: coupon ? 'jouer' : 'rien', odds: coupon ? +coupon.odds.toFixed(2) : null, prob: coupon ? +coupon.prob.toFixed(3) : null,
  stake: RULES.stake, selections: coupon ? coupon.sel.map(selectionOf) : [],
  candidate_ids: coupon ? coupon.sel.map(c => c.id) : [],
  note: coupon ? (coupon.type === 'simple' ? 'Pari simple : aucune paire ne passe, une seule sélection très solide.' : `${cands.filter(c => c.decision === 'Retenu').length} sélections passent la méthode.`) : 'Aucun match ne passe la méthode.',
  result: coupon ? 'En attente' : null,
}]);

await telegram(couponMessage('Coupon du jour', coupon, appUrl));
console.log(`Terminé. ${cands.length} candidats, ${apiCalls()} appels API.`);
