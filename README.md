# Coupon du jour

Appli de paris football qui propose chaque jour un coupon de 2 sélections (cote 2,2 à 3,0) sur les marchés « les deux équipes marquent » et « moins de 3,5 buts », avec la vraie meilleure cote des bookmakers.

- **Données** : API-Football (plan gratuit, 100 requêtes/jour)
- **Automatisation** : GitHub Actions (gratuit, ton ordinateur peut rester éteint)
- **Base de données** : Supabase (gratuit)
- **Appli** : Next.js sur Vercel (gratuit), installable sur téléphone
- **Notifications** : bot Telegram

> Aucun pronostic n'est garanti. L'appli ne place jamais de pari.

## Horaires (heure de Ouagadougou)

| Heure | Tâche |
|---|---|
| 08h15 | Résultats de la veille cochés automatiquement |
| 09h45 | Coupon du jour (analyse jusqu'à 25 matchs, ~51 requêtes API) |
| 11h, 14h, 17h, 20h | Coupon du moment avec les matchs restants (aucune requête API) |

---

## Installation pas à pas (≈ 30 minutes)

### 1. API-Football
1. Crée un compte sur https://dashboard.api-football.com (gratuit, sans carte).
2. Copie ta **clé API** (menu *Account > My Access*).

### 2. Supabase
1. Crée un projet sur https://supabase.com.
2. Ouvre **SQL Editor > New query**, colle le contenu de `supabase/schema.sql`, clique **Run**.
3. Dans **Project Settings > API**, note :
   - l'**URL du projet** (`https://xxxx.supabase.co`)
   - la clé **anon public**
   - la clé **service_role** (secrète, ne la mets jamais dans l'appli)

### 3. Bot Telegram
1. Sur Telegram, écris à **@BotFather** → `/newbot` → choisis un nom. Note le **token**.
2. Écris un message quelconque à ton nouveau bot.
3. Ouvre `https://api.telegram.org/bot<TOKEN>/getUpdates` dans un navigateur et note le nombre après `"chat":{"id":` → c'est ton **chat id**.

### 4. GitHub (compte Ayaba6)
1. Crée un dépôt **coupon-du-jour** (privé conseillé) et envoie-y ces fichiers
   (bouton *Add file > Upload files*, ou `git push`).
2. **Settings > Secrets and variables > Actions > New repository secret**, ajoute :
   - `API_FOOTBALL_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY` (clé service_role)
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
3. Onglet **Variables** : ajoute `APP_URL` = l'adresse Vercel (étape 5).

### 5. Vercel
1. Sur https://vercel.com, **Add New > Project**, importe le dépôt `coupon-du-jour`.
2. Dans **Environment Variables**, ajoute :
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY` (clé anon public)
3. **Deploy**. Note l'adresse (ex. `https://coupon-du-jour.vercel.app`) et mets-la dans `APP_URL` sur GitHub.

### 6. Premier test
Sur GitHub : **Actions > Coupon du jour > Run workflow**, choisis `morning`. Après une minute, tu reçois le coupon sur Telegram et l'appli se remplit.

### 7. Sur ton téléphone
Ouvre l'adresse Vercel dans Chrome ou Safari, puis **Ajouter à l'écran d'accueil**.

---

## Réglages
Tout se règle dans `config/settings.mjs` : championnats suivis, plages de cotes, seuils (65 %, value +5, écart 15 points), cote du coupon, mise.

Pour vérifier la logique après une modification : `npm test`.

## Comment le modèle décide
1. **Notre modèle** : buts attendus de chaque équipe à partir de ses moyennes à domicile / à l'extérieur (fournies par API-Football), puis loi de Poisson → probabilité « les deux marquent » et « moins de 3,5 ».
2. **Le marché** : probabilité moyenne de tous les bookmakers, marge retirée.
3. **Retenu** si : notre modèle ≥ 65 %, écart modèle/marché ≤ 15 points, cote dans la plage, et moyenne − 1/meilleure cote ≥ 5 points.
4. **Coupon** : la paire de sélections retenues (matchs différents) avec la meilleure espérance, cote totale entre 2,2 et 3,0.

Chaque candidat est enregistré avec sa raison et son résultat : l'onglet **Candidats** montre quels critères marchent vraiment.
