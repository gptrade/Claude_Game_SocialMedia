-- SIGNAL · başlangıç şeması
-- MVP istemcisi şu an localStorage ile çalışıyor; bu şema bir sonraki adımda
-- (gerçek kullanıcılar, gerçek lig, gerçek sonuçlar) kullanılacak.
-- Gerçek para yok: tüm değerler itibar puanıdır.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9._]{3,24}$'),
  telegram_id bigint unique,
  interests text[] not null default '{}',
  reputation integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.cards (
  id text primary key,
  category text not null,
  question text not null check (char_length(question) between 12 and 120),
  closes_at timestamptz not null,
  source text not null,
  author_id uuid references public.profiles on delete set null,
  status text not null default 'incelemede' check (status in ('incelemede', 'yayında', 'reddedildi', 'çözüldü')),
  outcome text check (outcome in ('EVET', 'HAYIR')),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- Her gün her kullanıcıya düşen 5 kart
create table if not exists public.daily_decks (
  user_id uuid references public.profiles on delete cascade,
  round_date date not null,
  card_ids text[] not null,
  primary key (user_id, round_date)
);

create table if not exists public.predictions (
  user_id uuid references public.profiles on delete cascade,
  card_id text references public.cards on delete cascade,
  round_date date not null,
  answer text not null check (answer in ('EVET', 'HAYIR')),
  points integer,
  created_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

-- Topluluk oranı (EVET yüzdesi) — kartta canlı gösterilir
create or replace view public.card_community as
  select card_id,
         count(*) as predictors,
         round(100.0 * avg(case when answer = 'EVET' then 1 else 0 end)) as yes_pct
  from public.predictions
  group by card_id;

create table if not exists public.league_memberships (
  user_id uuid references public.profiles on delete cascade,
  week_start date not null,
  tier text not null,
  league_id integer not null,
  points integer not null default 0,
  primary key (user_id, week_start)
);

-- Pro ve uzman aboneliği şimdilik bekleme listesi (ödeme yok)
create table if not exists public.waitlist (
  user_id uuid references public.profiles on delete cascade,
  product text not null, -- 'pro' | 'expert:<handle>'
  created_at timestamptz not null default now(),
  primary key (user_id, product)
);

alter table public.profiles enable row level security;
alter table public.cards enable row level security;
alter table public.daily_decks enable row level security;
alter table public.predictions enable row level security;
alter table public.league_memberships enable row level security;
alter table public.waitlist enable row level security;

create policy "profiller herkese açık" on public.profiles for select using (true);
create policy "kendi profilini güncelle" on public.profiles for update using (auth.uid() = id);
create policy "kendi profilini oluştur" on public.profiles for insert with check (auth.uid() = id);

create policy "yayındaki kartlar herkese açık" on public.cards for select using (status in ('yayında', 'çözüldü') or author_id = auth.uid());
create policy "kart oluştur" on public.cards for insert with check (author_id = auth.uid() and status = 'incelemede');

create policy "kendi destesi" on public.daily_decks for select using (user_id = auth.uid());

create policy "kendi tahminlerini gör" on public.predictions for select using (user_id = auth.uid());
-- Tahmin yalnızca kart kapanmadan ve puan atanmadan verilebilir
create policy "tahmin ver" on public.predictions for insert with check (
  user_id = auth.uid() and points is null
  and exists (select 1 from public.cards c where c.id = card_id and c.closes_at > now() and c.status = 'yayında')
);

create policy "ligler herkese açık" on public.league_memberships for select using (true);

create policy "kendi bekleme listesi" on public.waitlist for all using (user_id = auth.uid()) with check (user_id = auth.uid());
