-- ============================================================
-- 朝礼スピーチGO — Supabase DB セットアップ SQL
-- ============================================================

-- 1) articles
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  published_at date,
  source_url text,
  title text not null,
  category text,
  summary text,
  background text,
  supplement text,
  speech_f1 text,
  speech_f2 text,
  speech_f3 text,
  deeper_question text,
  is_free boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_articles_published_at on public.articles(published_at desc);
create index if not exists idx_articles_is_free on public.articles(is_free);
create index if not exists idx_articles_category on public.articles(category);

alter table public.articles enable row level security;

drop policy if exists "free_articles_public" on public.articles;
create policy "free_articles_public"
  on public.articles for select
  using (is_free = true);

drop policy if exists "all_articles_for_auth" on public.articles;
create policy "all_articles_for_auth"
  on public.articles for select
  to authenticated
  using (true);

drop policy if exists "admin_insert" on public.articles;
create policy "admin_insert"
  on public.articles for insert
  to service_role
  with check (true);

drop policy if exists "admin_update" on public.articles;
create policy "admin_update"
  on public.articles for update
  to service_role
  using (true);

drop policy if exists "admin_delete" on public.articles;
create policy "admin_delete"
  on public.articles for delete
  to service_role
  using (true);

-- 2) user_profiles
create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  referral_code text not null unique,
  industry text,
  job_type text,
  age integer,
  company_size text,
  speech_style text,
  keywords text[],
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_user_profiles_user_id on public.user_profiles(user_id);
create unique index if not exists idx_user_profiles_referral_code on public.user_profiles(referral_code);

alter table public.user_profiles enable row level security;

drop policy if exists "own_profile_select" on public.user_profiles;
create policy "own_profile_select"
  on public.user_profiles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "own_profile_insert" on public.user_profiles;
create policy "own_profile_insert"
  on public.user_profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "own_profile_update" on public.user_profiles;
create policy "own_profile_update"
  on public.user_profiles for update
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "own_profile_delete" on public.user_profiles;
create policy "own_profile_delete"
  on public.user_profiles for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3) subscriptions
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan text not null default 'free',
  status text not null default 'inactive',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  referral_rewarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);
create index if not exists idx_subscriptions_stripe_cid on public.subscriptions(stripe_customer_id);

alter table public.subscriptions enable row level security;

drop policy if exists "own_subscription_select" on public.subscriptions;
create policy "own_subscription_select"
  on public.subscriptions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "service_role_all" on public.subscriptions;
create policy "service_role_all"
  on public.subscriptions for all
  to service_role
  using (true)
  with check (true);

-- 4) referrals
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referred_id uuid not null unique references auth.users(id) on delete cascade,
  referral_code text not null,
  status text not null default 'pending',
  rewarded_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_referrals_referrer_id on public.referrals(referrer_id);
create unique index if not exists idx_referrals_referred_id on public.referrals(referred_id);
create index if not exists idx_referrals_status on public.referrals(status);

alter table public.referrals enable row level security;

drop policy if exists "view_own_referrals" on public.referrals;
create policy "view_own_referrals"
  on public.referrals for select
  to authenticated
  using (auth.uid() = referrer_id or auth.uid() = referred_id);

drop policy if exists "insert_as_referred" on public.referrals;
create policy "insert_as_referred"
  on public.referrals for insert
  to authenticated
  with check (auth.uid() = referred_id);

drop policy if exists "service_role_update" on public.referrals;
create policy "service_role_update"
  on public.referrals for update
  to service_role
  using (true);

-- 5) auto-create user profile/subscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
declare
  new_referral_code text;
begin
  new_referral_code := upper(substring(gen_random_uuid()::text from 1 for 8));

  insert into public.user_profiles (user_id, referral_code)
  values (new.id, new_referral_code)
  on conflict (user_id) do nothing;

  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'inactive')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

