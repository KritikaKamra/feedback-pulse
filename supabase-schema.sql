-- Run this in your Supabase SQL editor

create table if not exists weekly_analyses (
  id uuid default gen_random_uuid() primary key,
  week_label text not null,
  created_at timestamptz default now(),
  total_reviews integer not null default 0,
  positive_pct numeric(5,2) not null default 0,
  negative_pct numeric(5,2) not null default 0,
  neutral_pct  numeric(5,2) not null default 0,
  themes jsonb not null default '[]'::jsonb
);

create table if not exists pm_actions (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text not null default '',
  category text not null check (category in ('feature_request','usability_bug')),
  external_count integer not null default 0,
  internal_count integer not null default 0,
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  first_seen_week text not null,
  last_seen_week text not null,
  total_signals integer generated always as (external_count + internal_count) stored,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger pm_actions_updated_at
  before update on pm_actions
  for each row execute function update_updated_at();

-- Indexes for performance
create index if not exists pm_actions_status_idx on pm_actions(status);
create index if not exists pm_actions_category_idx on pm_actions(category);
create index if not exists weekly_analyses_week_label_idx on weekly_analyses(week_label);
