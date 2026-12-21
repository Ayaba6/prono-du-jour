import { q, todayLocal, fr } from '../../lib/data.js';
import { Hero, Selection } from '../components/CouponView.js';

export const revalidate = 60;

export default async function Journee() {
  const today = todayLocal();
  const { rows, error } = await q('coupons', `kind=eq.moment&date=eq.${today}&order=created_at.desc`);
  const c = rows[0];
  return (
    <>
      <Hero dark small={c ? 'Mis à jour à ' + c.slot : 'Pas encore de passage aujourd’hui'}
        title={c && c.status === 'rien' ? 'Rien pour le moment' : 'Coupon du moment'} c={c} />
      <main>
        {error && <p className="err">{error}</p>}
        <p className="sub">Mis à jour vers 11h, 14h, 17h et 20h avec les matchs qui n’ont pas encore commencé.</p>
        {(c?.selections || []).map((s, i) => <Selection key={i} s={s} />)}
        {c?.status === 'jouer' && <div className="check"><b>Avant de jouer :</b> vérifie la cote minimale de chaque match. Mise : 2 % de ta bankroll.</div>}
        <h2 style={{ fontSize: 22, margin: '24px 0 6px' }}>Plus tôt aujourd’hui</h2>
        {rows.slice(1).length ? rows.slice(1).map(p => (
          <div className="row" key={p.id}>
            <div><b>{p.slot}</b><br /><small>{p.status === 'rien' ? 'aucun coupon' : p.selections.map(s => s.match).join(' + ')}</small></div>
            <div className="r">{p.status === 'rien' ? '' : 'cote ' + fr(p.odds)}</div>
          </div>
        )) : <p className="sub">Rien d’autre aujourd’hui.</p>}
      </main>
    </>
  );
}
