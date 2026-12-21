import { q, todayLocal, fdate } from '../lib/data.js';
import { Hero, Selection } from './components/CouponView.js';

export const revalidate = 60;

export default async function Page() {
  const { rows, error } = await q('coupons', 'kind=eq.jour&order=date.desc&limit=1');
  const c = rows[0];
  const isToday = c && c.date === todayLocal();
  return (
    <>
      <Hero small={c ? fdate(c.date) + (isToday ? '' : ' (pas encore de coupon aujourd’hui)') : 'Aucun coupon'}
        title={c && c.status === 'rien' ? 'Pas de coupon aujourd’hui' : 'Coupon du jour'} c={c} />
      <main>
        {error && <p className="err">{error}</p>}
        {(c?.selections || []).map((s, i) => <Selection key={i} s={s} />)}
        {c?.note && <p className="sub">{c.note}</p>}
        {c?.status === 'jouer' && (
          <div className="check"><b>Avant de jouer :</b> vérifie chez ton bookmaker que chaque cote est au moins égale à la « cote minimale ». Sinon, ne joue pas ce match.</div>
        )}
        {c?.result && c.status === 'jouer' && <p>Résultat : <b className={c.result === 'Gagné' ? 'res-w' : c.result === 'Perdu' ? 'res-l' : ''}>{c.result}</b></p>}
      </main>
    </>
  );
}
