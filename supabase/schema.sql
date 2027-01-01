-- ============================================================
-- BetterMe — Supabase Database Schema (Copy & Run in SQL Editor)
-- ============================================================
-- Creates all tables needed for real-time sync between
-- Prachi Kadam & Shlok Raskar.

-- 1. User Profiles (locations & timezones)
create table if not exists public.profiles (
  id text primary key check (id in ('prachi', 'shlok')),
  display_name text not null,
  city text not null default 'Mumbai',
  country text not null default 'India',
  timezone text not null default 'Asia/Kolkata',
  updated_at timestamptz not null default now()
);

insert into public.profiles (id, display_name, city, country, timezone)
values
  ('prachi', 'Prachi Kadam', 'Mumbai', 'India', 'Asia/Kolkata'),
  ('shlok', 'Shlok Raskar', 'Dubai', 'UAE', 'Asia/Dubai')
on conflict (id) do nothing;

-- 2. Daily Tasks
create table if not exists public.tasks (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  title text not null,
  task_date text not null,          -- YYYY-MM-DD in owner's local timezone
  start_time text not null,         -- HH:mm (24h) in owner's local timezone
  end_time text not null,           -- HH:mm (24h) in owner's local timezone
  notes text default '',
  category text default 'personal', -- personal | call | activity
  completed boolean not null default false,
  completed_at timestamptz,
  completion_comment text default '',
  reschedule_count integer not null default 0,
  linked_request_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Thoughts of the Day (Notepad + Drawing + Stickers + Emojis)
create table if not exists public.thoughts (
  id text primary key,              -- format: "<owner_id>__<YYYY-MM-DD>"
  owner_id text not null references public.profiles(id) on delete cascade,
  entry_date text not null,         -- YYYY-MM-DD
  text_content text default '',
  drawing_data_url text default '',
  stickers jsonb not null default '[]'::jsonb,
  mood text default '',
  updated_at timestamptz not null default now()
);

-- 4. Persistent Notifications & Call/Activity/SOS Requests
create table if not exists public.notifications (
  id text primary key,
  request_id text not null,         -- groups ping-pong reschedules together
  type text not null,               -- call_request | activity_request | sos | response_accepted | response_declined | clash_alert
  sender_id text not null references public.profiles(id) on delete cascade,
  recipient_id text not null references public.profiles(id) on delete cascade,
  title text not null,
  message text default '',
  call_mode text,                   -- urgent | anytime | scheduled
  event_date text,                  -- YYYY-MM-DD (recipient's local date)
  start_time text,                  -- HH:mm (recipient's local time)
  end_time text,                    -- HH:mm (recipient's local time)
  status text not null default 'pending', -- pending | accepted | declined | rescheduled | acknowledged
  is_read boolean not null default false,
  requires_action boolean not null default false,
  action_taken text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Finance Entries (Spent / Saved)
create table if not exists public.finance_entries (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  entry_type text not null check (entry_type in ('spent', 'saved')),
  amount numeric(14, 2) not null check (amount >= 0),
  currency text not null check (currency in ('AED', 'INR')),
  category text default 'General',
  description text default '',
  entry_date text not null,         -- YYYY-MM-DD
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Split Days (Date Tiles with Shared Expenses)
create table if not exists public.split_days (
  id text primary key,
  plan_date text not null,          -- YYYY-MM-DD
  title text default '',
  currency text not null check (currency in ('AED', 'INR')),
  expenses jsonb not null default '[]'::jsonb, -- [{id, title, amount, paidBy, splitType}]
  is_paid boolean not null default false,
  paid_at timestamptz,
  created_by text not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast queries
create index if not exists idx_tasks_owner_date on public.tasks(owner_id, task_date);
create index if not exists idx_thoughts_owner_date on public.thoughts(owner_id, entry_date);
create index if not exists idx_notifications_recipient on public.notifications(recipient_id, is_read);
create index if not exists idx_finance_owner_date on public.finance_entries(owner_id, entry_date);
create index if not exists idx_split_days_date on public.split_days(plan_date);

-- Grant table permissions to anon & authenticated roles (required on newer Supabase projects)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.profiles,
  public.tasks,
  public.thoughts,
  public.notifications,
  public.finance_entries,
  public.split_days
to anon, authenticated;

-- Enable Row Level Security (private two-user app using anon/publishable key)
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.thoughts enable row level security;
alter table public.notifications enable row level security;
alter table public.finance_entries enable row level security;
alter table public.split_days enable row level security;

-- Open policies for the paired app (keep your Supabase URL & anon key private in a private repo!)
drop policy if exists "betterme_all_profiles" on public.profiles;
create policy "betterme_all_profiles" on public.profiles for all using (true) with check (true);

drop policy if exists "betterme_all_tasks" on public.tasks;
create policy "betterme_all_tasks" on public.tasks for all using (true) with check (true);

drop policy if exists "betterme_all_thoughts" on public.thoughts;
create policy "betterme_all_thoughts" on public.thoughts for all using (true) with check (true);

drop policy if exists "betterme_all_notifications" on public.notifications;
create policy "betterme_all_notifications" on public.notifications for all using (true) with check (true);

drop policy if exists "betterme_all_finance" on public.finance_entries;
create policy "betterme_all_finance" on public.finance_entries for all using (true) with check (true);

drop policy if exists "betterme_all_split_days" on public.split_days;
create policy "betterme_all_split_days" on public.split_days for all using (true) with check (true);

-- Enable Realtime broadcasts on all BetterMe tables
do $$
declare
  t text;
begin
  foreach t in array array['profiles','tasks','thoughts','notifications','finance_entries','split_days'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;
