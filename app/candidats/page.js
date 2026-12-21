import Link from 'next/link';
import { q, fr, pct, fdate, MARKET } from '../../lib/data.js';

export const revalidate = 60;

function rate(a) {
  const d = a.filter(c => c.result === 'Oui' || c.result === 'Non');
  return d.length ? `${Math.round(d.filter(c => c.result === 'Oui').length / d.length * 100)} % (${d.length})` : '–';
}

export default async function Candidats({ searchParams }) {
  const f = (await searchParams)?.f || 'tous';
  const { rows, error } = await q('candidates', 'order=date.desc,kickoff.asc&limit=600');
  const shown = f === 'tous' ? rows : rows.filter(c => c.decision === f);
  const days = [...new Set(shown.map(c => c.date))];
  return (
    <main className="pg">
      <h2>Candidats</h2>
      <p className="sub">Tous les matchs étudiés, retenus ou écartés, avec la raison. Les résultats sont cochés automatiquement le lendemain.</p>
      {error && <p className="err">{error}</p>}
      <div className="stats">
        <div><b className="num">{rate(rows.filter(c => c.decision === 'Retenu'))}</b><span>réussite des retenus</span></div>
        <div><b className="num">{rate(rows.filter(c => c.decision !== 'Retenu'))}</b><span>réussite des écartés</span></div>
        <div><b className="num">{rate(rows.filter(c => c.market === 'btts' && c.decision === 'Retenu'))}</b><span>retenus « les 2 marquent »</span></div>
        <div><b className="num">{rate(rows.filter(c => c.market === 'u35' && c.decision === 'Retenu'))}</b><span>retenus « moins de 3,5 »</span></div>
      </div>
      <div className="filt">
        {[['tous', 'Tous'], ['Retenu', 'Retenus'], ['Écarté', 'Écartés']].map(([k, l]) => (
          <Link key={k} href={k === 'tous' ? '/candidats' : `/candidats?f=${encodeURIComponent(k)}`} aria-current={f === k}>{l}</Link>
        ))}
      </div>
      {!shown.length && <p className="sub">Aucun candidat pour l’instant.</p>}
      {days.map(d => (
        <section key={d}>
          <div className="day">{fdate(d)}</div>
          {shown.filter(c => c.date === d).map(c => (
            <div key={c.id} className={'c' + (c.decision === 'Retenu' ? ' ok' : '')}>
              <div className="top"><span className="m">{c.home} – {c.away}</span><span className="tag">{c.decision}</span></div>
              <div className="p"><span>{new Date(c.kickoff).toLocaleTimeString('fr-FR', { timeZone: 'Africa/Ouagadougou', hour: '2-digit', minute: '2-digit' })} · {c.league}</span><span>{MARKET[c.market]}</span></div>
              <div className="p">
                <span>Modèle <b>{pct(c.p_model)}</b></span><span>Marché <b>{pct(c.p_market)}</b></span>
                <span>Cote <b>{fr(c.best_odd)}</b></span>
                {typeof c.value === 'number' && <span>Value <b>{c.value > 0 ? '+' : ''}{Math.round(c.value * 100)}</b></span>}
              </div>
              <div className="why">{c.reason}</div>
              {c.result && <div className={c.result === 'Oui' ? 'res-w' : 'res-l'}>{c.result === 'Oui' ? 'Passé' : 'Raté'}{c.score ? ` (${c.score})` : ''}</div>}
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
