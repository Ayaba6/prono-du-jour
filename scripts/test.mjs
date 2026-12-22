// Tests rapides de la logique (sans réseau) : npm test
import assert from 'node:assert';
import { calibrate, pUnderOrEqual, modelProbs, oddsInfo, decide, bestCoupon, expectedGoals, couponMessage } from './lib.mjs';

assert(Math.abs(pUnderOrEqual(3, 2.0) - 0.857) < 0.002, 'Poisson');
const xg = expectedGoals({ teams: {
  home: { league: { goals: { for: { average: { home: '1.8' } }, against: { average: { home: '1.2' } } } } },
  away: { league: { goals: { for: { average: { away: '1.4' } }, against: { average: { away: '1.6' } } } } } } });
assert(Math.abs(xg.lh - 1.7) < 1e-9 && Math.abs(xg.la - 1.3) < 1e-9);
const p = modelProbs(xg);
assert(p.btts > 0.5 && p.btts < 0.65 && p.u35 > 0.6 && Math.abs(p.o25 + p.u25 - 1) < 1e-9, 'probas ' + JSON.stringify(p));

const oi = oddsInfo([{ bookmakers: [
  { name: 'A', bets: [{ id: 8, name: 'Both Teams Score', values: [{ value: 'Yes', odd: '1.70' }, { value: 'No', odd: '2.10' }] },
                      { id: 5, name: 'Goals Over/Under', values: [{ value: 'Under 3.5', odd: '1.40' }, { value: 'Over 3.5', odd: '2.90' }] }] },
  { name: 'B', bets: [{ id: 8, name: 'Both Teams Score', values: [{ value: 'Yes', odd: '1.80' }, { value: 'No', odd: '2.00' }] }] }] }]);
assert.strictEqual(oi.btts.best, 1.8); assert.strictEqual(oi.btts.bk, 'B'); assert(oi.btts.market > 0.5 && oi.btts.market < 0.6);
assert.strictEqual(oi.u35.best, 1.4);

const mk = (id, fx, market, pm, pk, odd) => {
  const pa = (pm + pk) / 2;
  const c = { id, fixture_id: fx, market, p_model: pm, p_market: pk, p_avg: pa, best_odd: odd, bookmaker: 'X', value: pa - 1 / odd,
    home: 'H' + fx, away: 'A' + fx, league: 'L', kickoff: '2026-12-22T18:00:00Z' };
  [c.decision, c.reason] = decide(c); return c;
};
const cs = [mk('1_btts', 1, 'btts', 0.72, 0.62, 1.75), mk('2_u35', 2, 'u35', 0.80, 0.70, 1.62), mk('3_btts', 3, 'btts', 0.60, 0.58, 1.6), mk('4_u35', 4, 'u35', 0.9, 0.6, 1.5)];
assert.strictEqual(cs[0].decision, 'Retenu', cs[0].reason);
assert.strictEqual(cs[1].decision, 'Retenu', cs[1].reason);
assert.strictEqual(cs[2].decision, 'Écarté');
assert.strictEqual(cs[3].decision, 'Écarté', 'désaccord');
const best = bestCoupon(cs);
assert(best && best.sel.length === 2 && best.odds > 2.2 && best.odds <= 3.0, 'coupon');
console.log(couponMessage('Coupon du jour', best, 'https://exemple.app'));
// Pari simple quand aucune paire n'est possible
const solo = bestCoupon([mk('5_o25', 5, 'o25', 0.68, 0.58, 2.0)]);
assert(solo && solo.type === 'simple' && solo.sel.length === 1, 'pari simple');
assert.strictEqual(oi.o25.best, null);
// Calibration : le modèle trop optimiste est ramené aux taux observés
assert(Math.abs(calibrate('btts', 0.72, { btts: 0.72 }) - 0.607) < 0.01, 'calib btts');
assert(calibrate('u35', 0.87, {}) < 0.80, 'calib u35');
assert(Math.abs(calibrate('btts_no', 0.28, { btts: 0.72 }) - 0.393) < 0.01, 'calib btts_no');
console.log('\nTous les tests passent ✅');
