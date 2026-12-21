import { q, fr, fdate } from '../../lib/data.js';

export const revalidate = 60;

export default async function Bilan() {
  const { rows, error } = await q('coupons', 'status=eq.jouer&order=date.desc,created_at.desc&limit=200');
  const played = rows.filter(c => c.result === 'Gagné' || c.result === 'Perdu');
  const w = played.filter(c => c.result === 'Gagné');
  const b = played.reduce((s, c) => s + (c.result === 'Gagné' ? (c.stake || 200) * (c.odds - 1) : -(c.stake || 200)), 0);
  return (
    <main className="pg">
      <h2>Bilan</h2>
      <p className="sub">Tous les coupons proposés (jour et moment), mise de 200 FCFA chacun. Ce bilan compte aussi ceux que tu n’as pas joués.</p>
      {error && <p className="err">{error}</p>}
      <div className="bilan">
        <div><b className="num">{played.length}</b><span>coupons réglés</span></div>
        <div><b className="num">{played.length ? Math.round(w.length / played.length * 100) + ' %' : '–'}</b><span>réussite</span></div>
        <div><b className="num">{(b > 0 ? '+' : '') + Math.round(b).toLocaleString('fr-FR')}</b><span>bénéfice (FCFA)</span></div>
      </div>
      <h2>Historique</h2>
      {!rows.length && <p className="sub">Aucun coupon pour l’instant.</p>}
      {rows.map(c => (
        <div className="row" key={c.id}>
          <div>{fdate(c.date)} · {c.kind === 'jour' ? 'du jour' : c.slot}<br /><small>{c.selections.map(s => s.match).join(' + ')}</small></div>
          <div className={'r ' + (c.result === 'Gagné' ? 'res-w' : c.result === 'Perdu' ? 'res-l' : '')}>{c.result || 'En attente'}<br /><small>cote {fr(c.odds)}</small></div>
        </div>
      ))}
    </main>
  );
}
