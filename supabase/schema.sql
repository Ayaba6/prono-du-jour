-- À coller dans Supabase > SQL Editor > New query, puis « Run ».

create table if not exists candidates (
  id text primary key,
  date date not null,
  fixture_id bigint not null,
  kickoff timestamptz not null,
  league text, home text, away text,
  market text not null,            -- 'btts' ou 'u35'
  p_model real, p_market real, p_avg real,
  best_odd real, bookmaker text, value real,
  xg_home real, xg_away real,
  decision text, reason text,
  result text,                      -- 'Oui' / 'Non' / null
  score text,
  created_at timestamptz default now()
);

create table if not exists coupons (
  id text primary key,
  date date not null,
  kind text not null,               -- 'jour' ou 'moment'
  slot text,
  status text,                      -- 'jouer' ou 'rien'
  odds real, prob real, stake int,
  selections jsonb default '[]',
  candidate_ids jsonb default '[]',
  note text,
  result text,                      -- 'En attente' / 'Gagné' / 'Perdu'
  created_at timestamptz default now()
);

create index if not exists candidates_date on candidates(date);
create index if not exists coupons_date on coupons(date);

-- Lecture publique (l'appli lit avec la clé « anon »), écriture réservée aux scripts (clé service).
alter table candidates enable row level security;
alter table coupons enable row level security;
drop policy if exists "lecture" on candidates;
drop policy if exists "lecture" on coupons;
create policy "lecture" on candidates for select using (true);
create policy "lecture" on coupons for select using (true);
