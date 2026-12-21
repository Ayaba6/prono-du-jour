import { fr, pct } from '../../lib/data.js';

export function Selection({ s }) {
  return (
    <article className="sel">
      <div className="meta">{s.heure} · {s.championnat}</div>
      <h3>{s.match}</h3>
      <div className="pari">{s.marche}</div>
      <div className="kv">
        <div><span>Meilleure cote</span><b>{fr(s.cote)}</b></div>
        <div><span>Cote minimale</span><b>{fr(s.coteMin)}</b></div>
        <div><span>Notre modèle</span><b>{pct(s.probaModele)}</b></div>
        <div><span>Marché</span><b>{pct(s.probaMarche)}</b></div>
      </div>
      {s.bookmaker && <p className="meta">Meilleure cote chez {s.bookmaker}</p>}
    </article>
  );
}

export function Hero({ dark, small, title, c }) {
  const none = !c || c.status === 'rien';
  return (
    <header className={'hero' + (dark ? ' dark' : '')}>
      <div className="in">
        <small>{small}</small>
        <h1>{title}</h1>
        <div className="ticket">
          <div><span>Cote totale</span><b className="num">{none ? '–' : fr(c.odds)}</b></div>
          <div><span>Chances estimées</span><b className="num">{none ? '–' : pct(c.prob)}</b></div>
          <div><span>Mise</span><b className="num">{none ? '0' : fr(c.stake)}</b></div>
        </div>
        <p className="verdict">
          {!c ? '' : none ? 'Aucun match ne passe la méthode. On ne joue pas.'
            : `Value : ${Math.round((c.prob - 1 / c.odds) * 100)} points au-dessus de la cote.`}
        </p>
      </div>
    </header>
  );
}
