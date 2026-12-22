// Lecture des données Supabase côté serveur (clé « anon », lecture seule).
const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_ANON_KEY;

export async function q(table, query) {
  if (!URL_ || !KEY) return { error: 'Supabase non configuré (SUPABASE_URL / SUPABASE_ANON_KEY).', rows: [] };
  try {
    const r = await fetch(`${URL_}/rest/v1/${table}?${query}`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 60 },
    });
    if (!r.ok) return { error: `Erreur ${r.status}`, rows: [] };
    return { rows: await r.json() };
  } catch (e) { return { error: 'Connexion impossible.', rows: [] }; }
}

export function todayLocal() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Ouagadougou', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export const fr = n => (typeof n === 'number' ? n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) : '–');
export const pct = n => (typeof n === 'number' ? Math.round(n * 100) + ' %' : '–');
export const fdate = d => {
  if (!d) return '';
  const [y, m, j] = d.split('-').map(Number);
  return new Date(y, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
};
export const MARKET = { btts: 'Les 2 équipes marquent – Oui', btts_no: 'Les 2 équipes marquent – Non', u35: 'Moins de 3,5 buts', o25: 'Plus de 2,5 buts', u25: 'Moins de 2,5 buts' };
