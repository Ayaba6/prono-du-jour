// Réglages de la méthode. Modifie ces valeurs ici, pas dans le code.

// Championnats suivis (identifiants API-Football). Vérifie/complète la liste
// sur https://dashboard.api-football.com > Leagues si un championnat manque.
export const LEAGUES = {
  39: 'Angleterre – Premier League',
  40: 'Angleterre – Championship',
  140: 'Espagne – Liga',
  141: 'Espagne – Liga 2',
  135: 'Italie – Serie A',
  136: 'Italie – Serie B',
  78: 'Allemagne – Bundesliga',
  79: 'Allemagne – 2. Bundesliga',
  80: 'Allemagne – 3. Liga',
  61: 'France – Ligue 1',
  62: 'France – Ligue 2',
  88: 'Pays-Bas – Eredivisie',
  89: 'Pays-Bas – Eerste Divisie',
  144: 'Belgique – Pro League',
  94: 'Portugal – Liga',
  203: 'Turquie – Süper Lig',
  204: 'Turquie – 1. Lig',
  179: 'Écosse – Premiership',
  207: 'Suisse – Super League',
  218: 'Autriche – Bundesliga',
  119: 'Danemark – Superliga',
  103: 'Norvège – Eliteserien',
  113: 'Suède – Allsvenskan',
  // Ajouts pour avoir plus de choix (championnats actifs en hiver surtout)
  41: 'Angleterre – League One',
  42: 'Angleterre – League Two',
  197: 'Grèce – Super League',
  106: 'Pologne – Ekstraklasa',
  345: 'Tchéquie – 1. Liga',
  210: 'Croatie – HNL',
  283: 'Roumanie – Liga I',
  307: 'Arabie saoudite – Pro League',
  188: 'Australie – A-League',
  253: 'États-Unis – MLS',
  71: 'Brésil – Série A',
  128: 'Argentine – Liga Profesional',
  98: 'Japon – J1 League',
};

export const TIMEZONE = 'Africa/Ouagadougou';

export const MARKETS = {
  btts: { label: 'Les 2 équipes marquent – Oui', minOdd: 1.55, maxOdd: 2.10 },
  btts_no: { label: 'Les 2 équipes marquent – Non', minOdd: 1.55, maxOdd: 2.30 },
  u35: { label: 'Moins de 3,5 buts', minOdd: 1.35, maxOdd: 2.40 },
  o25: { label: 'Plus de 2,5 buts', minOdd: 1.55, maxOdd: 2.20 },
  u25: { label: 'Moins de 2,5 buts', minOdd: 1.60, maxOdd: 2.30 },
};

export const RULES = {
  minModel: 0.65,        // probabilité minimale de notre modèle
  maxGap: 0.15,          // écart max entre notre modèle et le marché
  minValue: 0.05,        // value minimale : proba moyenne − 1/cote
  couponMin: 2.2,        // cote totale minimale du coupon
  couponMax: 3.0,        // cote totale maximale du coupon
  firstKickoffHour: 12,  // coupon du matin : matchs à partir de 12h00
  momentDelayMin: 45,    // coupon du moment : matchs qui commencent dans 45 min ou plus
  maxCandidates: 40,     // limite d'appels API (plan gratuit : 100/jour ; ~2 appels par match avec cotes)
  stake: 200,            // mise affichée (FCFA)
  singleMin: 1.70,       // pari simple (si aucune paire) : cote minimale
  singleMax: 2.40,       // pari simple : cote maximale
  singleMinValue: 0.07,  // pari simple : value minimale (plus exigeant)
};
