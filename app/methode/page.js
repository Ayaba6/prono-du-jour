const STEPS = [
  ['Marchés', 'Les 2 équipes marquent (oui/non), moins de 3,5, moins de 2,5 et plus de 2,5 buts, chacun avec sa plage de cotes.'],
  ['Notre modèle', 'Buts attendus calculés à partir des moyennes domicile/extérieur des deux équipes (loi de Poisson). Il faut au moins 65 %. La probabilité est ensuite corrigée avec les taux réellement observés sur 14 478 matchs (le modèle brut est trop optimiste).'],
  ['Le marché', 'Probabilité moyenne des bookmakers, sans leur marge. Notre modèle et le marché ne doivent pas s’écarter de plus de 15 points.'],
  ['Value', 'La moyenne (modèle corrigé + marché) doit dépasser d’au moins 2 points la probabilité supposée par la meilleure cote (1 ÷ cote). Seuil validé par backtest.'],
  ['Coupon', '2 matchs, cote totale 2,2 à 3,0. Sinon, un pari simple (cote 1,70–2,40, value +5 minimum). Si rien ne passe : pas de coupon.'],
  ['Mise', '2 % de la bankroll actuelle. Pause si elle baisse de 20 %. On ne juge qu’après 30 coupons.'],
];

export default function Methode() {
  return (
    <main className="pg">
      <h2>La méthode</h2>
      {STEPS.map(([t, d], i) => (
        <div className="step" key={t}><b className="n">{i + 1}</b><div><b>{t}</b><br />{d}</div></div>
      ))}
      <p className="sub">Données : API-Football. Coupon du jour à 9h45, coupon du moment vers 11h, 14h, 17h et 20h, résultats cochés à 8h15. Aucun pronostic n’est garanti.</p>
    </main>
  );
}
