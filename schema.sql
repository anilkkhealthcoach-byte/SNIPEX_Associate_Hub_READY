-- SNIPEX Associate Hub Supabase Schema
-- Run this in Supabase SQL Editor after creating your project.
-- Keep service_role key private. Do not put service_role key in frontend code.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text unique,
  phone text,
  city text,
  role text default 'associate',
  plan text default 'free',
  status text default 'active',
  coach_id uuid references public.profiles(id),
  currency text default 'INR',
  timezone text default 'Asia/Kolkata',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  plan text,
  billing_cycle text,
  currency text,
  amount numeric,
  status text,
  starts_at timestamptz,
  expires_at timestamptz,
  provider text,
  provider_subscription_id text,
  created_at timestamptz default now()
);

create table if not exists public.payment_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  provider text,
  order_id text,
  payment_id text,
  signature text,
  amount numeric,
  currency text,
  status text,
  raw_payload jsonb,
  created_at timestamptz default now()
);

create table if not exists public.daily_video_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  usage_date date,
  used_seconds integer default 0,
  timezone text default 'Asia/Kolkata',
  active_session_id text,
  updated_at timestamptz default now(),
  unique(user_id, usage_date)
);

create table if not exists public.video_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  video_id text,
  progress_seconds integer default 0,
  completed boolean default false,
  updated_at timestamptz default now(),
  unique(user_id, video_id)
);

create table if not exists public.crm_prospects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  name text,
  phone text,
  email text,
  city text,
  source text,
  category text,
  interest_level text,
  status text,
  next_followup_date date,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.coach_tasks (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid references public.profiles(id) on delete cascade,
  associate_id uuid references public.profiles(id) on delete cascade,
  title text,
  description text,
  status text default 'pending',
  due_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.recognition_awards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  badge_name text,
  qualifier_name text,
  status text,
  approved_by uuid references public.profiles(id),
  awarded_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.downloads_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  item_id text,
  item_title text,
  downloaded_at timestamptz default now()
);

create index if not exists profiles_email_idx on public.profiles(email);
create index if not exists subscriptions_user_status_idx on public.subscriptions(user_id, status);
create index if not exists payments_order_idx on public.payment_logs(order_id);
create index if not exists crm_user_followup_idx on public.crm_prospects(user_id, next_followup_date);
create index if not exists coach_tasks_associate_idx on public.coach_tasks(associate_id, status);

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payment_logs enable row level security;
alter table public.daily_video_usage enable row level security;
alter table public.video_progress enable row level security;
alter table public.crm_prospects enable row level security;
alter table public.coach_tasks enable row level security;
alter table public.recognition_awards enable row level security;
alter table public.downloads_log enable row level security;

-- Helper: admin check based on profile role.
create or replace function public.is_admin(uid uuid)
returns boolean language sql stable as $$
  select exists(select 1 from public.profiles where id = uid and lower(role) = 'admin')
$$;

-- Helper: coach can view assigned associate.
create or replace function public.is_assigned_coach(coach uuid, associate uuid)
returns boolean language sql stable as $$
  select exists(select 1 from public.profiles where id = associate and coach_id = coach)
$$;

-- Drop existing policies if rerunning during setup.
do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname='public' loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

create policy "profiles_select_own_coach_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin(auth.uid()) or public.is_assigned_coach(auth.uid(), id));
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id or public.is_admin(auth.uid())) with check (auth.uid() = id or public.is_admin(auth.uid()));
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id or public.is_admin(auth.uid()));

create policy "subscriptions_select_own_admin" on public.subscriptions
  for select using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "subscriptions_admin_all" on public.subscriptions
  for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "payments_select_own_admin" on public.payment_logs
  for select using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "payments_admin_all" on public.payment_logs
  for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "video_usage_own_admin" on public.daily_video_usage
  for all using (auth.uid() = user_id or public.is_admin(auth.uid())) with check (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "video_progress_own_admin" on public.video_progress
  for all using (auth.uid() = user_id or public.is_admin(auth.uid())) with check (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "crm_own_coach_admin" on public.crm_prospects
  for select using (auth.uid() = user_id or public.is_admin(auth.uid()) or public.is_assigned_coach(auth.uid(), user_id));
create policy "crm_write_own_admin" on public.crm_prospects
  for all using (auth.uid() = user_id or public.is_admin(auth.uid())) with check (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "coach_tasks_visible" on public.coach_tasks
  for select using (auth.uid() = coach_id or auth.uid() = associate_id or public.is_admin(auth.uid()));
create policy "coach_tasks_coach_write" on public.coach_tasks
  for all using (auth.uid() = coach_id or public.is_admin(auth.uid())) with check (auth.uid() = coach_id or public.is_admin(auth.uid()));

create policy "recognition_visible" on public.recognition_awards
  for select using (auth.uid() = user_id or public.is_admin(auth.uid()) or public.is_assigned_coach(auth.uid(), user_id));
create policy "recognition_admin_write" on public.recognition_awards
  for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "downloads_own_admin" on public.downloads_log
  for all using (auth.uid() = user_id or public.is_admin(auth.uid())) with check (auth.uid() = user_id or public.is_admin(auth.uid()));

-- Admin setup notes:
-- 1. Create your first admin user from the SNIPEX app register page or Supabase Authentication panel.
-- 2. Then run this, replacing email:
-- update public.profiles set role='admin', plan='leader' where email='youradmin@email.com';
-- 3. In Render set DEMO_MODE=false and AUTH_PROVIDER=supabase.

-- ===== SNIPEX FULL PRO MODULE TABLES =====
create table if not exists public.coach_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  phone text, whatsapp text, city text, rank text, support_time text, bio text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  coach_id uuid references public.profiles(id),
  leader_id uuid references public.profiles(id),
  join_date date default current_date,
  role text default 'Associate', status text default 'Active', dmo_score int default 0,
  training_progress int default 0, followups_due int default 0, overdue int default 0,
  last_active timestamptz default now(), roadmap text, profile_complete boolean default false,
  welcome_call boolean default false, first_training boolean default false, first10_prospects boolean default false,
  first_invite_sent boolean default false, first_followup_done boolean default false, starter_progress int default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.download_items (
  id uuid primary key default gen_random_uuid(), title text not null, category text, description text,
  file_type text, access text default 'FREE', url text, downloads int default 0, watermark boolean default true,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.customer_care (
  id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id) on delete cascade,
  customer_name text, phone text, product_interest text, purchase_date date, feedback_date date,
  reorder_reminder date, status text, notes text, created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(), title text, date_time timestamptz, location text, link text,
  description text, host text, access text default 'FREE', created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.event_attendance (
  id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade, status text default 'Registered', created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.qualifier_rules (
  id uuid primary key default gen_random_uuid(), name text, description text, period text,
  required_dmo int default 0, required_prospects int default 0, required_followups int default 0,
  required_training int default 0, required_downloads int default 0, required_events int default 0,
  coach_approval boolean default false, access text default 'FREE', enabled boolean default true, badge_name text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.performance_entries (
  id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id) on delete cascade,
  period text, date date default current_date, prospects_contacted int default 0, followups_completed int default 0,
  customers_added int default 0, customer_care_messages int default 0, training_videos_completed int default 0,
  downloads_completed int default 0, events_attended int default 0, new_associates_onboarded int default 0,
  dmo_completed int default 0, social_posts_completed int default 0, coach_tasks_completed int default 0,
  notes text, proof_url text, status text default 'Submitted', created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.recognition_badges (
  id uuid primary key default gen_random_uuid(), badge_name text, color text, description text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(), award_id uuid, user_id uuid references public.profiles(id),
  certificate_text text, pdf_url text, created_at timestamptz default now()
);
create table if not exists public.proof_uploads (
  id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id), entry_id uuid,
  file_url text, status text default 'Pending', created_at timestamptz default now()
);

alter table public.coach_profiles enable row level security;
alter table public.team_members enable row level security;
alter table public.download_items enable row level security;
alter table public.customer_care enable row level security;
alter table public.events enable row level security;
alter table public.event_attendance enable row level security;
alter table public.qualifier_rules enable row level security;
alter table public.performance_entries enable row level security;
alter table public.recognition_badges enable row level security;
alter table public.certificates enable row level security;
alter table public.proof_uploads enable row level security;

-- Public content policies for content that is safe to list.
create policy "download items readable" on public.download_items for select using (true);
create policy "events readable" on public.events for select using (true);
create policy "qualifier rules readable" on public.qualifier_rules for select using (true);
create policy "badges readable" on public.recognition_badges for select using (true);

-- User-owned records.
create policy "own customer care" on public.customer_care for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own performance entries" on public.performance_entries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own event attendance" on public.event_attendance for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own certificates" on public.certificates for select using (auth.uid() = user_id);
create policy "own proof uploads" on public.proof_uploads for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Coaches can read assigned team members.
create policy "coach reads team" on public.team_members for select using (auth.uid() = user_id or auth.uid() = coach_id or auth.uid() = leader_id);
