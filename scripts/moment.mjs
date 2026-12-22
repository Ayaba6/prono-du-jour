// Passages de la journée : recalcule un coupon avec les matchs qui n'ont pas encore commencé.
// N'utilise aucun appel API-Football : il repart des candidats enregistrés le matin.
import { sbSelect, sbUpsert, telegram, localDate, localTime, bestCoupon, selectionOf, couponMessage, RULES } from './lib.mjs';

const now = new Date();
const today = localDate(now);
const appUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, '') + '/journee' : '';
const limit = new Date(now.getTime() + RULES.momentDelayMin * 60000).toISOString();

const cands = await sbSelect('candidates', `date=eq.${today}&kickoff=gte.${encodeURIComponent(limit)}&select=*`);
const coupon = bestCoupon(cands);
const hhmm = localTime(now);

await sbUpsert('coupons', [{
  id: `${today}_${hhmm.replace('h', '')}`, date: today, kind: 'moment', slot: hhmm,
  status: coupon ? 'jouer' : 'rien', odds: coupon ? +coupon.odds.toFixed(2) : null, prob: coupon ? +coupon.prob.toFixed(3) : null,
  stake: RULES.stake, selections: coupon ? coupon.sel.map(selectionOf) : [],
  candidate_ids: coupon ? coupon.sel.map(c => c.id) : [],
  note: coupon ? (coupon.type === 'simple' ? 'Pari simple sur un match restant.' : 'Matchs restants de la journée.') : 'Rien qui passe la méthode pour le reste de la journée.',
  result: coupon ? 'En attente' : null,
}]);

await telegram(couponMessage(`Coupon du moment (${hhmm})`, coupon, appUrl));
console.log(`Terminé : ${cands.length} candidats restants, coupon ${coupon ? 'trouvé' : 'aucun'}.`);
