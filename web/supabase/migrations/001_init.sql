-- Users table (synced from Clerk)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text unique not null,
  email text not null,
  stripe_customer_id text unique,
  subscription_status text not null default 'free' check (subscription_status in ('free', 'pro', 'cancelled')),
  subscription_id text unique,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Daily usage tracking
create table if not exists daily_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  date date not null,
  analyses_count int not null default 0,
  created_at timestamptz not null default now(),
  unique(user_id, date)
);

-- Analysis history (Pro feature)
create table if not exists analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  problem_text text,
  solution text not null,
  language text not null default 'python',
  mode text not null default 'full',
  model text,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_users_clerk_user_id on users(clerk_user_id);
create index if not exists idx_users_stripe_customer_id on users(stripe_customer_id);
create index if not exists idx_daily_usage_user_date on daily_usage(user_id, date);
create index if not exists idx_analyses_user_id on analyses(user_id, created_at desc);

-- Updated_at trigger
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger users_updated_at
  before update on users
  for each row execute function set_updated_at();

-- Upsert usage RPC
create or replace function increment_usage(p_user_id uuid, p_date date)
returns void as $$
begin
  insert into daily_usage (user_id, date, analyses_count)
  values (p_user_id, p_date, 1)
  on conflict (user_id, date)
  do update set analyses_count = daily_usage.analyses_count + 1;
end;
$$ language plpgsql security definer;
