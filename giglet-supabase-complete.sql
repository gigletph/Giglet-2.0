-- =============================================================================
-- GIGLET SUPABASE COMPLETE SELF-CONTAINED SCHEMA, SECURITY & UPGRADE SCRIPT
-- Safe to run on BOTH a brand-new empty Supabase project AND an existing one.
-- Paste into: Supabase Dashboard > SQL Editor > New query > Run
-- =============================================================================

-- 0. Extensions
create extension if not exists pgcrypto;

-- 1. Core Tables (created if missing, existing data always preserved)
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'student' check (role in ('student', 'employer', 'admin')),
  full_name text not null default 'Gigler',
  business_name text,
  birthdate date,
  municipality text,
  school text,
  phone text,
  emergency_contact text,
  emergency_phone text,
  guardian_name text,
  guardian_phone text,
  consent_status text not null default 'none' check (consent_status in ('none', 'pending', 'submitted', 'verified', 'revoked')),
  skills text[] default '{}',
  verified boolean default false,
  verify_level text default 'manual',
  suspended boolean default false,
  verification_path text,
  payout_method text,
  payout_name text,
  payout_number text,
  share_passport boolean default false,
  email_notifs boolean default true,
  gig_alerts boolean default false,
  app_state jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create table if not exists gigs (
  id bigint generated always as identity primary key,
  employer_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  category text not null,
  municipality text not null,
  location_address text,
  lat double precision,
  lng double precision,
  work_date date not null,
  hours_text text not null,
  hours numeric not null default 1,
  rate numeric not null default 65,
  slots int not null default 1,
  simultaneous_staff int not null default 1,
  total_worker_limit int not null default 1,
  partial_coverage_accepted boolean not null default false,
  perks text,
  requirements text,
  description text,
  status text not null default 'open' check (status in ('open', 'filled', 'closed', 'completed')),
  featured boolean default false,
  mode text default 'physical' check (mode in ('physical', 'online')),
  scheduling_mode text not null default 'full' check (scheduling_mode in ('full', 'flexible')),
  age_policy text not null default 'daytime_15_plus' check (age_policy in ('daytime_15_plus', 'split_8pm_adults', 'adults_18_plus')),
  start_time text,
  end_time text,
  review_status text default 'approved' check (review_status in ('approved', 'flagged', 'rejected')),
  review_note text,
  created_at timestamptz default now()
);

create table if not exists gig_private (
  gig_id bigint primary key references gigs(id) on delete cascade,
  address text,
  exact_address text,
  exact_lat double precision,
  exact_lng double precision,
  contact_person text,
  contact_number text,
  instructions text
);

create table if not exists applications (
  id bigint generated always as identity primary key,
  gig_id bigint not null references gigs(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  availability text,
  avail_start text,
  avail_end text,
  assigned_start text,
  assigned_end text,
  actual_hours numeric,
  schedule_change_status text default 'none' check (schedule_change_status in ('none', 'pending', 'approved', 'rejected')),
  schedule_change_request jsonb,
  message text,
  status text not null default 'Pending' check (status in ('Pending', 'Accepted', 'Waitlisted', 'Rejected', 'Completed', 'Cancelled', 'Withdrawn')),
  checked_in timestamptz,
  checked_out timestamptz,
  no_show boolean default false,
  rating_quality int,
  rating_punctuality int,
  rating_attitude int,
  feedback text,
  employer_rating int,
  employer_review text,
  pay_status text default 'unpaid' check (pay_status in ('unpaid', 'paid', 'confirmed')),
  pay_method text,
  pay_ref text,
  paid_at timestamptz,
  pay_proof_path text,
  fee_paid boolean default false,
  escrow_status text not null default 'none' check (escrow_status in ('none', 'held', 'released', 'refunded')),
  escrow_amount numeric,
  escrow_fee_php numeric default 0,
  escrow_channel text,
  escrow_ref text,
  escrow_session_id text,
  escrow_funded_at timestamptz,
  escrow_released_at timestamptz,
  cashout_status text not null default 'none' check (cashout_status in ('none', 'requested', 'completed')),
  cashout_ref text,
  cashout_requested_at timestamptz,
  endorsed text[] default '{}',
  created_at timestamptz default now(),
  unique (gig_id, student_id)
);

create table if not exists escrow_transactions (
  id bigint generated always as identity primary key,
  application_id bigint references applications(id) on delete set null,
  gig_id bigint references gigs(id) on delete set null,
  employer_id uuid references profiles(id) on delete set null,
  student_id uuid references profiles(id) on delete set null,
  kind text not null check (kind in ('escrow_fund', 'escrow_release', 'escrow_refund', 'fee_settlement', 'cashout_request')),
  channel text,
  reference text,
  session_id text,
  wages_php numeric default 0,
  fee_php numeric default 0,
  total_php numeric default 0,
  status text default 'recorded',
  note text,
  created_at timestamptz default now()
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  gig_id bigint not null references gigs(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  edited_at timestamptz,
  deleted_for_all boolean default false,
  hidden_by uuid[] default '{}',
  reactions jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create table if not exists notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  kind text,
  link text,
  read boolean default false,
  created_at timestamptz default now()
);

create table if not exists reports (
  id bigint generated always as identity primary key,
  gig_id bigint references gigs(id) on delete set null,
  reporter_id uuid not null references profiles(id) on delete cascade,
  reason text not null,
  status text default 'Open' check (status in ('Open', 'Resolved')),
  created_at timestamptz default now()
);

create table if not exists safety_alerts (
  id bigint generated always as identity primary key,
  student_id uuid references profiles(id) on delete cascade,
  actor_id uuid references profiles(id) on delete set null,
  gig_id bigint references gigs(id) on delete set null,
  kind text not null default 'minor_safety',
  severity text not null default 'caution' check (severity in ('caution', 'block', 'critical')),
  detail text not null,
  status text not null default 'Open' check (status in ('Open', 'Resolved', 'Dismissed')),
  created_at timestamptz default now()
);

create table if not exists consent_requests (
  id bigint generated always as identity primary key,
  student_id uuid not null references profiles(id) on delete cascade,
  token text not null unique,
  status text not null default 'pending' check (status in ('pending', 'submitted', 'approved', 'expired')),
  guardian_name text,
  relationship text,
  guardian_phone text,
  guardian_email text,
  guardian_address text,
  emergency_notes text,
  id_path text,
  photo_path text,
  signature_path text,
  reviewed boolean default false,
  revoked boolean default false,
  submitted_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists announcements (
  id bigint generated always as identity primary key,
  body text not null,
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists feedback (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  topic text not null,
  message text not null,
  status text default 'New',
  created_at timestamptz default now()
);

create table if not exists app_config (
  k text primary key,
  v text
);
insert into app_config (k, v) values ('auto_verify', 'off')
  on conflict (k) do update set v = 'off' where app_config.v = 'on';

-- 2. Upgrade Existing Tables Safely (adds any missing columns without touching data)
alter table profiles add column if not exists full_name text default 'Gigler';
alter table profiles add column if not exists business_name text;
alter table profiles add column if not exists birthdate date;
alter table profiles add column if not exists municipality text;
alter table profiles add column if not exists school text;
alter table profiles add column if not exists phone text;
alter table profiles add column if not exists share_passport boolean default false;
alter table profiles add column if not exists verification_path text;
alter table profiles add column if not exists payout_method text;
alter table profiles add column if not exists payout_name text;
alter table profiles add column if not exists payout_number text;
alter table profiles add column if not exists email_notifs boolean default true;
alter table profiles add column if not exists gig_alerts boolean default false;
alter table profiles add column if not exists emergency_contact text;
alter table profiles add column if not exists emergency_phone text;
alter table profiles add column if not exists guardian_name text;
alter table profiles add column if not exists guardian_phone text;
alter table profiles add column if not exists consent_status text default 'none';
alter table profiles add column if not exists skills text[] default '{}';
alter table profiles add column if not exists verified boolean default false;
alter table profiles add column if not exists suspended boolean default false;
alter table profiles add column if not exists app_state jsonb default '{}'::jsonb;
alter table notifications add column if not exists kind text;
alter table notifications add column if not exists link text;

alter table gigs add column if not exists featured boolean default false;
alter table gigs add column if not exists mode text default 'physical';
alter table gigs add column if not exists location_address text;
alter table gigs add column if not exists lat double precision;
alter table gigs add column if not exists lng double precision;
alter table gigs add column if not exists start_time text;
alter table gigs add column if not exists end_time text;
alter table gigs add column if not exists review_status text default 'approved';
alter table gigs add column if not exists review_note text;
alter table gigs add column if not exists application_deadline date;
alter table gigs add column if not exists affordability_confirmed boolean default false;
alter table gigs add column if not exists scheduling_mode text default 'full';
alter table gigs add column if not exists age_policy text default 'daytime_15_plus';
alter table gigs add column if not exists comp_type text default 'hourly';
alter table gigs add column if not exists required_skills text[] default '{}';
alter table gigs add column if not exists simultaneous_staff int not null default 1;
alter table gigs add column if not exists total_worker_limit int not null default 1;
alter table gigs add column if not exists partial_coverage_accepted boolean not null default false;

alter table applications add column if not exists avail_start text;
alter table applications add column if not exists avail_end text;
alter table applications add column if not exists assigned_start text;
alter table applications add column if not exists assigned_end text;
alter table applications add column if not exists actual_hours numeric;
alter table applications add column if not exists schedule_change_status text default 'none';
alter table applications add column if not exists schedule_change_request jsonb;
alter table applications add column if not exists pay_status text default 'unpaid';
alter table applications add column if not exists pay_method text;
alter table applications add column if not exists pay_ref text;
alter table applications add column if not exists paid_at timestamptz;
alter table applications add column if not exists pay_proof_path text;
alter table applications add column if not exists fee_paid boolean default false;
alter table applications add column if not exists escrow_status text default 'none';
alter table applications add column if not exists escrow_verification_status text not null default 'none';
alter table applications add column if not exists escrow_amount numeric;
alter table applications add column if not exists escrow_fee_php numeric default 0;
alter table applications add column if not exists escrow_channel text;
alter table applications add column if not exists escrow_ref text;
alter table applications add column if not exists escrow_session_id text;
alter table applications add column if not exists escrow_funded_at timestamptz;
alter table applications add column if not exists escrow_released_at timestamptz;
alter table applications add column if not exists cashout_status text default 'none';
alter table applications add column if not exists cashout_ref text;
alter table applications add column if not exists cashout_requested_at timestamptz;
alter table applications add column if not exists endorsed text[] default '{}';
alter table applications add column if not exists checked_in timestamptz;
alter table applications add column if not exists checked_out timestamptz;
alter table applications add column if not exists employer_rating int;
alter table applications add column if not exists employer_review text;
alter table applications add column if not exists no_show boolean default false;
alter table applications add column if not exists check_in_override_note text;
alter table applications add column if not exists rejection_reason text;
alter table applications add column if not exists withdrawal_reason text;
alter table applications add column if not exists dispute_status text;
alter table applications add column if not exists fee_waived boolean default false;
alter table applications add column if not exists replaced_by_id bigint;

alter table feedback add column if not exists ticket_ref text;

alter table messages add column if not exists edited_at timestamptz;
alter table messages add column if not exists deleted_for_all boolean default false;
alter table messages add column if not exists hidden_by uuid[] default '{}';
alter table messages add column if not exists reactions jsonb default '{}'::jsonb;

alter table profiles add column if not exists verify_level text default 'manual';
do $$ begin
  alter table profiles drop constraint if exists profiles_consent_status_check;
  alter table profiles add constraint profiles_consent_status_check check (consent_status in ('none', 'pending', 'submitted', 'verified', 'revoked'));
exception when others then null;
end $$;

alter table consent_requests add column if not exists reviewed boolean default false;
do $$ begin
  alter table consent_requests drop constraint if exists consent_requests_status_check;
  alter table consent_requests add constraint consent_requests_status_check check (status in ('pending', 'submitted', 'approved', 'expired'));
exception when others then null;
end $$;

do $$ begin
  alter table safety_alerts drop constraint if exists safety_alerts_status_check;
  alter table safety_alerts add constraint safety_alerts_status_check check (status in ('Open', 'Resolved', 'Dismissed'));
exception when others then null;
end $$;

do $$ begin
  alter table gigs add constraint min_rate check (rate >= 65) not valid;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table gigs drop constraint if exists gigs_scheduling_mode_check;
  alter table gigs add constraint gigs_scheduling_mode_check check (scheduling_mode in ('full', 'flexible'));
  alter table gigs drop constraint if exists gigs_age_policy_check;
  alter table gigs add constraint gigs_age_policy_check check (age_policy in ('daytime_15_plus', 'split_8pm_adults', 'adults_18_plus'));
  alter table applications drop constraint if exists applications_escrow_status_check;
  alter table applications add constraint applications_escrow_status_check check (escrow_status in ('none', 'held', 'released', 'refunded'));
  alter table applications drop constraint if exists applications_escrow_verification_status_check;
  alter table applications add constraint applications_escrow_verification_status_check check (escrow_verification_status in ('none', 'pending_review', 'verified'));
  alter table applications drop constraint if exists applications_cashout_status_check;
  alter table applications add constraint applications_cashout_status_check check (cashout_status in ('none', 'requested', 'completed'));
exception when others then null;
end $$;

update applications
set escrow_verification_status = case
  when coalesce(trim(escrow_session_id), '') <> '' then 'verified'
  when coalesce(escrow_status, 'none') in ('held', 'released') then 'pending_review'
  else 'none'
end
where escrow_verification_status = 'none'
  and (coalesce(trim(escrow_session_id), '') <> '' or coalesce(escrow_status, 'none') in ('held', 'released'));

-- Repair cascade / set-null FKs on existing databases so gig deletion never fails on orphaned child references
do $$
declare
  fk record;
begin
  for fk in
    select conname, conrelid::regclass::text as tbl
    from pg_constraint
    where confrelid = 'public.gigs'::regclass
      and contype = 'f'
  loop
    if fk.tbl in ('gig_private', 'public.gig_private', 'applications', 'public.applications', 'messages', 'public.messages') then
      execute format('alter table %s drop constraint if exists %I', fk.tbl, fk.conname);
    elsif fk.tbl in ('reports', 'public.reports', 'safety_alerts', 'public.safety_alerts') then
      execute format('alter table %s drop constraint if exists %I', fk.tbl, fk.conname);
    end if;
  end loop;
  alter table gig_private add constraint gig_private_gig_id_fkey foreign key (gig_id) references gigs(id) on delete cascade;
  alter table applications add constraint applications_gig_id_fkey foreign key (gig_id) references gigs(id) on delete cascade;
  alter table messages add constraint messages_gig_id_fkey foreign key (gig_id) references gigs(id) on delete cascade;
  alter table reports add constraint reports_gig_id_fkey foreign key (gig_id) references gigs(id) on delete set null;
  alter table safety_alerts add constraint safety_alerts_gig_id_fkey foreign key (gig_id) references gigs(id) on delete set null;
exception when others then null;
end $$;

do $$ begin
  alter table gigs drop constraint if exists gigs_simultaneous_staff_check;
  alter table gigs drop constraint if exists gigs_total_worker_limit_check;
exception when others then null;
end $$;

update gigs
set simultaneous_staff = greatest(1, least(50, coalesce(nullif(simultaneous_staff, 0), slots, 1)))
where simultaneous_staff is null or simultaneous_staff < 1 or simultaneous_staff > 50;

update gigs
set simultaneous_staff = greatest(1, least(50, slots))
where coalesce(slots, 1) > 1
  and coalesce(simultaneous_staff, 1) = 1
  and coalesce(total_worker_limit, 1) = 1
  and coalesce(requirements, '') !~* '\[CAP:';

update gigs
set total_worker_limit = least(50, greatest(coalesce(simultaneous_staff, 1), coalesce(nullif(total_worker_limit, 0), slots, simultaneous_staff, 1)))
where total_worker_limit is null
   or total_worker_limit < greatest(1, coalesce(simultaneous_staff, 1))
   or total_worker_limit > 50
   or (coalesce(slots, 1) > total_worker_limit and coalesce(requirements, '') !~* '\[CAP:');

do $$ begin
  alter table gigs add constraint gigs_simultaneous_staff_check check (simultaneous_staff >= 1 and simultaneous_staff <= 50);
  alter table gigs add constraint gigs_total_worker_limit_check check (total_worker_limit >= 1 and total_worker_limit <= 50 and total_worker_limit >= simultaneous_staff);
exception when others then null;
end $$;

do $$ begin
  alter table applications drop constraint if exists applications_status_check;
  alter table applications add constraint applications_status_check check (status in ('Pending', 'Accepted', 'Waitlisted', 'Rejected', 'Completed', 'Cancelled', 'Withdrawn'));
exception when others then null;
end $$;

do $$ begin
  alter table applications drop constraint if exists applications_schedule_change_status_check;
  alter table applications add constraint applications_schedule_change_status_check check (schedule_change_status in ('none', 'pending', 'approved', 'rejected'));
exception when others then null;
end $$;

-- 2b. Self-Healing Security Repair Migration (downgrades accounts approved without required docs)
update consent_requests
set status = case
      when coalesce(trim(id_path), '') <> '' and coalesce(trim(photo_path), '') <> '' and coalesce(trim(signature_path), '') <> '' then 'submitted'
      else 'pending'
    end,
    reviewed = false
where status = 'approved'
  and (
    coalesce(trim(id_path), '') = ''
    or coalesce(trim(photo_path), '') = ''
    or coalesce(trim(signature_path), '') = ''
    or coalesce(revoked, false)
  );

update profiles p
set consent_status = case
  when p.birthdate is null then 'none'
  when exists (
    select 1 from consent_requests cr
    where cr.student_id = p.id
      and cr.status = 'submitted'
      and not coalesce(cr.revoked, false)
      and coalesce(trim(cr.id_path), '') <> ''
      and coalesce(trim(cr.photo_path), '') <> ''
      and coalesce(trim(cr.signature_path), '') <> ''
  ) then 'submitted'
  else 'pending'
end
where p.role = 'student'
  and p.consent_status = 'verified'
  and (
    p.birthdate is null
    or (
      date_part('year', age(p.birthdate)) < 18
      and not exists (
        select 1 from consent_requests cr
        where cr.student_id = p.id
          and cr.status = 'approved'
          and not coalesce(cr.revoked, false)
          and coalesce(trim(cr.id_path), '') <> ''
          and coalesce(trim(cr.photo_path), '') <> ''
          and coalesce(trim(cr.signature_path), '') <> ''
      )
    )
  );

-- 3. Security Helper Functions
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  )
$$;

do $$
declare fn record;
begin
  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'owns_gig'
      and pg_get_function_identity_arguments(p.oid) <> 'gid bigint'
  loop
    execute 'drop function if exists ' || fn.sig || ' cascade';
  end loop;
end $$;

create or replace function owns_gig(gid bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from gigs where id = gid and employer_id = auth.uid()
  )
$$;

-- 4. Auto-Create Profile When a User Signs Up
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  em text := lower(coalesce(new.email, ''));
  is_adm boolean := em in ('usegiglet.ph+admin@gmail.com', 'admin@giglet.site');
  r text := case when is_adm then 'admin' else coalesce(new.raw_user_meta_data->>'role', 'student') end;
  av text := 'off';
  bd date := null;
  nm text := case
    when is_adm then coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Giglet Admin')
    else coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(coalesce(new.email, 'Gigler'), '@', 1))
  end;
begin
  if r not in ('student', 'employer', 'admin') then r := 'student'; end if;
  if r <> 'admin' then
    begin
      bd := nullif(new.raw_user_meta_data->>'birthdate', '')::date;
    exception when others then
      bd := null;
    end;
  end if;
  select v into av from app_config where k = 'auto_verify' limit 1;

  insert into profiles (
    id, role, full_name, business_name, birthdate, municipality, school, phone,
    emergency_contact, emergency_phone, guardian_name, guardian_phone,
    consent_status, verified, verify_level
  ) values (
    new.id,
    r,
    nm,
    case when r = 'admin' then null else nullif(new.raw_user_meta_data->>'business_name', '') end,
    bd,
    nullif(new.raw_user_meta_data->>'municipality', ''),
    nullif(new.raw_user_meta_data->>'school', ''),
    nullif(new.raw_user_meta_data->>'phone', ''),
    nullif(new.raw_user_meta_data->>'emergency_contact', ''),
    nullif(new.raw_user_meta_data->>'emergency_phone', ''),
    nullif(new.raw_user_meta_data->>'guardian_name', ''),
    nullif(new.raw_user_meta_data->>'guardian_phone', ''),
    case
      when r = 'admin' then 'none'
      when r = 'student' and bd is not null and date_part('year', age(bd)) >= 18 then 'verified'
      when r = 'student' and bd is not null then 'pending'
      else 'none'
    end,
    case
      when r = 'admin' then true
      when r = 'employer' and coalesce(av, 'off') = 'on' then true
      else false
    end,
    case
      when r = 'admin' then 'admin'
      when r = 'employer' and coalesce(av, 'off') = 'on' then 'auto'
      else 'manual'
    end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- 5. Enable Row-Level Security & Policies
alter table profiles enable row level security;
alter table gigs enable row level security;
alter table gig_private enable row level security;
alter table applications enable row level security;
alter table messages enable row level security;
alter table notifications enable row level security;
alter table reports enable row level security;
alter table safety_alerts enable row level security;
alter table consent_requests enable row level security;
alter table announcements enable row level security;
alter table feedback enable row level security;
alter table app_config enable row level security;
alter table escrow_transactions enable row level security;

drop policy if exists sa_sel on safety_alerts;
drop policy if exists sa_adm on safety_alerts;
create policy sa_sel on safety_alerts for select using (student_id = auth.uid() or actor_id = auth.uid() or is_admin());
create policy sa_adm on safety_alerts for all using (is_admin()) with check (is_admin());

drop policy if exists et_sel on escrow_transactions;
drop policy if exists et_adm on escrow_transactions;
create policy et_sel on escrow_transactions for select using (employer_id = auth.uid() or student_id = auth.uid() or is_admin());
create policy et_adm on escrow_transactions for all using (is_admin()) with check (is_admin());

-- Profiles policies (strictly column-scoped; sensitive columns protected by profile_guard trigger)
drop policy if exists p_sel on profiles;
drop policy if exists p_upd on profiles;
create policy p_sel on profiles for select using (id = auth.uid() or is_admin());
create policy p_upd on profiles for update using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());
revoke update on profiles from anon, authenticated;
grant update (school, phone, municipality, emergency_contact, emergency_phone, payout_method, payout_name, payout_number, skills, share_passport, email_notifs, gig_alerts, business_name, full_name, app_state) on profiles to authenticated;

-- Gigs policies
drop policy if exists g_sel on gigs;
drop policy if exists g_ins on gigs;
drop policy if exists g_upd on gigs;
drop policy if exists g_del on gigs;
create policy g_sel on gigs for select using (true);
create policy g_ins on gigs for insert with check (
  is_admin()
  or (
    employer_id = auth.uid()
    and exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'employer' and not coalesce(p.suspended, false))
  )
);
create policy g_upd on gigs for update using (employer_id = auth.uid() or is_admin());
create policy g_del on gigs for delete using (employer_id = auth.uid() or is_admin());

-- Private gig details policies
drop policy if exists gp_sel on gig_private;
drop policy if exists gp_ins on gig_private;
drop policy if exists gp_upd on gig_private;
create policy gp_sel on gig_private for select using (
  owns_gig(gig_id) or is_admin()
  or exists (
    select 1 from applications a
    where a.gig_id = gig_private.gig_id
      and a.student_id = auth.uid()
      and a.status in ('Accepted', 'Completed')
  )
);
drop policy if exists gp_del on gig_private;
create policy gp_ins on gig_private for insert with check (owns_gig(gig_id) or is_admin());
create policy gp_upd on gig_private for update using (owns_gig(gig_id) or is_admin());
create policy gp_del on gig_private for delete using (owns_gig(gig_id) or is_admin());

-- Applications policies
drop policy if exists a_sel on applications;
drop policy if exists a_ins on applications;
drop policy if exists a_upd on applications;
drop policy if exists a_del on applications;
create policy a_sel on applications for select using (
  student_id = auth.uid() or owns_gig(gig_id) or is_admin()
);
create policy a_ins on applications for insert with check (student_id = auth.uid());
create policy a_upd on applications for update using (
  student_id = auth.uid() or owns_gig(gig_id) or is_admin()
);
create policy a_del on applications for delete using (
  owns_gig(gig_id)
  or is_admin()
  or (student_id = auth.uid() and status in ('Pending', 'Waitlisted', 'Rejected', 'Withdrawn', 'Cancelled', 'No-Show', 'Expired'))
);

-- Messages policies
drop policy if exists m_sel on messages;
drop policy if exists m_ins on messages;
drop policy if exists m_upd on messages;
drop policy if exists m_del on messages;
create policy m_sel on messages for select using (
  student_id = auth.uid() or owns_gig(gig_id) or is_admin()
);
create policy m_ins on messages for insert with check (
  sender_id = auth.uid() and (student_id = auth.uid() or owns_gig(gig_id))
);
create policy m_upd on messages for update using (
  student_id = auth.uid() or owns_gig(gig_id) or is_admin()
) with check (
  student_id = auth.uid() or owns_gig(gig_id) or is_admin()
);
create policy m_del on messages for delete using (
  owns_gig(gig_id) or is_admin()
);

-- Notifications policies
drop policy if exists n_sel on notifications;
drop policy if exists n_upd on notifications;
drop policy if exists n_del on notifications;
create policy n_sel on notifications for select using (user_id = auth.uid() or is_admin());
create policy n_upd on notifications for update using (user_id = auth.uid() or is_admin());
create policy n_del on notifications for delete using (user_id = auth.uid() or is_admin());

-- Reports policies
drop policy if exists r_sel on reports;
drop policy if exists r_ins on reports;
drop policy if exists r_upd on reports;
create policy r_sel on reports for select using (reporter_id = auth.uid() or is_admin());
create policy r_ins on reports for insert with check (reporter_id = auth.uid());
create policy r_upd on reports for update using (is_admin());

-- Consent requests policies
drop policy if exists cr_sel on consent_requests;
create policy cr_sel on consent_requests for select using (student_id = auth.uid() or is_admin());

-- Announcements & Feedback & Config policies
drop policy if exists ann_sel on announcements;
drop policy if exists ann_adm on announcements;
create policy ann_sel on announcements for select using (active or is_admin());
create policy ann_adm on announcements for all using (is_admin()) with check (is_admin());
grant select on announcements, gigs to anon, authenticated;

drop policy if exists fb_ins on feedback;
drop policy if exists fb_adm on feedback;
create policy fb_ins on feedback for insert with check (true);
create policy fb_adm on feedback for all using (is_admin()) with check (is_admin());
grant insert on feedback to anon, authenticated;

drop policy if exists cfg_adm on app_config;
create policy cfg_adm on app_config for all using (is_admin()) with check (is_admin());

-- 6. Storage Bucket for Guardian Consent Docs & Employer Permits
insert into storage.buckets (id, name, public)
values ('consent-docs', 'consent-docs', false)
on conflict (id) do nothing;

drop policy if exists cd_ins on storage.objects;
drop policy if exists cd_sel on storage.objects;
create policy cd_ins on storage.objects for insert
  with check (
    bucket_id = 'consent-docs'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy cd_sel on storage.objects for select
  using (
    bucket_id = 'consent-docs' and (
      is_admin()
      or auth.uid()::text = (storage.foldername(name))[1]
      or exists (select 1 from applications a where a.pay_proof_path = name and a.student_id = auth.uid())
      or exists (
        select 1 from consent_requests cr
        where cr.student_id = auth.uid()
          and name in (cr.id_path, cr.photo_path, cr.signature_path)
      )
    )
  );
drop policy if exists cd_del on storage.objects;
create policy cd_del on storage.objects for delete
  using (
    bucket_id = 'consent-docs' and (
      is_admin()
      or auth.uid()::text = (storage.foldername(name))[1]
    )
  );

-- 7. Guards & Triggers
create or replace function profile_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() or coalesce(current_setting('giglet.trusted_rpc', true), '') = '1' then
    return new;
  end if;
  if new.role is distinct from old.role
     or new.verified is distinct from old.verified
     or new.verify_level is distinct from old.verify_level
     or new.suspended is distinct from old.suspended
     or new.consent_status is distinct from old.consent_status
     or new.birthdate is distinct from old.birthdate
     or new.guardian_name is distinct from old.guardian_name
     or new.guardian_phone is distinct from old.guardian_phone
     or new.verification_path is distinct from old.verification_path then
    raise exception 'Not allowed to modify protected profile fields directly';
  end if;
  -- Strip or preserve server-verified fields from user-editable app_state
  if new.app_state is not null and (new.app_state ? 'plus') then
    if old.app_state is not null and (old.app_state ? 'plus') then
      new.app_state := jsonb_set(new.app_state, '{plus}', old.app_state->'plus', true);
    else
      new.app_state := new.app_state - 'plus';
    end if;
  end if;
  if new.phone is distinct from old.phone then
    if new.app_state is not null then
      new.app_state := new.app_state - 'phone_verified_at';
    end if;
  elsif new.app_state is not null and (new.app_state ? 'phone_verified_at') then
    if old.app_state is not null and (old.app_state ? 'phone_verified_at') then
      new.app_state := jsonb_set(new.app_state, '{phone_verified_at}', old.app_state->'phone_verified_at', true);
    else
      new.app_state := new.app_state - 'phone_verified_at';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profile_guard_t on profiles;
create trigger profile_guard_t before update on profiles for each row execute function profile_guard();

create or replace function parse_hhmm_minutes(p_txt text) returns int
language plpgsql immutable as $$
declare
  raw text := upper(trim(coalesce(p_txt, '')));
  m text[];
  hh int;
  mm int;
  ampm text;
begin
  if raw = '' then return null; end if;
  m := regexp_match(raw, '^(\d{1,2})(?::(\d{2}))?\s*(AM|PM|NN|MN)?');
  if m is null then return null; end if;
  hh := m[1]::int;
  mm := coalesce(nullif(m[2], ''), '0')::int;
  ampm := coalesce(m[3], '');
  if ampm in ('PM', 'NN') and hh < 12 then hh := hh + 12; end if;
  if ampm in ('AM', 'MN') and hh = 12 then hh := 0; end if;
  if hh < 0 or hh > 24 or mm < 0 or mm > 59 then return null; end if;
  return least(1440, hh * 60 + mm);
end $$;

create or replace function minutes_to_hhmm(p_mins int) returns text
language sql immutable as $$
  select lpad((((greatest(0, p_mins) % 1440) + 1440) % 1440 / 60)::text, 2, '0') || ':' || lpad((((greatest(0, p_mins) % 1440) + 1440) % 1440 % 60)::text, 2, '0');
$$;

create or replace function gig_bounds_minutes(g gigs)
returns table(start_min int, end_min int)
language plpgsql immutable as $$
declare
  s int;
  e int;
  parts text[];
  is_adult_only boolean := coalesce(g.age_policy, 'daytime_15_plus') = 'adults_18_plus';
begin
  s := parse_hhmm_minutes(g.start_time);
  e := parse_hhmm_minutes(g.end_time);
  if s is null or e is null or (e <= s and not is_adult_only) then
    parts := regexp_split_to_array(coalesce(g.hours_text, ''), '\s*(?:-|–|—|\bto\b)\s*');
    if array_length(parts, 1) >= 2 then
      s := coalesce(s, parse_hhmm_minutes(parts[1]));
      e := coalesce(e, parse_hhmm_minutes(parts[2]));
    end if;
  end if;
  if is_adult_only and s is not null and e is not null and e <= s and (e + 1440 - s) between 30 and 480 then
    e := e + 1440;
  end if;
  if s is null or e is null or e <= s then
    s := 540;
    e := least(1410, s + greatest(30, round(coalesce(g.hours, 3) * 60)::int));
  end if;
  return query select s, e;
end $$;

create or replace function app_window_minutes(
  g gigs,
  p_avail text,
  p_avail_start text,
  p_avail_end text,
  p_assigned_start text,
  p_assigned_end text
) returns table(start_min int, end_min int)
language plpgsql immutable as $$
declare
  gs int;
  ge int;
  s int;
  e int;
  m text[];
begin
  select gb.start_min, gb.end_min into gs, ge from gig_bounds_minutes(g) gb;
  s := coalesce(parse_hhmm_minutes(p_assigned_start), parse_hhmm_minutes(p_avail_start));
  e := coalesce(parse_hhmm_minutes(p_assigned_end), parse_hhmm_minutes(p_avail_end));
  if (s is null or e is null or (e <= s and ge <= 1440)) then
    m := regexp_match(coalesce(p_avail, ''), '(\d{1,2}(?::\d{2})?\s*(?:AM|PM|NN|MN)?)\s*(?:-|–|—|\bto\b)\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM|NN|MN)?)', 'i');
    if m is not null then
      s := coalesce(s, parse_hhmm_minutes(m[1]));
      e := coalesce(e, parse_hhmm_minutes(m[2]));
    end if;
  end if;
  if ge > 1440 then
    if s is not null and s < gs and (s + 1440) <= ge then s := s + 1440; end if;
    if e is not null and e <= coalesce(s, gs) and (e + 1440) <= ge then e := e + 1440; end if;
  end if;
  if s is null or e is null or e <= s then
    return query select gs, ge;
  else
    s := greatest(gs, least(ge - 30, s));
    e := least(ge, greatest(s + 15, e));
    return query select s, e;
  end if;
end $$;

create or replace function gig_unique_accepted_count(p_gig_id bigint) returns integer
language sql security definer stable set search_path = public as $$
  select count(distinct student_id)::int
  from applications
  where gig_id = p_gig_id
    and status in ('Accepted', 'Completed')
    and not coalesce(no_show, false);
$$;

create or replace function gig_is_fully_staffed(p_gig_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  g gigs;
  gs int;
  ge int;
  cur int;
  nxt int;
  req int;
  cnt int;
begin
  select * into g from gigs where id = p_gig_id;
  if g.id is null then return false; end if;
  req := greatest(1, coalesce(g.simultaneous_staff, g.slots, 1));
  if coalesce(g.scheduling_mode, 'full') = 'full' then
    select count(distinct student_id)::int into cnt from applications
    where gig_id = g.id and status in ('Accepted', 'Completed') and not coalesce(no_show, false);
    return cnt >= req;
  end if;
  select gb.start_min, gb.end_min into gs, ge from gig_bounds_minutes(g) gb;
  cur := gs;
  while cur < ge loop
    nxt := least(ge, cur + 30);
    select count(*)::int into cnt
    from applications a,
         lateral app_window_minutes(g, a.availability, a.avail_start, a.avail_end, a.assigned_start, a.assigned_end) w
    where a.gig_id = g.id
      and a.status in ('Accepted', 'Completed')
      and not coalesce(a.no_show, false)
      and w.start_min < nxt
      and w.end_min > cur;
    if cnt < req then
      return false;
    end if;
    cur := nxt;
  end loop;
  return true;
end $$;

drop function if exists get_gig_coverage(bigint);
create or replace function get_gig_coverage(p_gig_id bigint default null)
returns table(
  gig_id bigint,
  interval_start text,
  interval_end text,
  required_staff int,
  simultaneous_staff int,
  total_worker_limit int,
  unique_accepted_count int,
  remaining_worker_slots int,
  partial_coverage_accepted boolean,
  accepted_count int,
  pending_count int,
  waitlisted_count int,
  remaining_positions int
)
language plpgsql security definer set search_path = public as $$
declare
  g gigs;
  gs int;
  ge int;
  cur int;
  nxt int;
  req int;
  twl int;
  uniq_acc int;
  rem_workers int;
  acc int;
  pen int;
  wait_c int;
begin
  for g in
    select * from gigs
    where (p_gig_id is not null and id = p_gig_id)
       or (p_gig_id is null and status in ('open', 'filled', 'closed') and coalesce(review_status, 'approved') = 'approved')
  loop
    req := greatest(1, coalesce(g.simultaneous_staff, g.slots, 1));
    twl := greatest(req, coalesce(g.total_worker_limit, g.slots, req));
    uniq_acc := gig_unique_accepted_count(g.id);
    rem_workers := greatest(0, twl - uniq_acc);
    select gb.start_min, gb.end_min into gs, ge from gig_bounds_minutes(g) gb;
    cur := gs;
    while cur < ge loop
      nxt := least(ge, cur + 30);
      select
        count(*) filter (where a.status in ('Accepted', 'Completed') and not coalesce(a.no_show, false))::int,
        count(*) filter (where a.status = 'Pending')::int,
        count(*) filter (where a.status = 'Waitlisted')::int
      into acc, pen, wait_c
      from applications a,
           lateral app_window_minutes(g, a.availability, a.avail_start, a.avail_end, a.assigned_start, a.assigned_end) w
      where a.gig_id = g.id
        and a.status in ('Accepted', 'Completed', 'Pending', 'Waitlisted')
        and w.start_min < nxt
        and w.end_min > cur;
      gig_id := g.id;
      interval_start := minutes_to_hhmm(cur);
      interval_end := minutes_to_hhmm(nxt);
      required_staff := req;
      simultaneous_staff := req;
      total_worker_limit := twl;
      unique_accepted_count := uniq_acc;
      remaining_worker_slots := rem_workers;
      partial_coverage_accepted := coalesce(g.partial_coverage_accepted, false);
      accepted_count := coalesce(acc, 0);
      pending_count := coalesce(pen, 0);
      waitlisted_count := coalesce(wait_c, 0);
      remaining_positions := greatest(0, req - coalesce(acc, 0));
      return next;
      cur := nxt;
    end loop;
  end loop;
end $$;
grant execute on function get_gig_coverage(bigint) to anon, authenticated;

create or replace function gig_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uniq_acc int := 0;
begin
  if auth.uid() is null or is_admin() or current_setting('giglet.trusted_rpc', true) = '1' then return new; end if;
  new.scheduling_mode := case when lower(trim(coalesce(new.scheduling_mode, 'full'))) = 'flexible' then 'flexible' else 'full' end;
  new.age_policy := case
    when lower(trim(coalesce(new.age_policy, 'daytime_15_plus'))) in ('adults_18_plus', 'split_8pm_adults', 'daytime_15_plus') then lower(trim(new.age_policy))
    else 'daytime_15_plus'
  end;
  new.simultaneous_staff := greatest(1, coalesce(new.simultaneous_staff, case when new.total_worker_limit is null then new.slots else 1 end, 1));
  new.total_worker_limit := greatest(1, coalesce(new.total_worker_limit, new.slots, new.simultaneous_staff));
  new.slots := new.simultaneous_staff;

  if coalesce(new.location_address, '') ~* '^\[PRIVATE_VENUE\]' then
    new.location_address := '[PRIVATE_VENUE]';
    if new.lat is not null then new.lat := round(new.lat::numeric, 2)::double precision; end if;
    if new.lng is not null then new.lng := round(new.lng::numeric, 2)::double precision; end if;
  end if;

  if coalesce(new.rate, 0) < 65 then raise exception 'Minimum rate is ₱65/hr'; end if;
  if coalesce(new.hours, 0) <= 0 or coalesce(new.hours, 0) > 8 then raise exception 'Hours must be between 0.5 and 8'; end if;
  if new.simultaneous_staff < 1 or new.simultaneous_staff > 50 then raise exception 'Simultaneous workers must be between 1 and 50'; end if;
  if new.total_worker_limit < 1 or new.total_worker_limit > 50 then raise exception 'Total Worker Limit must be between 1 and 50'; end if;
  if new.total_worker_limit < new.simultaneous_staff then
    raise exception 'Total Worker Limit (%) must be at least equal to simultaneous staffing (%)', new.total_worker_limit, new.simultaneous_staff;
  end if;

  if tg_op = 'INSERT' then
    new.partial_coverage_accepted := false;
    if not exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'employer' and not coalesce(p.suspended, false)) then
      raise exception 'Only active employers can post gigs';
    end if;
    if not exists (select 1 from profiles p where p.id = auth.uid() and coalesce(p.verified, false))
       and (select count(*) from gigs where employer_id = auth.uid() and status = 'open') >= 2 then
      raise exception 'Unverified employers can keep at most 2 open booths/listings at once. Upload your business permit or ID to unlock unlimited postings.';
    end if;
    new.featured := false;
    if new.review_status not in ('approved', 'flagged') then new.review_status := 'approved'; end if;
    if (coalesce(new.title, '') || ' ' || coalesce(new.description, '') || ' ' || coalesce(new.requirements, '')) ~* '(registration\s*fee|placement\s*fee|processing\s*fee|send\s*(gcash|maya)|pyramiding|binary\s*option|telegram\s*only)' then
      new.review_status := 'flagged';
      new.review_note := coalesce(nullif(trim(new.review_note), ''), 'Flagged automatically by database anti-scam guard.');
    end if;
  else
    if new.featured is distinct from old.featured
       or new.employer_id <> old.employer_id
       or new.review_status is distinct from old.review_status
       or new.review_note is distinct from old.review_note
       or new.partial_coverage_accepted is distinct from old.partial_coverage_accepted then
      raise exception 'Not allowed';
    end if;
    if new.total_worker_limit > coalesce(old.total_worker_limit, old.slots, 1) then
      raise exception 'Explicit employer approval via approve_worker_limit_increase is required before increasing Total Worker Limit';
    end if;
    uniq_acc := gig_unique_accepted_count(old.id);
    if new.total_worker_limit < uniq_acc then
      raise exception 'Cannot reduce Total Worker Limit below % already-accepted worker(s)', uniq_acc;
    end if;
    if new.status = 'filled' and coalesce(old.status, 'open') <> 'filled' and not gig_is_fully_staffed(old.id) then
      raise exception 'Cannot mark gig fully staffed while required time intervals remain uncovered';
    end if;
    if (
      new.rate is distinct from old.rate
      or new.hours is distinct from old.hours
      or new.start_time is distinct from old.start_time
      or new.end_time is distinct from old.end_time
      or new.work_date is distinct from old.work_date
      or new.slots is distinct from old.slots
      or new.simultaneous_staff is distinct from old.simultaneous_staff
      or new.comp_type is distinct from old.comp_type
      or new.scheduling_mode is distinct from old.scheduling_mode
      or new.age_policy is distinct from old.age_policy
    ) and uniq_acc > 0 then
      raise exception 'Cannot change agreed compensation, schedule, age eligibility, or simultaneous staffing after a Gigler has been accepted';
    end if;
    if (
      new.mode is distinct from old.mode
      or new.municipality is distinct from old.municipality
      or new.location_address is distinct from old.location_address
      or new.lat is distinct from old.lat
      or new.lng is distinct from old.lng
    ) and uniq_acc > 0 then
      raise exception 'Cannot change work mode or venue location after a Gigler has been accepted';
    end if;
    if new.status = 'open' and old.status is distinct from 'open' and new.work_date < (now() at time zone 'Asia/Manila')::date then
      raise exception 'Cannot reopen a past-date gig; duplicate it for a future date instead';
    end if;
  end if;
  return new;
end $$;

create or replace function feedback_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('giglet.trusted_rpc', true), '') <> '1' and not is_admin() then
    if coalesce(new.message, '') ~* '\[(FEE_SETTLEMENT|WAGE_DISPUTE|REVIEW_DISPUTE|PASSPORT_ERROR|AI_REPORT|SUSPENSION_APPEAL|DELETE_ACCOUNT|ATTENDANCE_OVERRIDE|ADMIN)\]' then
      raise exception 'System tags cannot be submitted via the public contact form';
    end if;
  end if;
  new.status := 'New';
  return new;
end $$;
drop trigger if exists feedback_guard_t on feedback;
create trigger feedback_guard_t before insert on feedback for each row execute function feedback_guard();
drop trigger if exists gig_guard_t on gigs;
create trigger gig_guard_t before insert or update on gigs for each row execute function gig_guard();

create or replace function app_insert_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  sp record;
  g gigs;
  emp record;
  stu_email text := '';
  emp_email text := '';
  stu_age int;
  day_hrs numeric := 0;
  txt_blob text := '';
  gs int;
  ge int;
  s_min int;
  e_min int;
  sel_hrs numeric := 0;
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if new.student_id <> auth.uid() then raise exception 'Not allowed'; end if;
  select * into sp from profiles where id = new.student_id;
  if not found or sp.role <> 'student' or coalesce(sp.suspended, false) then
    raise exception 'Only active Giglers can apply';
  end if;
  if sp.birthdate is null then
    raise exception 'Add your birthdate first';
  end if;
  stu_age := date_part('year', age(sp.birthdate))::int;
  if stu_age < 15 then
    raise exception 'Giglet is for ages 15 and up';
  end if;

  select * into g from gigs where id = new.gig_id;
  if not found or g.status <> 'open' or coalesce(g.partial_coverage_accepted, false) or coalesce(g.review_status, 'approved') <> 'approved' or g.work_date < (now() at time zone 'Asia/Manila')::date or (g.application_deadline is not null and g.application_deadline < (now() at time zone 'Asia/Manila')::date) then
    raise exception 'This gig is not open for applications';
  end if;

  select * into emp from profiles where id = g.employer_id;
  if not found or not coalesce(emp.verified, false) or coalesce(emp.suspended, false) then
    raise exception 'This employer is not verified yet';
  end if;

  select lower(trim(coalesce(email, ''))) into stu_email from auth.users where id = new.student_id;
  select lower(trim(coalesce(email, ''))) into emp_email from auth.users where id = g.employer_id;
  if g.employer_id = new.student_id
     or (stu_email <> '' and emp_email <> '' and stu_email = emp_email)
     or (length(regexp_replace(coalesce(sp.phone, ''), '\D', '', 'g')) >= 10
         and right(regexp_replace(coalesce(sp.phone, ''), '\D', '', 'g'), 10) = right(regexp_replace(coalesce(emp.phone, ''), '\D', '', 'g'), 10)) then
    raise exception 'Cannot apply to a listing posted by an account sharing your own email or mobile number';
  end if;

  select gb.start_min, gb.end_min into gs, ge from gig_bounds_minutes(g) gb;
  select aw.start_min, aw.end_min into s_min, e_min
  from app_window_minutes(g, new.availability, new.avail_start, new.avail_end, new.avail_start, new.avail_end) aw;

  if coalesce(g.scheduling_mode, 'full') = 'full' then
    if s_min <> gs or e_min <> ge then
      raise exception 'Full-Shift gigs require covering the entire posted schedule (% - %)', minutes_to_hhmm(gs), minutes_to_hhmm(ge);
    end if;
  else
    if s_min < gs or e_min > ge or (e_min - s_min) < 30 then
      raise exception 'Selected availability must be at least 30 minutes within the posted gig schedule (% - %)', minutes_to_hhmm(gs), minutes_to_hhmm(ge);
    end if;
  end if;

  new.avail_start := minutes_to_hhmm(s_min);
  new.avail_end := minutes_to_hhmm(e_min);
  new.assigned_start := new.avail_start;
  new.assigned_end := new.avail_end;
  new.schedule_change_status := 'none';
  new.schedule_change_request := null;
  sel_hrs := round(((e_min - s_min)::numeric / 60.0), 2);

  if exists (
    select 1
    from applications a2
    join gigs g2 on g2.id = a2.gig_id
    cross join lateral app_window_minutes(g2, a2.availability, a2.avail_start, a2.avail_end, a2.assigned_start, a2.assigned_end) w2
    where a2.student_id = sp.id
      and a2.status = 'Accepted'
      and g2.work_date = g.work_date
      and (
        (w2.start_min < e_min and s_min < w2.end_min)
        or (
          g2.id <> g.id
          and coalesce(g.mode, 'physical') <> 'online'
          and coalesce(g2.mode, 'physical') <> 'online'
          and w2.start_min < (e_min + 30)
          and (s_min - 30) < w2.end_min
        )
      )
  ) then
    raise exception 'Schedule conflict or 30-min physical travel buffer conflict with your confirmed Accepted shift on %', g.work_date;
  end if;

  if length(regexp_replace(coalesce(sp.phone, ''), '\D', '', 'g')) >= 10 and exists (
    select 1
    from applications a_dup
    join profiles p_dup on p_dup.id = a_dup.student_id
    where a_dup.gig_id = g.id
      and a_dup.student_id <> sp.id
      and a_dup.status in ('Accepted', 'Completed')
      and not coalesce(a_dup.no_show, false)
      and right(regexp_replace(coalesce(p_dup.phone, ''), '\D', '', 'g'), 10) = right(regexp_replace(sp.phone, '\D', '', 'g'), 10)
  ) then
    raise exception 'An accepted worker on this gig already shares this verified mobile number';
  end if;

  if coalesce(g.age_policy, 'daytime_15_plus') = 'adults_18_plus' and stu_age < 18 then
    raise exception 'This night/adult-only shift is restricted to 18+ Adult Giglers only.';
  end if;

  if stu_age < 18 then
    if s_min < 360 or e_min > 1200 then
      raise exception 'Minor shifts must be within daytime hours (6:00 AM - 8:00 PM)';
    end if;
    select coalesce(sum(round(((w2.end_min - w2.start_min)::numeric / 60.0), 2)), 0) into day_hrs
    from applications a2
    join gigs g2 on g2.id = a2.gig_id
    cross join lateral app_window_minutes(g2, a2.availability, a2.avail_start, a2.avail_end, a2.assigned_start, a2.assigned_end) w2
    where a2.student_id = sp.id
      and a2.status in ('Pending', 'Accepted')
      and g2.work_date = g.work_date;
    if coalesce(day_hrs, 0) + sel_hrs > 8 then
      raise exception 'Minors cannot exceed 8 total gig hours on the same day';
    end if;
    txt_blob := coalesce(g.title, '') || ' ' || coalesce(g.description, '') || ' ' || coalesce(g.requirements, '');
    if txt_blob ~* '\y(alcohol|liquor|beer|nightclub|bartender|casino|gambling|betting|welding|chainsaw|scaffolding|rooftop|excavation|chemical|pesticide|overnight|graveyard|night\s*shift|escort|bikini|lingerie|registration\s*fee|placement\s*fee)\y' then
      raise exception 'Listing blocked by Minor Safety Protocol (hazardous or restricted terms)';
    end if;
    if sp.consent_status <> 'verified' or not exists (
      select 1 from consent_requests cr
      where cr.student_id = sp.id
        and cr.status = 'approved'
        and not coalesce(cr.revoked, false)
        and coalesce(trim(cr.id_path), '') <> ''
        and coalesce(trim(cr.photo_path), '') <> ''
        and coalesce(trim(cr.signature_path), '') <> ''
    ) then
      raise exception 'Verified guardian consent documents (ID, picture, signature) are required before applying';
    end if;
  end if;

  new.status := case when coalesce(new.status, 'Pending') = 'Waitlisted' then 'Waitlisted' else 'Pending' end;
  new.pay_status := 'unpaid';
  new.fee_paid := false;
  new.fee_waived := false;
  new.no_show := false;
  return new;
end $$;
drop trigger if exists app_insert_guard_t on applications;
create trigger app_insert_guard_t before insert on applications for each row execute function app_insert_guard();

create or replace function message_insert_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  sp record;
  stu_age int;
  adm record;
  msg_txt text := coalesce(new.body, '');
begin
  select id, birthdate, full_name into sp from profiles where id = new.student_id;
  if sp.birthdate is not null then
    stu_age := date_part('year', age(sp.birthdate))::int;
    if stu_age < 18 then
      if msg_txt ~* '(registration\s*fee|placement\s*fee|processing\s*fee|deposit\s*first|pay.*before|send\s*(gcash|maya|money|load)|cash\s*bond|send.*(pic|photo|selfie|video|nude|body)|private\s*photo|alone\s*in\s*(my|a)\s*room|don''?t\s*tell\s*(your\s*)?(mom|dad|parent|guardian))' then
        raise exception 'Blocked by Minor Safety Protocol: prohibited fee, private photo, or secrecy request.';
      end if;
      if msg_txt ~* '(09[0-9]{9}|\+639[0-9]{9}|telegram|viber|whatsapp|dm\s*me\s*on|add\s*me\s*on)' then
        insert into safety_alerts (student_id, actor_id, gig_id, kind, severity, detail)
        values (
          new.student_id,
          new.sender_id,
          new.gig_id,
          'minor_chat_contact',
          'caution',
          'Off-platform contact or phone number shared in minor chat: ' || left(msg_txt, 160)
        );
        for adm in select id from profiles where role = 'admin' loop
          insert into notifications (user_id, body)
          values (adm.id, 'Minor Safety Alert: off-platform contact flagged in chat for ' || coalesce(sp.full_name, 'Minor Gigler') || '.');
        end loop;
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists message_insert_guard_t on messages;
create trigger message_insert_guard_t before insert on messages for each row execute function message_insert_guard();

create or replace function message_update_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  sp record;
  stu_age int;
  adm record;
  msg_txt text := coalesce(new.body, '');
begin
  if auth.uid() is null or is_admin() then return new; end if;

  if new.gig_id <> old.gig_id or new.student_id <> old.student_id or new.sender_id <> old.sender_id or new.created_at <> old.created_at then
    raise exception 'Not allowed to alter message metadata.';
  end if;

  if new.body is distinct from old.body or new.deleted_for_all is distinct from old.deleted_for_all then
    if auth.uid() <> old.sender_id then
      raise exception 'Only the sender can edit or unsend a message for everyone.';
    end if;
    if coalesce(old.deleted_for_all, false) then
      raise exception 'Message was already unsent.';
    end if;
    if now() - old.created_at > interval '15 minutes' then
      raise exception 'Messages can only be edited or unsent for everyone within 15 minutes of sending.';
    end if;

    if coalesce(new.deleted_for_all, false) then
      new.body := '';
      new.edited_at := now();
    else
      if length(trim(msg_txt)) = 0 then
        raise exception 'Message text cannot be empty.';
      end if;
      new.edited_at := now();
      select id, birthdate, full_name into sp from profiles where id = new.student_id;
      if sp.birthdate is not null then
        stu_age := date_part('year', age(sp.birthdate))::int;
        if stu_age < 18 then
          if msg_txt ~* '(registration\s*fee|placement\s*fee|processing\s*fee|deposit\s*first|pay.*before|send\s*(gcash|maya|money|load)|cash\s*bond|send.*(pic|photo|selfie|video|nude|body)|private\s*photo|alone\s*in\s*(my|a)\s*room|don''?t\s*tell\s*(your\s*)?(mom|dad|parent|guardian))' then
            raise exception 'Blocked by Minor Safety Protocol: prohibited fee, private photo, or secrecy request.';
          end if;
          if msg_txt ~* '(09[0-9]{9}|\+639[0-9]{9}|telegram|viber|whatsapp|dm\s*me\s*on|add\s*me\s*on)' then
            insert into safety_alerts (student_id, actor_id, gig_id, kind, severity, detail)
            values (
              new.student_id,
              auth.uid(),
              new.gig_id,
              'minor_chat_contact',
              'caution',
              'Off-platform contact shared via message edit in minor chat: ' || left(msg_txt, 160)
            );
            for adm in select id from profiles where role = 'admin' loop
              insert into notifications (user_id, body)
              values (adm.id, 'Minor Safety Alert: off-platform contact flagged in edited chat for ' || coalesce(sp.full_name, 'Minor Gigler') || '.');
            end loop;
          end if;
        end if;
      end if;
    end if;
  end if;

  return new;
end $$;
drop trigger if exists message_update_guard_t on messages;
create trigger message_update_guard_t before update on messages for each row execute function message_update_guard();

create or replace function hide_message_for_me(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  m record;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select id, student_id, gig_id into m from messages where id = p_id;
  if m.id is null then raise exception 'Message not found'; end if;
  if m.student_id <> uid and not owns_gig(m.gig_id) and not is_admin() then
    raise exception 'Not allowed';
  end if;
  update messages
  set hidden_by = case
    when uid = any(coalesce(hidden_by, '{}')) then hidden_by
    else array_append(coalesce(hidden_by, '{}'), uid)
  end
  where id = p_id;
end $$;
grant execute on function hide_message_for_me(bigint) to authenticated;

create or replace function react_message(p_id bigint, p_emoji text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  m record;
  em text := trim(coalesce(p_emoji, ''));
  cur jsonb;
  arr jsonb;
  next_arr jsonb;
  uid_txt text;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if em = '' or length(em) > 12 then raise exception 'Invalid reaction'; end if;
  select id, student_id, gig_id, reactions, deleted_for_all into m from messages where id = p_id;
  if m.id is null then raise exception 'Message not found'; end if;
  if m.student_id <> uid and not owns_gig(m.gig_id) and not is_admin() then
    raise exception 'Not allowed';
  end if;
  if coalesce(m.deleted_for_all, false) then
    raise exception 'Cannot react to an unsent message';
  end if;
  uid_txt := uid::text;
  cur := coalesce(m.reactions, '{}'::jsonb);
  arr := coalesce(cur -> em, '[]'::jsonb);
  if exists (select 1 from jsonb_array_elements_text(arr) v where v = uid_txt) then
    select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) into next_arr
    from jsonb_array_elements_text(arr) v where v <> uid_txt;
  else
    next_arr := arr || jsonb_build_array(uid_txt);
  end if;
  if jsonb_array_length(next_arr) = 0 then
    cur := cur - em;
  else
    cur := jsonb_set(cur, array[em], next_arr, true);
  end if;
  update messages set reactions = cur where id = p_id;
  return cur;
end $$;
grant execute on function react_message(bigint, text) to authenticated;

create or replace function fill_gig() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  st text;
  pca boolean;
  fully_covered boolean;
begin
  select status, coalesce(partial_coverage_accepted, false) into st, pca from gigs where id = new.gig_id;
  fully_covered := gig_is_fully_staffed(new.gig_id);
  if fully_covered and st = 'open' then
    update gigs set status = 'filled' where id = new.gig_id;
  elsif not fully_covered and st = 'filled' and not pca then
    update gigs set status = 'open' where id = new.gig_id;
  end if;
  return null;
end $$;
drop trigger if exists fill_gig_t on applications;
create trigger fill_gig_t after insert or update on applications for each row execute function fill_gig();

create or replace function app_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  g gigs;
  sp profiles;
  stu_age int;
  as_min int;
  ae_min int;
  cur int;
  nxt int;
  cnt int;
  req int;
  twl int;
  uniq_cnt int;
  manila_now timestamp;
  manila_date date;
  manila_min int;
begin
  if auth.uid() is null or is_admin() or current_setting('giglet.trusted_rpc', true) = '1' then return new; end if;
  if new.gig_id <> old.gig_id
     or new.student_id <> old.student_id
     or new.fee_paid is distinct from old.fee_paid
     or new.fee_waived is distinct from old.fee_waived
     or new.escrow_status is distinct from old.escrow_status
     or new.escrow_verification_status is distinct from old.escrow_verification_status
     or new.escrow_amount is distinct from old.escrow_amount
     or new.escrow_fee_php is distinct from old.escrow_fee_php
     or new.escrow_channel is distinct from old.escrow_channel
     or new.escrow_ref is distinct from old.escrow_ref
     or new.escrow_session_id is distinct from old.escrow_session_id
     or new.escrow_funded_at is distinct from old.escrow_funded_at
     or new.escrow_released_at is distinct from old.escrow_released_at
     or new.cashout_status is distinct from old.cashout_status
     or new.cashout_ref is distinct from old.cashout_ref
     or new.cashout_requested_at is distinct from old.cashout_requested_at
     or new.schedule_change_status is distinct from old.schedule_change_status
     or new.schedule_change_request is distinct from old.schedule_change_request
     or new.replaced_by_id is distinct from old.replaced_by_id then
    raise exception 'Not allowed';
  end if;
  manila_now := now() at time zone 'Asia/Manila';
  manila_date := manila_now::date;
  manila_min := extract(hour from manila_now)::int * 60 + extract(minute from manila_now)::int;

  if old.status = 'Completed' and new.status is distinct from 'Completed' then
    raise exception 'Completed gig records are permanently sealed and cannot be altered';
  end if;

  if auth.uid() = old.student_id then
    if new.status is distinct from old.status and new.status <> 'Withdrawn' then raise exception 'Students can only withdraw'; end if;
    if new.status = 'Withdrawn' and old.status not in ('Pending', 'Accepted', 'Waitlisted') then raise exception 'Cannot withdraw now'; end if;
    if new.status = 'Withdrawn' and old.checked_in is not null then
      raise exception 'Cannot withdraw after checking in; contact the employer or Support';
    end if;
    if new.rating_quality is distinct from old.rating_quality
       or new.rating_punctuality is distinct from old.rating_punctuality
       or new.rating_attitude is distinct from old.rating_attitude
       or new.feedback is distinct from old.feedback
       or new.no_show is distinct from old.no_show
       or new.pay_method is distinct from old.pay_method
       or new.pay_ref is distinct from old.pay_ref
       or new.paid_at is distinct from old.paid_at
       or new.pay_proof_path is distinct from old.pay_proof_path
       or new.endorsed is distinct from old.endorsed
       or new.assigned_start is distinct from old.assigned_start
       or new.assigned_end is distinct from old.assigned_end
       or new.actual_hours is distinct from old.actual_hours
       or new.rejection_reason is distinct from old.rejection_reason
       or new.check_in_override_note is distinct from old.check_in_override_note then
      raise exception 'Not allowed';
    end if;
    if new.dispute_status is distinct from old.dispute_status and not (new.dispute_status = 'open' and coalesce(old.dispute_status, 'none') in ('none', '')) then
      raise exception 'Not allowed';
    end if;
    if (new.avail_start is distinct from old.avail_start or new.avail_end is distinct from old.avail_end) and old.status = 'Accepted' then
      raise exception 'Confirmed schedule changes require employer approval';
    end if;
    if new.pay_status is distinct from old.pay_status and not (coalesce(old.pay_status, 'unpaid') = 'paid' and new.pay_status = 'confirmed') then
      raise exception 'You can only confirm a recorded payment';
    end if;
    if new.employer_rating is distinct from old.employer_rating and old.status <> 'Completed' then
      raise exception 'Rate after completion';
    end if;
    if (new.checked_in is distinct from old.checked_in or new.checked_out is distinct from old.checked_out) and old.status <> 'Accepted' then
      raise exception 'Not accepted yet';
    end if;
    if new.checked_out is not null and old.checked_out is null and coalesce(new.checked_in, old.checked_in) is null then
      raise exception 'Check in before checking out';
    end if;
    if (new.checked_in is not null and old.checked_in is null) or (new.checked_out is not null and old.checked_out is null) then
      select * into g from gigs where id = old.gig_id;
      select aw.start_min, aw.end_min into as_min, ae_min
      from app_window_minutes(g, old.availability, old.avail_start, old.avail_end, old.assigned_start, old.assigned_end) aw;
      if new.checked_in is not null and old.checked_in is null then
        if g.work_date > manila_date or (g.work_date = manila_date and manila_min < as_min - 30) then
          raise exception 'Check-in opens 30 minutes before your shift starts (%)', minutes_to_hhmm(as_min);
        end if;
        if g.work_date < manila_date - 1 or (g.work_date = manila_date and manila_min > ae_min + 120) then
          raise exception 'Check-in window has closed for this shift';
        end if;
        if exists (select 1 from application_checkins ac where ac.application_id = old.id and ac.verified_at is null) then
          raise exception 'Verify the employer''s 4-digit check-in PIN first before checking in';
        end if;
        new.checked_in := now();
      end if;
      if new.checked_out is not null and old.checked_out is null then
        if g.work_date = manila_date and manila_min < as_min then
          raise exception 'Cannot check out before shift starts';
        end if;
        new.checked_out := now();
      end if;
    end if;
  else
    if new.availability is distinct from old.availability
       or new.avail_start is distinct from old.avail_start
       or new.avail_end is distinct from old.avail_end
       or new.message is distinct from old.message
       or new.checked_in is distinct from old.checked_in
       or new.checked_out is distinct from old.checked_out
       or new.employer_rating is distinct from old.employer_rating
       or new.withdrawal_reason is distinct from old.withdrawal_reason then
      raise exception 'Not allowed';
    end if;
    if new.dispute_status is distinct from old.dispute_status and not (new.dispute_status = 'open' and coalesce(old.dispute_status, 'none') in ('none', '')) then
      raise exception 'Not allowed';
    end if;
    if coalesce(old.checked_in is not null, false) and (coalesce(new.no_show, false) or new.status = 'Cancelled') then
      raise exception 'Cannot cancel or mark no-show after the worker has checked in';
    end if;
    if new.status = 'Rejected' and old.status is distinct from 'Rejected' and length(trim(coalesce(new.rejection_reason, ''))) < 5 then
      raise exception 'Provide a brief rejection reason (at least 5 characters)';
    end if;
    if new.rejection_reason is distinct from old.rejection_reason
       and not (new.status in ('Rejected', 'Cancelled') or coalesce(new.no_show, false)) then
      raise exception 'Rejection reasons may only be set when rejecting, cancelling, or marking no-show';
    end if;
    if new.status not in ('Pending', 'Accepted', 'Waitlisted', 'Rejected', 'Completed', 'Cancelled') then
      raise exception 'Bad status';
    end if;
    if new.status = 'Completed' and old.status is distinct from 'Completed' then
      if old.status <> 'Accepted' or coalesce(new.no_show, old.no_show, false) then
        raise exception 'Only Accepted non-absent workers can be marked Completed';
      end if;
      if old.checked_in is null and length(trim(coalesce(new.check_in_override_note, old.check_in_override_note, ''))) < 8 then
        raise exception 'Verify Check-in PIN or record an 8+ character attendance confirmation note first';
      end if;
      select * into g from gigs where id = old.gig_id;
      select aw.start_min, aw.end_min into as_min, ae_min
      from app_window_minutes(g, old.availability, old.avail_start, old.avail_end, old.assigned_start, old.assigned_end) aw;
      if (g.work_date > manila_date or (g.work_date = manila_date and manila_min < ae_min - 15))
         and length(trim(coalesce(new.check_in_override_note, old.check_in_override_note, ''))) < 8 then
        raise exception 'Cannot complete shift more than 15 minutes before scheduled end without a written exception note';
      end if;
    end if;
    if new.status = 'Accepted' and old.status is distinct from 'Accepted' then
      select * into g from gigs where id = old.gig_id for update;
      select * into sp from profiles where id = old.student_id for update;
      if coalesce(g.status, 'open') <> 'open' then
        raise exception 'This gig is not open for hiring';
      end if;
      if g.work_date < manila_date or (g.application_deadline is not null and g.application_deadline < manila_date) then
        raise exception 'Cannot accept applications for an expired gig';
      end if;
      if coalesce(g.partial_coverage_accepted, false) then
        raise exception 'Partial coverage already accepted; hiring is closed';
      end if;
      if sp.role <> 'student' or coalesce(sp.suspended, false) then
        raise exception 'Student account is not eligible';
      end if;
      if sp.birthdate is not null then
        stu_age := date_part('year', age(sp.birthdate))::int;
        if stu_age < 15 then raise exception 'Giglet is for ages 15 and up'; end if;
        if stu_age < 18 and (
          sp.consent_status <> 'verified' or not exists (
            select 1 from consent_requests cr
            where cr.student_id = sp.id
              and cr.status = 'approved'
              and not coalesce(cr.revoked, false)
              and coalesce(trim(cr.id_path), '') <> ''
              and coalesce(trim(cr.photo_path), '') <> ''
              and coalesce(trim(cr.signature_path), '') <> ''
          )
        ) then
          raise exception 'Verified non-revoked 3-document guardian consent is required before accepting a minor';
        end if;
      end if;
      if length(regexp_replace(coalesce(sp.phone, ''), '\D', '', 'g')) >= 10 and exists (
        select 1
        from applications a_dup
        join profiles p_dup on p_dup.id = a_dup.student_id
        where a_dup.gig_id = g.id
          and a_dup.student_id <> sp.id
          and a_dup.status in ('Accepted', 'Completed')
          and not coalesce(a_dup.no_show, false)
          and right(regexp_replace(coalesce(p_dup.phone, ''), '\D', '', 'g'), 10) = right(regexp_replace(sp.phone, '\D', '', 'g'), 10)
      ) then
        raise exception 'Another accepted worker on this gig already shares this verified mobile number';
      end if;

      req := greatest(1, coalesce(g.simultaneous_staff, g.slots, 1));
      twl := greatest(req, coalesce(g.total_worker_limit, g.slots, req));

      select count(distinct a_lim.student_id)::int into uniq_cnt
      from applications a_lim
      where a_lim.gig_id = g.id
        and a_lim.id <> old.id
        and a_lim.student_id <> old.student_id
        and a_lim.status in ('Accepted', 'Completed')
        and not coalesce(a_lim.no_show, false);
      if uniq_cnt >= twl then
        raise exception 'Total Worker Limit reached (%/%). Request explicit employer approval to increase the limit or adjust worker schedules.', uniq_cnt, twl;
      end if;

      select aw.start_min, aw.end_min into as_min, ae_min
      from app_window_minutes(g, new.availability, new.avail_start, new.avail_end, coalesce(new.assigned_start, new.avail_start), coalesce(new.assigned_end, new.avail_end)) aw;
      new.assigned_start := minutes_to_hhmm(as_min);
      new.assigned_end := minutes_to_hhmm(ae_min);

      if coalesce(g.age_policy, 'daytime_15_plus') = 'adults_18_plus' and (sp.birthdate is null or date_part('year', age(sp.birthdate))::int < 18) then
        raise exception 'This night/adult-only shift is restricted to 18+ Adult Giglers only.';
      end if;
      if sp.birthdate is not null and date_part('year', age(sp.birthdate))::int < 18 and (as_min < 360 or ae_min > 1200) then
        raise exception 'Minors (15-17) can only be accepted for daytime hours (6:00 AM - 8:00 PM).';
      end if;

      if exists (
        select 1
        from applications a2
        join gigs g2 on g2.id = a2.gig_id
        cross join lateral app_window_minutes(g2, a2.availability, a2.avail_start, a2.avail_end, a2.assigned_start, a2.assigned_end) w2
        where a2.student_id = old.student_id
          and a2.id <> old.id
          and a2.status = 'Accepted'
          and g2.work_date = g.work_date
          and (
            (w2.start_min < ae_min and as_min < w2.end_min)
            or (
              g2.id <> g.id
              and coalesce(g.mode, 'physical') <> 'online'
              and coalesce(g2.mode, 'physical') <> 'online'
              and w2.start_min < (ae_min + 30)
              and (as_min - 30) < w2.end_min
            )
          )
      ) then
        raise exception 'Student already has a confirmed overlapping shift or <30m physical travel conflict on %', g.work_date;
      end if;

      cur := as_min;
      while cur < ae_min loop
        nxt := least(ae_min, cur + 30);
        select count(*)::int into cnt
        from applications a3,
             lateral app_window_minutes(g, a3.availability, a3.avail_start, a3.avail_end, a3.assigned_start, a3.assigned_end) w3
        where a3.gig_id = g.id
          and a3.id <> old.id
          and a3.status in ('Accepted', 'Completed')
          and not coalesce(a3.no_show, false)
          and w3.start_min < nxt
          and w3.end_min > cur;
        if cnt >= req then
          raise exception 'Interval % - % is already fully staffed (%/%)', minutes_to_hhmm(cur), minutes_to_hhmm(nxt), cnt, req;
        end if;
        cur := nxt;
      end loop;
    end if;
    if (
      new.rating_quality is distinct from old.rating_quality
      or new.rating_punctuality is distinct from old.rating_punctuality
      or new.rating_attitude is distinct from old.rating_attitude
    ) and new.status <> 'Completed' then
      raise exception 'Ratings may only be submitted when work is marked Completed';
    end if;
    if exists (select 1 from gigs g where g.id = old.gig_id and g.employer_id = old.student_id) then
      raise exception 'Self-reviews are not allowed';
    end if;
    if new.pay_status is distinct from old.pay_status and not (coalesce(old.pay_status, 'unpaid') = 'unpaid' and new.pay_status = 'paid' and old.status = 'Completed') then
      raise exception 'Record payment after the gig is completed';
    end if;
  end if;
  if new.status = 'Accepted' and old.status is distinct from 'Accepted' then
    insert into application_checkins (application_id, gig_id, student_id, pin_code)
    values (
      old.id,
      old.gig_id,
      old.student_id,
      lpad((1000 + (('x' || substr(md5(gen_random_uuid()::text || ':' || old.id::text || ':' || random()::text), 1, 6))::bit(24)::int % 9000))::text, 4, '0')
    )
    on conflict (application_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists app_guard_t on applications;
create trigger app_guard_t before update on applications for each row execute function app_guard();

create or replace function notify_app() returns trigger
language plpgsql security definer set search_path = public as $$
declare g gigs; sn text; en text;
begin
  select * into g from gigs where id = new.gig_id;
  select full_name into sn from profiles where id = new.student_id;
  select coalesce(nullif(trim(business_name), ''), full_name, 'Employer') into en from profiles where id = g.employer_id;
  if tg_op = 'INSERT' then
    insert into notifications (user_id, body, kind, link)
    values (g.employer_id, coalesce(sn, 'A Gigler') || ' applied to ' || g.title || '.', 'app', 'gig:' || g.id::text);
    insert into notifications (user_id, body, kind, link)
    values (new.student_id, '✔ Application Sent: ' || coalesce(en, 'Employer') || ' has been informed of your application for "' || g.title || '".', 'app', 'app:' || new.id::text);
  elsif new.status is distinct from old.status then
    if auth.uid() = new.student_id then
      if old.status = 'Accepted' and new.status in ('Withdrawn', 'Cancelled') then
        insert into notifications (user_id, body, kind, link)
        values (g.employer_id, '⚠️ Confirmed Worker Cancelled: ' || coalesce(sn, 'A Gigler') || ' withdrew from "' || g.title || '". Open shift positions were restored.', 'app', 'gig:' || g.id::text);
      else
        insert into notifications (user_id, body, kind, link)
        values (g.employer_id, coalesce(sn, 'A Gigler') || ' set ' || g.title || ' to ' || new.status || '.', 'app', 'app:' || new.id::text);
      end if;
    else
      insert into notifications (user_id, body, kind, link)
      values (new.student_id, 'Your application for ' || g.title || ' is now ' || new.status || '.', 'app', 'app:' || new.id::text);
    end if;
  elsif new.schedule_change_status is distinct from old.schedule_change_status then
    if new.schedule_change_status = 'pending' then
      insert into notifications (user_id, body, kind, link)
      values (g.employer_id, '🕒 Schedule Change Request: ' || coalesce(sn, 'A Gigler') || ' requested new hours for "' || g.title || '". Review and approve or decline.', 'app', 'gig:' || g.id::text);
    elsif new.schedule_change_status = 'approved' then
      insert into notifications (user_id, body, kind, link)
      values (new.student_id, '✅ Schedule Change Approved for "' || g.title || '": ' || coalesce(new.assigned_start, '') || ' – ' || coalesce(new.assigned_end, '') || '.', 'app', 'app:' || new.id::text);
    elsif new.schedule_change_status = 'rejected' then
      insert into notifications (user_id, body, kind, link)
      values (new.student_id, '❌ Schedule Change Declined for "' || g.title || '". Your confirmed shift remains ' || coalesce(new.assigned_start, '') || ' – ' || coalesce(new.assigned_end, '') || '.', 'app', 'app:' || new.id::text);
    end if;
  elsif new.pay_status is distinct from old.pay_status then
    if new.pay_status = 'paid' then
      insert into notifications (user_id, body, kind, link)
      values (new.student_id, 'Payment recorded for ' || g.title || '. Please confirm you received it.', 'pay', 'app:' || new.id::text);
    else
      insert into notifications (user_id, body, kind, link)
      values (g.employer_id, coalesce(sn, 'A Gigler') || ' confirmed receiving payment for ' || g.title || '.', 'pay', 'app:' || new.id::text);
    end if;
  elsif new.checked_in is distinct from old.checked_in or new.checked_out is distinct from old.checked_out then
    insert into notifications (user_id, body, kind, link)
    values (g.employer_id, coalesce(sn, 'A Gigler') || ' checked in/out for ' || g.title || '.', 'app', 'app:' || new.id::text);
  end if;
  return new;
end $$;
drop trigger if exists notify_app_t on applications;
create trigger notify_app_t after insert or update on applications for each row execute function notify_app();

create or replace function notify_msg() returns trigger
language plpgsql security definer set search_path = public as $$
declare g gigs; rec uuid; sn text;
begin
  select * into g from gigs where id = new.gig_id;
  select full_name into sn from profiles where id = new.sender_id;
  rec := case when new.sender_id = new.student_id then g.employer_id else new.student_id end;
  insert into notifications (user_id, body, kind, link)
  values (rec, coalesce(sn, 'Someone') || ' sent a message about ' || g.title || '.', 'msg', 'chat:' || new.gig_id::text || '|' || new.student_id::text);
  return new;
end $$;
drop trigger if exists notify_msg_t on messages;
create trigger notify_msg_t after insert on messages for each row execute function notify_msg();

-- 8. Views (public employer directory, stats, student cards, reviews & opt-in Passport)
drop view if exists gig_counts cascade;
drop view if exists passport_public cascade;
drop view if exists student_public cascade;
drop view if exists student_stats cascade;
drop view if exists employer_public cascade;
drop view if exists employer_reviews cascade;
drop view if exists student_reviews cascade;

create view gig_counts as
  select
    a.gig_id,
    count(*) filter (where a.status not in ('Withdrawn', 'Cancelled', 'Rejected'))::int as applicant_count,
    count(*) filter (where a.status in ('Accepted', 'Completed'))::int as accepted_count,
    count(*) filter (where a.status = 'Pending')::int as waitlisted_count
  from applications a
  group by a.gig_id;
grant select on gig_counts to anon, authenticated;

create view employer_public as
  select
    p.id,
    coalesce(p.business_name, p.full_name) as name,
    p.municipality,
    p.verified,
    p.suspended,
    coalesce(
      (p.app_state->'plus'->>'status') = 'active'
      and (nullif(p.app_state->'plus'->>'expiresAt','') is null or (p.app_state->'plus'->>'expiresAt')::timestamptz > now()),
      false
    ) as is_plus,
    (
      select avg(a.employer_rating)::numeric(3, 2)
      from applications a
      join gigs g on g.id = a.gig_id
      where g.employer_id = p.id and a.employer_rating is not null
    ) as rating
  from profiles p
  where p.role = 'employer';
grant select on employer_public to anon, authenticated;

create view student_stats as
  select
    a.student_id,
    count(*) filter (where a.status = 'Completed') as done,
    avg((coalesce(a.rating_quality, 0) + coalesce(a.rating_punctuality, 0) + coalesce(a.rating_attitude, 0)) / 3.0)
      filter (where a.status = 'Completed' and a.rating_quality is not null)::numeric(3, 2) as avg_rating,
    count(*) filter (where coalesce(a.no_show, false)) as no_shows
  from applications a
  group by a.student_id;

create view student_public as
  select p.id, p.full_name, p.municipality, p.school, p.skills,
    case
      when p.consent_status = 'revoked' then 'revoked'
      when p.birthdate is not null and date_part('year', age(p.birthdate)) >= 18 then 'verified'
      when p.consent_status = 'verified' and exists (
        select 1 from consent_requests cr
        where cr.student_id = p.id
          and cr.status = 'approved'
          and not coalesce(cr.revoked, false)
          and coalesce(trim(cr.id_path), '') <> ''
          and coalesce(trim(cr.photo_path), '') <> ''
          and coalesce(trim(cr.signature_path), '') <> ''
      ) then 'verified'
      when exists (
        select 1 from consent_requests cr
        where cr.student_id = p.id and cr.status = 'submitted' and not coalesce(cr.revoked, false)
      ) then 'submitted'
      when p.birthdate is not null and date_part('year', age(p.birthdate)) < 18 then 'pending'
      else 'none'
    end as consent_status,
    coalesce(p.verified, false) as id_verified,
    case when p.birthdate is null then null else date_part('year', age(p.birthdate))::int end as age,
    coalesce(st.done, 0) as done, st.avg_rating, coalesce(st.no_shows, 0) as no_shows,
    coalesce((p.app_state->'game'->>'best')::int, 0) as game_best,
    coalesce((p.app_state->'game'->>'coins')::int, 0) as game_coins,
    coalesce((p.app_state->'game'->>'xp')::int, 0) as game_xp,
    coalesce(p.app_state->'certs', '[]'::jsonb) as certs,
    coalesce(
      (p.app_state->'plus'->>'status') = 'active'
      and (nullif(p.app_state->'plus'->>'expiresAt','') is null or (p.app_state->'plus'->>'expiresAt')::timestamptz > now()),
      false
    ) as is_plus,
    (
      select coalesce(jsonb_object_agg(k, c), '{}'::jsonb)
      from (select unnest(a.endorsed) as k, count(*) as c from applications a where a.student_id = p.id group by 1) t
    ) as endorsements
  from profiles p
  left join student_stats st on st.student_id = p.id
  where p.role = 'student' and (
    p.id = auth.uid() or is_admin()
    or exists (select 1 from applications a join gigs g on g.id = a.gig_id where a.student_id = p.id and g.employer_id = auth.uid())
    or exists (select 1 from messages m join gigs g on g.id = m.gig_id where m.student_id = p.id and g.employer_id = auth.uid())
  );
grant select on student_public to authenticated;

create view employer_reviews as
  select
    g.employer_id,
    g.title,
    coalesce(s.full_name, 'Gigler') as student,
    a.employer_rating as rating,
    a.employer_review as review,
    a.created_at
  from applications a
  join gigs g on g.id = a.gig_id
  left join profiles s on s.id = a.student_id
  where a.employer_rating is not null;
grant select on employer_reviews to anon, authenticated;

create view student_reviews as
  select
    a.student_id,
    g.title,
    g.work_date,
    coalesce(e.business_name, e.full_name, 'Employer') as employer,
    round((coalesce(a.rating_quality, 0) + coalesce(a.rating_punctuality, 0) + coalesce(a.rating_attitude, 0)) / 3.0)::int as rating,
    a.feedback
  from applications a
  join gigs g on g.id = a.gig_id
  left join profiles e on e.id = g.employer_id
  where a.status = 'Completed' and a.rating_quality is not null;
grant select on student_reviews to authenticated;

create view passport_public as
  select p.id, p.full_name, p.municipality, p.school, p.skills,
    coalesce((p.app_state->'game'->>'best')::int, 0) as game_best,
    coalesce((p.app_state->'game'->>'coins')::int, 0) as game_coins,
    coalesce((p.app_state->'game'->>'xp')::int, 0) as game_xp,
    coalesce(p.app_state->'certs', '[]'::jsonb) as certs,
    (select count(*) from applications a where a.student_id = p.id and a.status = 'Completed') as done,
    (
      select coalesce(
        json_agg(
          json_build_object(
            'title', g.title,
            'employer', coalesce(e.business_name, e.full_name),
            'date', g.work_date,
            'hours', g.hours,
            'town', g.municipality,
            'rating', round((coalesce(a.rating_quality, 0) + coalesce(a.rating_punctuality, 0) + coalesce(a.rating_attitude, 0)) / 3.0),
            'feedback', a.feedback
          ) order by g.work_date desc
        ),
        '[]'::json
      )
      from applications a
      join gigs g on g.id = a.gig_id
      join profiles e on e.id = g.employer_id
      where a.student_id = p.id and a.status = 'Completed'
    ) as stamps
  from profiles p
  where p.role = 'student' and p.share_passport;
grant select on passport_public to anon, authenticated;

-- 9. Guardian Consent, Payout, Verification, Admin & Export RPCs
-- Drop prior RPC versions first so changed return types or parameter names (42P13) never block upgrades
do $$
declare fn record;
begin
  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = any (array[
        'create_consent_request',
        'consent_info',
        'submit_guardian_consent',
        'emergency_info',
        'payout_info',
        'submit_verification',
        'admin_get_config',
        'admin_set_config',
        'admin_verify',
        'admin_suspend',
        'admin_consent_ok',
        'admin_revoke_consent',
        'admin_feature',
        'admin_mark_fees',
        'admin_gig_review',
        'export_data',
        'complete_oauth_profile',
        'ensure_profile',
        'log_minor_safety_alert',
        'admin_resolve_safety_alert'
      ])
  loop
    execute 'drop function if exists ' || fn.sig || ' cascade';
  end loop;
end $$;

create or replace function ensure_profile() returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  jwt_email text := lower(coalesce(auth.jwt()->>'email', ''));
  is_adm boolean := jwt_email in ('usegiglet.ph+admin@gmail.com', 'admin@giglet.site');
  u record;
  r text;
  bd date := null;
  nm text;
  av text := 'off';
begin
  if uid is null then raise exception 'Not authenticated'; end if;

  if exists (select 1 from profiles where id = uid) then
    if is_adm then
      perform set_config('giglet.trusted_rpc', '1', true);
      update profiles
      set role = 'admin',
          verified = true,
          verify_level = 'admin',
          consent_status = 'none',
          birthdate = null,
          full_name = case
            when lower(coalesce(trim(full_name), '')) in ('', 'usegiglet.ph+admin', 'admin', 'gigler') then 'Giglet Admin'
            else full_name
          end
      where id = uid and (role <> 'admin' or not coalesce(verified, false));
    end if;
    return;
  end if;

  select * into u from auth.users where id = uid;
  r := case when is_adm then 'admin' else coalesce(u.raw_user_meta_data->>'role', 'student') end;
  if r not in ('student', 'employer', 'admin') then r := 'student'; end if;
  if r <> 'admin' then
    begin
      bd := nullif(u.raw_user_meta_data->>'birthdate', '')::date;
    exception when others then
      bd := null;
    end;
  end if;
  nm := case
    when r = 'admin' then coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), 'Giglet Admin')
    else coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), nullif(trim(u.raw_user_meta_data->>'name'), ''), split_part(coalesce(u.email, 'Gigler'), '@', 1))
  end;
  select v into av from app_config where k = 'auto_verify' limit 1;

  insert into profiles (
    id, role, full_name, business_name, birthdate, municipality, school, phone,
    emergency_contact, emergency_phone, guardian_name, guardian_phone,
    consent_status, verified, verify_level, suspended
  ) values (
    uid, r, nm,
    case when r = 'admin' then null else nullif(u.raw_user_meta_data->>'business_name', '') end,
    bd,
    nullif(u.raw_user_meta_data->>'municipality', ''),
    nullif(u.raw_user_meta_data->>'school', ''),
    nullif(u.raw_user_meta_data->>'phone', ''),
    nullif(u.raw_user_meta_data->>'emergency_contact', ''),
    nullif(u.raw_user_meta_data->>'emergency_phone', ''),
    nullif(u.raw_user_meta_data->>'guardian_name', ''),
    nullif(u.raw_user_meta_data->>'guardian_phone', ''),
    case
      when r = 'admin' then 'none'
      when r = 'student' and bd is not null and date_part('year', age(bd)) < 15 then 'revoked'
      when r = 'student' and bd is not null and date_part('year', age(bd)) >= 18 then 'verified'
      when r = 'student' and bd is not null then 'pending'
      else 'none'
    end,
    case
      when r = 'admin' then true
      when r = 'employer' and coalesce(av, 'off') = 'on' then true
      else false
    end,
    case
      when r = 'admin' then 'admin'
      when r = 'employer' and coalesce(av, 'off') = 'on' then 'auto'
      else 'manual'
    end,
    (r = 'student' and bd is not null and date_part('year', age(bd)) < 15)
  ) on conflict (id) do nothing;
end $$;
grant execute on function ensure_profile() to authenticated;

create or replace function create_consent_request() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare tok text;
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  if not exists (select 1 from profiles where id = auth.uid() and role = 'student') then
    raise exception 'Only Gigler accounts can create consent requests';
  end if;
  update consent_requests set status = 'expired' where student_id = auth.uid() and status = 'pending';
  tok := replace(gen_random_uuid()::text, '-', '');
  insert into consent_requests (student_id, token, status) values (auth.uid(), tok, 'pending');
  return tok;
end $$;
grant execute on function create_consent_request() to authenticated;

create or replace function consent_info(t text) returns json
language sql security definer set search_path = public as $$
  select json_build_object('status', c.status, 'student', coalesce(p.full_name, 'Gigler'))
  from consent_requests c
  join profiles p on p.id = c.student_id
  where c.token = t
  limit 1
$$;
grant execute on function consent_info(text) to anon, authenticated;

create or replace function submit_guardian_consent(
  t text, gname text, rel text, gphone text, gemail text, gaddr text, notes text, idp text, php text, sigp text
) returns void
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  select student_id into sid
  from consent_requests
  where token = t and status = 'pending' and not coalesce(revoked, false)
  limit 1;
  if sid is null then raise exception 'Consent link is invalid or already used'; end if;
  if coalesce(trim(gname), '') = '' or coalesce(trim(gaddr), '') = '' or coalesce(gphone, '') !~ '^09[0-9]{9}$' then
    raise exception 'Valid guardian name, 11-digit mobile number, and address are required.';
  end if;
  if coalesce(trim(idp), '') = '' or coalesce(trim(php), '') = '' or coalesce(trim(sigp), '') = '' then
    raise exception 'Guardian valid ID, guardian picture, and guardian signature are all required before submission.';
  end if;
  if idp not like ('guardian/' || t || '/%') or php not like ('guardian/' || t || '/%') or sigp not like ('guardian/' || t || '/%') then
    raise exception 'Invalid document upload path.';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'consent-docs' and name = idp)
     or not exists (select 1 from storage.objects where bucket_id = 'consent-docs' and name = php)
     or not exists (select 1 from storage.objects where bucket_id = 'consent-docs' and name = sigp) then
    raise exception 'Uploaded consent documents could not be verified in storage. Please upload all 3 files again.';
  end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update consent_requests
  set status = 'submitted', reviewed = false, guardian_name = trim(gname), relationship = rel, guardian_phone = gphone,
      guardian_email = gemail, guardian_address = trim(gaddr), emergency_notes = notes,
      id_path = idp, photo_path = php, signature_path = sigp, submitted_at = now()
  where token = t;
  update profiles
  set consent_status = 'submitted', guardian_name = trim(gname), guardian_phone = gphone
  where id = sid;
end $$;
grant execute on function submit_guardian_consent(text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

create or replace function emergency_info(s uuid) returns json
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  ok := is_admin() or s = auth.uid() or exists (
    select 1 from applications a join gigs g on g.id = a.gig_id
    where a.student_id = s and g.employer_id = auth.uid() and a.status in ('Accepted', 'Completed')
  );
  if not ok then return null; end if;
  return (
    select json_build_object(
      'student', p.full_name,
      'age', case when p.birthdate is null then null else date_part('year', age(p.birthdate))::int end,
      'guardian_name', p.guardian_name,
      'guardian_phone', p.guardian_phone,
      'emergency_contact', p.emergency_contact,
      'emergency_phone', p.emergency_phone,
      'notes', (select c.emergency_notes from consent_requests c where c.student_id = s and c.status in ('submitted', 'approved') order by c.id desc limit 1)
    )
    from profiles p where p.id = s
  );
end $$;

create or replace function payout_info(s uuid) returns json
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  ok := is_admin() or s = auth.uid() or exists (
    select 1 from applications a join gigs g on g.id = a.gig_id
    where a.student_id = s and g.employer_id = auth.uid() and a.status in ('Accepted', 'Completed')
  );
  if not ok then return null; end if;
  return (
    select json_build_object('method', p.payout_method, 'name', p.payout_name, 'number', p.payout_number)
    from profiles p where p.id = s
  );
end $$;

create or replace function submit_verification(p text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if coalesce(trim(p), '') = '' or p not like (auth.uid()::text || '/%') or p ~ '\.\.' or position('//' in p) > 0 then
    raise exception 'Invalid verification document path';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'consent-docs' and name = p) then
    raise exception 'Uploaded document not found';
  end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update profiles
  set verification_path = p,
      verify_level = 'pending_doc',
      verified = false
  where id = auth.uid() and role in ('employer', 'student');
end $$;
grant execute on function submit_verification(text) to authenticated;

create or replace function admin_get_config(k text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  return (select v from app_config where app_config.k = admin_get_config.k limit 1);
end $$;
revoke execute on function admin_get_config(text) from public, anon;
grant execute on function admin_get_config(text) to authenticated;

create or replace function admin_set_config(k text, v text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  insert into app_config (k, v) values (k, v) on conflict (k) do update set v = excluded.v;
end $$;

create or replace function admin_verify(u uuid, v boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update profiles set verified = v, verify_level = case when v then 'admin' else 'manual' end where id = u and role in ('employer', 'student');
end $$;

create or replace function admin_suspend(u uuid, s boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update profiles set suspended = s where id = u;
end $$;

create or replace function admin_consent_ok(i bigint) returns void
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  select student_id into sid
  from consent_requests
  where id = i
    and status in ('submitted', 'approved')
    and coalesce(trim(guardian_name), '') <> ''
    and coalesce(trim(guardian_phone), '') <> ''
    and coalesce(trim(id_path), '') <> ''
    and coalesce(trim(photo_path), '') <> ''
    and coalesce(trim(signature_path), '') <> ''
    and not coalesce(revoked, false)
  limit 1;
  if sid is null then
    raise exception 'Cannot approve minor account: Submitted guardian details, valid ID, picture, and signature are all required.';
  end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update consent_requests set status = 'approved', reviewed = true where id = i;
  update profiles set consent_status = 'verified' where id = sid;
end $$;

create or replace function admin_revoke_consent(u uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update profiles set consent_status = 'revoked' where id = u;
  update consent_requests set revoked = true where student_id = u;
end $$;

create or replace function admin_feature(g bigint, f boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  update gigs set featured = f where id = g;
end $$;

create or replace function admin_mark_fees(e uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  update applications set fee_paid = true
  where status = 'Completed' and not coalesce(fee_paid, false)
    and gig_id in (select id from gigs where employer_id = e);
end $$;

create or replace function admin_gig_review(g bigint, s text, note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  update gigs set review_status = s, review_note = note where id = g;
end $$;

create or replace function export_data(p_kind text, p_key text) returns json
language plpgsql security definer set search_path = public as $$
declare expected text;
begin
  select v into expected from app_config where k = 'export_key' limit 1;
  if expected is null or expected = '' or p_key <> expected then
    raise exception 'Invalid export key';
  end if;
  if p_kind = 'gigs' then
    return (select coalesce(json_agg(g), '[]'::json) from gigs g);
  elsif p_kind = 'applications' then
    return (select coalesce(json_agg(a), '[]'::json) from applications a);
  elsif p_kind = 'fees' then
    return (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
      select a.id, g.title, g.work_date, e.business_name, a.fee_paid
      from applications a join gigs g on g.id = a.gig_id join profiles e on e.id = g.employer_id
      where a.status = 'Completed'
    ) t);
  elsif p_kind = 'users' then
    return (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
      select id, role, full_name, business_name, municipality, verified, consent_status, created_at from profiles
    ) t);
  end if;
  return '[]'::json;
end $$;
grant execute on function export_data(text, text) to anon, authenticated;

create or replace function complete_oauth_profile(
  p_role text,
  p_municipality text,
  p_birthdate date default null,
  p_school text default null,
  p_phone text default null,
  p_emergency_contact text default null,
  p_emergency_phone text default null,
  p_business_name text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cur_role text;
  cur_bd date;
  cur_consent text;
  eff_bd date;
  has_valid_docs boolean := false;
  has_submitted_docs boolean := false;
  av text := 'off';
  has_activity boolean := false;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select role, birthdate, consent_status into cur_role, cur_bd, cur_consent from profiles where id = uid;
  if cur_role = 'admin' or lower(coalesce(auth.jwt()->>'email', '')) in ('usegiglet.ph+admin@gmail.com', 'admin@giglet.site') then
    perform ensure_profile();
    return;
  end if;
  if p_role not in ('student', 'employer') then raise exception 'Invalid role'; end if;
  select (
    exists (select 1 from applications where student_id = uid)
    or exists (select 1 from gigs where employer_id = uid)
  ) into has_activity;

  if has_activity and cur_role is not null and cur_role <> p_role then
    raise exception 'Cannot change role after posting or applying';
  end if;

  if p_phone is not null and trim(p_phone) <> '' and trim(p_phone) !~ '^09[0-9]{9}$' then
    raise exception 'Mobile number must be 11 digits starting with 09';
  end if;

  if p_role = 'student' then
    eff_bd := coalesce(cur_bd, p_birthdate);
    if eff_bd is null then raise exception 'Birthdate is required'; end if;
    if date_part('year', age(eff_bd)) < 15 then raise exception 'Giglet is for ages 15 and up'; end if;
    if p_emergency_phone is not null and trim(p_emergency_phone) <> '' and trim(p_emergency_phone) !~ '^09[0-9]{9}$' then
      raise exception 'Emergency contact number must be 11 digits starting with 09';
    end if;
  end if;

  select exists (
    select 1 from consent_requests cr
    where cr.student_id = uid
      and cr.status = 'approved'
      and not coalesce(cr.revoked, false)
      and coalesce(trim(cr.id_path), '') <> ''
      and coalesce(trim(cr.photo_path), '') <> ''
      and coalesce(trim(cr.signature_path), '') <> ''
  ) into has_valid_docs;

  select exists (
    select 1 from consent_requests cr
    where cr.student_id = uid
      and cr.status = 'submitted'
      and not coalesce(cr.revoked, false)
      and coalesce(trim(cr.id_path), '') <> ''
      and coalesce(trim(cr.photo_path), '') <> ''
      and coalesce(trim(cr.signature_path), '') <> ''
  ) into has_submitted_docs;

  select v into av from app_config where k = 'auto_verify' limit 1;
  perform set_config('giglet.trusted_rpc', '1', true);

  update profiles set
    role = p_role,
    municipality = nullif(trim(p_municipality), ''),
    birthdate = case when p_role = 'student' then eff_bd else null end,
    school = case when p_role = 'student' then coalesce(nullif(trim(p_school), ''), school) else school end,
    phone = coalesce(nullif(trim(p_phone), ''), phone),
    emergency_contact = case when p_role = 'student' then coalesce(nullif(trim(p_emergency_contact), ''), emergency_contact) else emergency_contact end,
    emergency_phone = case when p_role = 'student' then coalesce(nullif(trim(p_emergency_phone), ''), emergency_phone) else emergency_phone end,
    business_name = case when p_role = 'employer' then coalesce(nullif(trim(p_business_name), ''), business_name) else business_name end,
    consent_status = case
      when p_role = 'student' and date_part('year', age(eff_bd)) < 18 then
        case
          when cur_consent = 'revoked' then 'revoked'
          when cur_consent = 'verified' and has_valid_docs then 'verified'
          when has_submitted_docs then 'submitted'
          else 'pending'
        end
      when p_role = 'student' then 'verified'
      else 'none'
    end,
    verified = case
      when p_role = 'employer' and coalesce(av, 'off') = 'on' then true
      else verified
    end
  where id = uid;
end $$;
grant execute on function complete_oauth_profile(text, text, date, text, text, text, text, text) to authenticated;

create or replace function log_minor_safety_alert(
  p_student_id uuid,
  p_kind text,
  p_severity text,
  p_detail text,
  p_gig_id bigint default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  adm record;
  sname text;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if p_severity not in ('caution', 'block', 'critical') then
    raise exception 'Invalid severity';
  end if;
  select full_name into sname from profiles where id = p_student_id;
  insert into safety_alerts (student_id, actor_id, gig_id, kind, severity, detail)
  values (
    coalesce(p_student_id, uid),
    uid,
    p_gig_id,
    left(coalesce(nullif(trim(p_kind), ''), 'minor_safety'), 60),
    p_severity,
    left(coalesce(nullif(trim(p_detail), ''), 'Flagged by AI Minor Safety Monitor'), 400)
  );
  if p_severity in ('block', 'critical') then
    for adm in select id from profiles where role = 'admin' loop
      insert into notifications (user_id, body)
      values (adm.id, '🛡️ Minor Safety Block (' || coalesce(sname, 'Minor') || '): ' || left(coalesce(p_detail, ''), 120));
    end loop;
  end if;
end $$;
grant execute on function log_minor_safety_alert(uuid, text, text, text, bigint) to authenticated;

create or replace function admin_resolve_safety_alert(p_id bigint, p_status text default 'Resolved') returns void
language plpgsql security definer set search_path = public as $$
declare next_status text := case when p_status in ('Resolved', 'Dismissed') then p_status else 'Resolved' end;
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  update safety_alerts set status = next_status where id = p_id;
end $$;
grant execute on function admin_resolve_safety_alert(bigint, text) to authenticated;

create or replace function get_email_branding() returns text
language sql security definer set search_path = public as $$
  select v from app_config where k = 'email_branding' limit 1;
$$;
grant execute on function get_email_branding() to anon, authenticated;

create or replace function notify_students_for_gig(p_gig_id bigint, p_note text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g gigs;
  emp profiles;
  ename text;
  clean_note text := left(coalesce(nullif(trim(p_note), ''), ''), 140);
  stu record;
  notified_cnt integer := 0;
  loc_label text;
  msg_body text;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into g from gigs where id = p_gig_id;
  if g.id is null then raise exception 'Gig not found'; end if;
  if g.employer_id <> uid and not is_admin() then raise exception 'Not authorized for this gig'; end if;
  if g.status <> 'open' then raise exception 'Gig must be open to notify students'; end if;
  if coalesce(g.review_status, 'approved') <> 'approved' then raise exception 'Gig is awaiting review before alerting students'; end if;

  select * into emp from profiles where id = g.employer_id;
  if not is_admin() and (coalesce(emp.suspended, false) or not coalesce(emp.verified, false)) then
    raise exception 'Verify your employer account before sending student gig alerts';
  end if;

  if exists (
    select 1 from notifications n
    where n.link = 'gig:' || g.id::text
      and n.kind = 'gig'
      and n.created_at > now() - interval '10 minutes'
  ) then
    raise exception 'Students were just notified for this gig. Please wait a few minutes before alerting again.';
  end if;

  ename := coalesce(nullif(trim(emp.business_name), ''), nullif(trim(emp.full_name), ''), 'Verified Employer');
  loc_label := case when g.mode = 'online' then 'Online (Remote)' else coalesce(nullif(trim(g.municipality), ''), 'South Cotabato') end;
  msg_body := '📢 New Gig Posted: "' || g.title || '" by ' || ename || ' in ' || loc_label || ' · ₱' || round(g.rate)::text || '/hr'
    || case when clean_note <> '' then ' — "' || clean_note || '"' else '' end;

  for stu in
    select p.id, p.birthdate, p.consent_status
    from profiles p
    where p.role = 'student'
      and p.id <> g.employer_id
      and not coalesce(p.suspended, false)
      and p.birthdate is not null
      and date_part('year', age(p.birthdate)) >= 15
      and (
        coalesce(p.gig_alerts, false) = true
        or lower(coalesce(p.municipality, '')) = lower(coalesce(g.municipality, ''))
        or g.mode = 'online'
      )
    order by coalesce(p.gig_alerts, false) desc, p.created_at desc
    limit 200
  loop
    if date_part('year', age(stu.birthdate)) < 18 then
      if coalesce(g.age_policy, 'daytime_15_plus') = 'adults_18_plus' then continue; end if;
      if coalesce(stu.consent_status, 'none') <> 'verified' then continue; end if;
      if coalesce(g.age_policy, 'daytime_15_plus') <> 'split_8pm_adults'
         and g.mode <> 'online'
         and (coalesce(g.start_time, '09:00') < '06:00' or coalesce(g.end_time, '17:00') > '20:00') then
        continue;
      end if;
    end if;
    insert into notifications (user_id, body, kind, link)
    values (stu.id, msg_body, 'gig', 'gig:' || g.id::text);
    notified_cnt := notified_cnt + 1;
  end loop;

  return notified_cnt;
end $$;
grant execute on function notify_students_for_gig(bigint, text) to authenticated;

create or replace function notify_employers_availability(p_town text default null, p_note text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  stu profiles;
  target_town text;
  clean_note text := left(coalesce(nullif(trim(p_note), ''), ''), 140);
  emp record;
  notified_cnt integer := 0;
  msg_body text;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into stu from profiles where id = uid;
  if stu.id is null or stu.role <> 'student' then raise exception 'Only student Giglers can broadcast availability'; end if;
  if coalesce(stu.suspended, false) then raise exception 'Account is suspended'; end if;
  if stu.birthdate is null or date_part('year', age(stu.birthdate)) < 15 then
    raise exception 'Verify your 15+ birthdate before notifying employers';
  end if;
  if date_part('year', age(stu.birthdate)) < 18 and coalesce(stu.consent_status, 'none') <> 'verified' then
    raise exception 'Approved 3-document guardian consent is required for minors before notifying employers';
  end if;

  if exists (
    select 1 from notifications n
    where n.link like ('student:' || uid::text || '|%')
      and n.created_at > now() - interval '6 hours'
  ) then
    raise exception 'Availability ping already sent recently. You can notify local employers again after 6 hours.';
  end if;

  target_town := coalesce(nullif(trim(p_town), ''), nullif(trim(stu.municipality), ''), 'Koronadal City');
  msg_body := '📣 Available Gigler Nearby: ' || coalesce(nullif(trim(stu.full_name), ''), 'A verified Gigler')
    || ' in ' || target_town || ' is available for gigs!'
    || case when clean_note <> '' then ' Note: "' || clean_note || '"' else '' end;

  for emp in
    select p.id
    from profiles p
    where p.role = 'employer'
      and p.id <> uid
      and coalesce(p.verified, false) = true
      and not coalesce(p.suspended, false)
      and (
        lower(coalesce(p.municipality, '')) = lower(target_town)
        or exists (
          select 1 from gigs g
          where g.employer_id = p.id
            and g.status = 'open'
            and lower(coalesce(g.municipality, '')) = lower(target_town)
        )
      )
    order by p.created_at desc
    limit 100
  loop
    insert into notifications (user_id, body, kind, link)
    values (emp.id, msg_body, 'alert', 'student:' || uid::text || '|' || to_char(now(), 'YYYYMMDDHH24MI'));
    notified_cnt := notified_cnt + 1;
  end loop;

  insert into notifications (user_id, body, kind, link)
  values (
    uid,
    '✔ Employers Informed (' || notified_cnt || '): Verified employers in ' || target_town || ' received your availability notice.',
    'alert',
    'alerts'
  );

  return notified_cnt;
end $$;
grant execute on function notify_employers_availability(text, text) to authenticated;

-- Enable Supabase Realtime publications safely for live Instant Alerts & Updates
do $$ begin
  alter publication supabase_realtime add table notifications;
exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table gigs;
exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table applications;
exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table messages;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- Guardian Portal Oversight, Ticket Lookup, Gig Cancellation & Worker Replacement RPCs
drop function if exists guardian_portal_overview(text);
create or replace function guardian_portal_overview(p_token text) returns json
language plpgsql security definer set search_path = public as $$
declare
  cr consent_requests;
  sp profiles;
  shifts json;
begin
  select * into cr from consent_requests where token = trim(coalesce(p_token, '')) limit 1;
  if cr.id is null then raise exception 'Consent token not found'; end if;
  select * into sp from profiles where id = cr.student_id limit 1;
  select coalesce(json_agg(row_to_json(t)), '[]'::json) into shifts
  from (
    select
      a.id as app_id,
      a.status,
      a.checked_in,
      a.checked_out,
      a.no_show,
      g.title,
      g.municipality,
      g.mode,
      g.work_date,
      g.hours_text,
      coalesce(nullif(trim(e.business_name), ''), e.full_name, 'Employer') as employer_name
    from applications a
    join gigs g on g.id = a.gig_id
    left join profiles e on e.id = g.employer_id
    where a.student_id = cr.student_id
    order by g.work_date desc
    limit 12
  ) t;
  return json_build_object(
    'token', cr.token,
    'consent_status', sp.consent_status,
    'request_status', cr.status,
    'revoked', coalesce(cr.revoked, false),
    'guardian_name', cr.guardian_name,
    'masked_phone', case
      when length(regexp_replace(coalesce(cr.guardian_phone, ''), '\D', '', 'g')) >= 7
      then left(regexp_replace(cr.guardian_phone, '\D', '', 'g'), 4) || '••••' || right(regexp_replace(cr.guardian_phone, '\D', '', 'g'), 3)
      else ''
    end,
    'student_name', coalesce(sp.full_name, 'Minor Gigler'),
    'student_town', sp.municipality,
    'student_school', sp.school,
    'submitted_at', cr.submitted_at,
    'shifts', shifts
  );
end $$;
grant execute on function guardian_portal_overview(text) to anon, authenticated;

drop function if exists guardian_revoke_consent(text, text);
create or replace function guardian_revoke_consent(p_token text, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  cr consent_requests;
  adm record;
  clean_reason text := left(coalesce(nullif(trim(p_reason), ''), 'Guardian withdrew consent via Parents Portal'), 200);
begin
  select * into cr from consent_requests where token = trim(coalesce(p_token, '')) limit 1;
  if cr.id is null then raise exception 'Consent token not found'; end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update consent_requests set revoked = true, status = 'expired' where student_id = cr.student_id;
  update profiles set consent_status = 'revoked' where id = cr.student_id;
  update applications
  set status = 'Cancelled', withdrawal_reason = clean_reason
  where student_id = cr.student_id and status in ('Pending', 'Accepted');
  insert into notifications (user_id, body, kind, link)
  values (cr.student_id, '🛡️ Guardian Consent Revoked: Your parent/guardian paused applications & upcoming shifts.', 'verify', 'verify');
  for adm in select id from profiles where role = 'admin' loop
    insert into notifications (user_id, body)
    values (adm.id, 'Guardian revoked minor consent (' || left(coalesce(cr.guardian_name, 'Guardian'), 60) || '): ' || clean_reason);
  end loop;
end $$;
grant execute on function guardian_revoke_consent(text, text) to anon, authenticated;

drop function if exists lookup_support_ticket(text, text);
create or replace function lookup_support_ticket(p_ref text, p_email text) returns json
language plpgsql security definer set search_path = public as $$
declare
  clean_ref text := upper(trim(coalesce(p_ref, '')));
  clean_email text := lower(trim(coalesce(p_email, '')));
  escaped_ref text;
  row_fb record;
begin
  if length(clean_ref) < 4 or clean_email = '' then
    raise exception 'Valid ticket reference (min 4 chars) and email are required';
  end if;
  escaped_ref := replace(replace(replace(clean_ref, '\', '\\'), '%', '\%'), '_', '\_');
  select id, ticket_ref, topic, status, created_at
  into row_fb
  from feedback
  where (upper(coalesce(ticket_ref, '')) = clean_ref or message ilike ('%[[]REF:' || escaped_ref || '%') escape '\')
    and lower(trim(email)) = clean_email
  order by created_at desc
  limit 1;
  if row_fb.id is null then
    return json_build_object('found', false);
  end if;
  return json_build_object(
    'found', true,
    'ticket_ref', coalesce(row_fb.ticket_ref, clean_ref),
    'topic', row_fb.topic,
    'status', coalesce(row_fb.status, 'New'),
    'created_at', row_fb.created_at
  );
end $$;
grant execute on function lookup_support_ticket(text, text) to anon, authenticated;

drop function if exists remove_gig(bigint);
create or replace function remove_gig(p_gig_id bigint) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g gigs;
  app_rec record;
  refunded_cnt int := 0;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into g from gigs where id = p_gig_id for update;
  if g.id is null then raise exception 'Gig not found'; end if;
  if g.employer_id <> uid and not is_admin() then raise exception 'Not authorized to remove this gig'; end if;

  -- Only block non-admins while an Accepted worker is actively mid-shift checked in
  if not is_admin() and exists (
    select 1 from applications a
    where a.gig_id = p_gig_id
      and a.status = 'Accepted'
      and a.checked_in is not null
      and not coalesce(a.no_show, false)
  ) then
    raise exception 'Cannot delete while a worker is currently checked in on shift. Complete the shift or resolve attendance first.';
  end if;

  for app_rec in
    select id, student_id, status, coalesce(escrow_status, 'none') as escrow_status, coalesce(escrow_amount, 0) as escrow_amount, coalesce(escrow_fee_php, 0) as escrow_fee_php, escrow_channel, escrow_ref
    from applications
    where gig_id = p_gig_id
  loop
    if app_rec.escrow_status = 'held' then
      insert into escrow_transactions (application_id, gig_id, employer_id, student_id, kind, channel, reference, wages_php, fee_php, total_php, status, note)
      values (
        app_rec.id,
        null,
        g.employer_id,
        app_rec.student_id,
        'escrow_refund',
        coalesce(app_rec.escrow_channel, 'Escrow'),
        app_rec.escrow_ref,
        app_rec.escrow_amount,
        app_rec.escrow_fee_php,
        coalesce(app_rec.escrow_amount, 0) + coalesce(app_rec.escrow_fee_php, 0),
        'refund_pending',
        'Listing "' || g.title || '" deleted by creator; held escrow marked for refund.'
      );
      refunded_cnt := refunded_cnt + 1;
    end if;
    if app_rec.status in ('Pending', 'Waitlisted', 'Accepted') then
      insert into notifications (user_id, body, kind, link)
      values (
        app_rec.student_id,
        '🗑️ Gig Removed: "' || g.title || '" was removed by the employer.' || case when app_rec.escrow_status = 'held' then ' Any held digital escrow has been flagged for refund.' else '' end,
        'app',
        'gigs'
      );
    end if;
  end loop;

  perform set_config('giglet.trusted_rpc', '1', true);
  delete from gig_private where gig_id = p_gig_id;
  delete from messages where gig_id = p_gig_id;
  update escrow_transactions set gig_id = null, application_id = null where gig_id = p_gig_id;
  delete from applications where gig_id = p_gig_id;
  update reports set gig_id = null where gig_id = p_gig_id;
  update safety_alerts set gig_id = null where gig_id = p_gig_id;
  delete from gigs where id = p_gig_id;

  return json_build_object('ok', true, 'deleted_id', p_gig_id, 'escrow_refund_flagged', refunded_cnt);
end $$;
grant execute on function remove_gig(bigint) to authenticated;

drop function if exists cancel_gig_with_notice(bigint, text);
create or replace function cancel_gig_with_notice(p_gig_id bigint, p_reason text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g gigs;
  app_rec record;
  clean_reason text := left(coalesce(nullif(trim(p_reason), ''), 'Employer cancelled shift'), 180);
  affected int := 0;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into g from gigs where id = p_gig_id for update;
  if g.id is null then raise exception 'Gig not found'; end if;
  if g.employer_id <> uid and not is_admin() then raise exception 'Not authorized'; end if;
  if not is_admin() and exists (
    select 1 from applications a
    where a.gig_id = p_gig_id and a.status = 'Accepted' and a.checked_in is not null
  ) then
    raise exception 'Cannot cancel a gig after a worker has checked in';
  end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update gigs set status = 'closed' where id = p_gig_id;
  for app_rec in
    select id, student_id from applications
    where gig_id = p_gig_id and status in ('Pending', 'Waitlisted', 'Accepted')
  loop
    update applications
    set status = 'Cancelled', rejection_reason = clean_reason, fee_waived = true
    where id = app_rec.id;
    insert into notifications (user_id, body, kind, link)
    values (app_rec.student_id, '❌ Gig Cancelled: "' || g.title || '" — ' || clean_reason || ' (₱0 penalty).', 'app', 'app:' || app_rec.id::text);
    affected := affected + 1;
  end loop;
  return affected;
end $$;
grant execute on function cancel_gig_with_notice(bigint, text) to authenticated;

drop function if exists replace_unavailable_worker(bigint, text, bigint);
create or replace function replace_unavailable_worker(p_old_app_id bigint, p_reason text, p_new_app_id bigint default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  old_app applications;
  new_app applications;
  sp profiles;
  g gigs;
  stu_age int;
  gs int;
  ge int;
  as_min int;
  ae_min int;
  cur int;
  nxt int;
  cnt int;
  req int;
  twl int;
  uniq_cnt int;
  manila_date date := (now() at time zone 'Asia/Manila')::date;
  clean_reason text := left(coalesce(nullif(trim(p_reason), ''), 'Worker unavailable / replaced'), 180);
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into old_app from applications where id = p_old_app_id for update;
  if old_app.id is null then raise exception 'Application not found'; end if;
  select * into g from gigs where id = old_app.gig_id for update;
  if g.id is null or (g.employer_id <> uid and not is_admin()) then raise exception 'Not authorized'; end if;
  if old_app.status = 'Completed' then raise exception 'Cannot replace an already completed shift'; end if;
  if old_app.checked_in is not null and not is_admin() then raise exception 'Cannot replace a worker who has already checked in'; end if;

  if p_new_app_id is not null then
    select * into new_app from applications where id = p_new_app_id and gig_id = old_app.gig_id for update;
    if new_app.id is null or new_app.status not in ('Pending', 'Waitlisted') then
      raise exception 'Replacement application is not eligible';
    end if;
    select * into sp from profiles where id = new_app.student_id for update;
    if coalesce(g.partial_coverage_accepted, false) then
      raise exception 'Partial coverage already accepted; hiring is closed';
    end if;
    if g.work_date < manila_date or (g.application_deadline is not null and g.application_deadline < manila_date) then
      raise exception 'Cannot assign replacement for an expired gig';
    end if;
    if sp.birthdate is not null then
      stu_age := date_part('year', age(sp.birthdate))::int;
      if stu_age < 18 and (
        sp.consent_status <> 'verified' or not exists (
          select 1 from consent_requests cr
          where cr.student_id = sp.id and cr.status = 'approved' and not coalesce(cr.revoked, false)
            and coalesce(trim(cr.id_path), '') <> '' and coalesce(trim(cr.photo_path), '') <> '' and coalesce(trim(cr.signature_path), '') <> ''
        )
      ) then
        raise exception 'Verified non-revoked 3-doc guardian consent required for minor replacement';
      end if;
    end if;
    req := greatest(1, coalesce(g.simultaneous_staff, g.slots, 1));
    twl := greatest(req, coalesce(g.total_worker_limit, g.slots, req));
    select count(distinct a_lim.student_id)::int into uniq_cnt
    from applications a_lim
    where a_lim.gig_id = g.id
      and a_lim.id <> old_app.id
      and a_lim.id <> new_app.id
      and a_lim.student_id <> new_app.student_id
      and a_lim.status in ('Accepted', 'Completed')
      and not coalesce(a_lim.no_show, false);
    if uniq_cnt >= twl then
      raise exception 'Total Worker Limit reached (%/%).', uniq_cnt, twl;
    end if;

    select gb.start_min, gb.end_min into gs, ge from gig_bounds_minutes(g) gb;
    select aw.start_min, aw.end_min into as_min, ae_min
    from app_window_minutes(g, new_app.availability, new_app.avail_start, new_app.avail_end, coalesce(new_app.assigned_start, new_app.avail_start), coalesce(new_app.assigned_end, new_app.avail_end)) aw;
    if coalesce(g.age_policy, 'daytime_15_plus') = 'adults_18_plus' and (sp.birthdate is null or date_part('year', age(sp.birthdate))::int < 18) then
      raise exception 'This night/adult-only shift requires an 18+ Adult Gigler.';
    end if;
    if sp.birthdate is not null and date_part('year', age(sp.birthdate))::int < 18 and (as_min < 360 or ae_min > 1200) then
      raise exception 'Minors (15-17) can only cover daytime hours (6:00 AM - 8:00 PM).';
    end if;
    if coalesce(g.scheduling_mode, 'full') = 'full' and (as_min <> gs or ae_min <> ge) then
      raise exception 'Full-Shift gigs require full schedule coverage';
    end if;
    if as_min < gs or ae_min > ge or (ae_min - as_min) < 30 then
      raise exception 'Replacement shift window must stay within gig schedule';
    end if;
    if exists (
      select 1
      from applications a2
      join gigs g2 on g2.id = a2.gig_id
      cross join lateral app_window_minutes(g2, a2.availability, a2.avail_start, a2.avail_end, a2.assigned_start, a2.assigned_end) w2
      where a2.student_id = new_app.student_id
        and a2.id <> new_app.id
        and a2.status = 'Accepted'
        and g2.work_date = g.work_date
        and (
          (w2.start_min < ae_min and as_min < w2.end_min)
          or (
            g2.id <> g.id
            and coalesce(g.mode, 'physical') <> 'online'
            and coalesce(g2.mode, 'physical') <> 'online'
            and w2.start_min < (ae_min + 30)
            and (as_min - 30) < w2.end_min
          )
        )
    ) then
      raise exception 'Replacement student already has a confirmed overlapping shift or <30m travel conflict on %', g.work_date;
    end if;
    cur := as_min;
    while cur < ae_min loop
      nxt := least(ae_min, cur + 30);
      select count(*)::int into cnt
      from applications a3,
           lateral app_window_minutes(g, a3.availability, a3.avail_start, a3.avail_end, a3.assigned_start, a3.assigned_end) w3
      where a3.gig_id = g.id
        and a3.id <> old_app.id
        and a3.id <> new_app.id
        and a3.status in ('Accepted', 'Completed')
        and not coalesce(a3.no_show, false)
        and w3.start_min < nxt
        and w3.end_min > cur;
      if cnt >= req then
        raise exception 'Interval % - % is already fully staffed (%/%)', minutes_to_hhmm(cur), minutes_to_hhmm(nxt), cnt, req;
      end if;
      cur := nxt;
    end loop;
  end if;

  perform set_config('giglet.trusted_rpc', '1', true);
  update applications
  set status = 'Cancelled', rejection_reason = clean_reason, fee_waived = true, replaced_by_id = p_new_app_id
  where id = p_old_app_id;

  insert into notifications (user_id, body, kind, link)
  values (old_app.student_id, '🔁 Slot Reassigned for "' || g.title || '": ' || clean_reason, 'app', 'app:' || old_app.id::text);

  if p_new_app_id is not null and new_app.id is not null then
    update applications
    set status = 'Accepted',
        assigned_start = minutes_to_hhmm(as_min),
        assigned_end = minutes_to_hhmm(ae_min)
    where id = new_app.id;
    insert into notifications (user_id, body, kind, link)
    values (new_app.student_id, '🎉 Replacement Spot Confirmed! You were selected for "' || g.title || '". Check Dispatch.', 'app', 'app:' || new_app.id::text);
  end if;
  if not gig_is_fully_staffed(g.id) then
    update gigs set status = 'open' where id = g.id and status = 'filled';
  end if;
end $$;
grant execute on function replace_unavailable_worker(bigint, text, bigint) to authenticated;

drop function if exists accept_application_with_coverage(bigint, text, text);
create or replace function accept_application_with_coverage(p_app_id bigint, p_start text default null, p_end text default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  a applications;
  g gigs;
  sp profiles;
  stu_age int;
  gs int;
  ge int;
  as_min int;
  ae_min int;
  cur int;
  nxt int;
  cnt int;
  req int;
  twl int;
  uniq_cnt int;
  manila_date date := (now() at time zone 'Asia/Manila')::date;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into a from applications where id = p_app_id for update;
  if a.id is null then raise exception 'Application not found'; end if;
  select * into g from gigs where id = a.gig_id for update;
  if g.id is null or (g.employer_id <> uid and not is_admin()) then raise exception 'Not authorized'; end if;
  select * into sp from profiles where id = a.student_id for update;
  if coalesce(g.status, 'open') <> 'open' then
    raise exception 'This gig is no longer open for hiring';
  end if;
  if g.work_date < manila_date or (g.application_deadline is not null and g.application_deadline < manila_date) then
    raise exception 'Cannot accept applications for an expired gig';
  end if;
  if coalesce(g.partial_coverage_accepted, false) then
    raise exception 'Partial coverage already accepted for this gig; hiring is closed';
  end if;
  if sp.role <> 'student' or coalesce(sp.suspended, false) then
    raise exception 'Student account is not eligible';
  end if;
  if sp.birthdate is not null then
    stu_age := date_part('year', age(sp.birthdate))::int;
    if stu_age < 15 then raise exception 'Giglet is for ages 15 and up'; end if;
    if stu_age < 18 and (
      sp.consent_status <> 'verified' or not exists (
        select 1 from consent_requests cr
        where cr.student_id = sp.id and cr.status = 'approved' and not coalesce(cr.revoked, false)
          and coalesce(trim(cr.id_path), '') <> '' and coalesce(trim(cr.photo_path), '') <> '' and coalesce(trim(cr.signature_path), '') <> ''
      )
    ) then
      raise exception 'Verified non-revoked 3-document guardian consent is required before accepting a minor';
    end if;
  end if;
  if length(regexp_replace(coalesce(sp.phone, ''), '\D', '', 'g')) >= 10 and exists (
    select 1
    from applications a_dup
    join profiles p_dup on p_dup.id = a_dup.student_id
    where a_dup.gig_id = g.id
      and a_dup.student_id <> sp.id
      and a_dup.status in ('Accepted', 'Completed')
      and not coalesce(a_dup.no_show, false)
      and right(regexp_replace(coalesce(p_dup.phone, ''), '\D', '', 'g'), 10) = right(regexp_replace(sp.phone, '\D', '', 'g'), 10)
  ) then
    raise exception 'Another accepted worker on this gig already shares this verified mobile number';
  end if;

  req := greatest(1, coalesce(g.simultaneous_staff, g.slots, 1));
  twl := greatest(req, coalesce(g.total_worker_limit, g.slots, req));
  select count(distinct a_lim.student_id)::int into uniq_cnt
  from applications a_lim
  where a_lim.gig_id = g.id
    and a_lim.id <> a.id
    and a_lim.student_id <> a.student_id
    and a_lim.status in ('Accepted', 'Completed')
    and not coalesce(a_lim.no_show, false);
  if uniq_cnt >= twl then
    raise exception 'Total Worker Limit reached (%/%). Explicit employer approval is required before increasing the limit.', uniq_cnt, twl;
  end if;

  select gb.start_min, gb.end_min into gs, ge from gig_bounds_minutes(g) gb;
  select aw.start_min, aw.end_min into as_min, ae_min
  from app_window_minutes(g, a.availability, a.avail_start, a.avail_end, coalesce(nullif(trim(p_start), ''), a.assigned_start, a.avail_start), coalesce(nullif(trim(p_end), ''), a.assigned_end, a.avail_end)) aw;

  if coalesce(g.age_policy, 'daytime_15_plus') = 'adults_18_plus' and (sp.birthdate is null or date_part('year', age(sp.birthdate))::int < 18) then
    raise exception 'This night/adult-only shift is restricted to 18+ Adult Giglers only.';
  end if;
  if sp.birthdate is not null and date_part('year', age(sp.birthdate))::int < 18 and (as_min < 360 or ae_min > 1200) then
    raise exception 'Minors (15-17) can only be accepted for daytime hours (6:00 AM - 8:00 PM).';
  end if;
  if coalesce(g.scheduling_mode, 'full') = 'full' and (as_min <> gs or ae_min <> ge) then
    raise exception 'Full-Shift gigs require full schedule coverage';
  end if;
  if as_min < gs or ae_min > ge or (ae_min - as_min) < 30 then
    raise exception 'Assigned shift window must stay within gig schedule';
  end if;

  if exists (
    select 1
    from applications a2
    join gigs g2 on g2.id = a2.gig_id
    cross join lateral app_window_minutes(g2, a2.availability, a2.avail_start, a2.avail_end, a2.assigned_start, a2.assigned_end) w2
    where a2.student_id = a.student_id
      and a2.id <> a.id
      and a2.status = 'Accepted'
      and g2.work_date = g.work_date
      and (
        (w2.start_min < ae_min and as_min < w2.end_min)
        or (
          g2.id <> g.id
          and coalesce(g.mode, 'physical') <> 'online'
          and coalesce(g2.mode, 'physical') <> 'online'
          and w2.start_min < (ae_min + 30)
          and (as_min - 30) < w2.end_min
        )
      )
  ) then
    raise exception 'Student already has a confirmed overlapping shift or <30m travel conflict on %', g.work_date;
  end if;

  cur := as_min;
  while cur < ae_min loop
    nxt := least(ae_min, cur + 30);
    select count(*)::int into cnt
    from applications a3,
         lateral app_window_minutes(g, a3.availability, a3.avail_start, a3.avail_end, a3.assigned_start, a3.assigned_end) w3
    where a3.gig_id = g.id
      and a3.id <> a.id
      and a3.status in ('Accepted', 'Completed')
      and not coalesce(a3.no_show, false)
      and w3.start_min < nxt
      and w3.end_min > cur;
    if cnt >= req then
      raise exception 'Interval % - % is already fully staffed (%/%)', minutes_to_hhmm(cur), minutes_to_hhmm(nxt), cnt, req;
    end if;
    cur := nxt;
  end loop;

  perform set_config('giglet.trusted_rpc', '1', true);
  update applications
  set status = 'Accepted',
      assigned_start = minutes_to_hhmm(as_min),
      assigned_end = minutes_to_hhmm(ae_min)
  where id = a.id;

  return json_build_object(
    'ok', true,
    'application_id', a.id,
    'assigned_start', minutes_to_hhmm(as_min),
    'assigned_end', minutes_to_hhmm(ae_min),
    'unique_accepted_count', gig_unique_accepted_count(g.id),
    'total_worker_limit', twl,
    'simultaneous_staff', req,
    'fully_staffed', gig_is_fully_staffed(g.id)
  );
end $$;
grant execute on function accept_application_with_coverage(bigint, text, text) to authenticated;

drop function if exists mark_gig_fully_staffed(bigint);
create or replace function mark_gig_fully_staffed(p_gig_id bigint) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g gigs;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into g from gigs where id = p_gig_id;
  if g.id is null then raise exception 'Gig not found'; end if;
  if g.employer_id <> uid and not is_admin() then raise exception 'Not authorized'; end if;
  if not gig_is_fully_staffed(p_gig_id) then
    raise exception 'Cannot mark gig fully staffed while required intervals remain uncovered';
  end if;
  perform set_config('giglet.trusted_rpc', '1', true);
  update gigs set status = 'filled', partial_coverage_accepted = false where id = p_gig_id;
  return json_build_object('ok', true, 'gig_id', p_gig_id, 'status', 'filled');
end $$;
grant execute on function mark_gig_fully_staffed(bigint) to authenticated;

drop function if exists approve_worker_limit_increase(bigint, int, boolean);
create or replace function approve_worker_limit_increase(p_gig_id bigint, p_new_limit int, p_confirmed boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g gigs;
  req int;
  uniq_cnt int;
  old_limit int;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if not coalesce(p_confirmed, false) then
    raise exception 'Explicit employer approval is required before increasing Total Worker Limit';
  end if;
  select * into g from gigs where id = p_gig_id;
  if g.id is null then raise exception 'Gig not found'; end if;
  if g.employer_id <> uid and not is_admin() then raise exception 'Not authorized'; end if;

  req := greatest(1, coalesce(g.simultaneous_staff, g.slots, 1));
  old_limit := greatest(req, coalesce(g.total_worker_limit, g.slots, req));
  uniq_cnt := gig_unique_accepted_count(g.id);

  if p_new_limit is null or p_new_limit < 1 or p_new_limit > 50 then
    raise exception 'Total Worker Limit must be between 1 and 50';
  end if;
  if p_new_limit < uniq_cnt then
    raise exception 'Total Worker Limit cannot be below % already-accepted worker(s)', uniq_cnt;
  end if;
  if p_new_limit < req then
    raise exception 'Total Worker Limit cannot be lower than simultaneous staffing (%)', req;
  end if;

  perform set_config('giglet.trusted_rpc', '1', true);
  update gigs
  set total_worker_limit = p_new_limit,
      partial_coverage_accepted = false,
      status = case when status = 'closed' and not gig_is_fully_staffed(g.id) then 'open' else status end
  where id = p_gig_id;

  return json_build_object(
    'ok', true,
    'gig_id', p_gig_id,
    'previous_limit', old_limit,
    'total_worker_limit', p_new_limit,
    'simultaneous_staff', req,
    'estimated_max_fee_php', p_new_limit * 20
  );
end $$;
grant execute on function approve_worker_limit_increase(bigint, int, boolean) to authenticated;

drop function if exists accept_partial_shift_coverage(bigint, text);
create or replace function accept_partial_shift_coverage(p_gig_id bigint, p_note text default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g gigs;
  uniq_cnt int;
  clean_note text := left(coalesce(nullif(trim(p_note), ''), 'Employer accepted partial shift coverage'), 200);
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into g from gigs where id = p_gig_id;
  if g.id is null then raise exception 'Gig not found'; end if;
  if g.employer_id <> uid and not is_admin() then raise exception 'Not authorized'; end if;

  uniq_cnt := gig_unique_accepted_count(g.id);
  if uniq_cnt < 1 then
    raise exception 'Accept at least 1 worker before finalizing partial coverage';
  end if;
  if gig_is_fully_staffed(g.id) then
    raise exception 'Gig is already fully staffed; mark fully staffed instead';
  end if;

  perform set_config('giglet.trusted_rpc', '1', true);
  update gigs
  set partial_coverage_accepted = true,
      status = 'closed'
  where id = p_gig_id;

  return json_build_object(
    'ok', true,
    'gig_id', p_gig_id,
    'status', 'closed',
    'partial_coverage_accepted', true,
    'unique_accepted_count', uniq_cnt,
    'estimated_service_fee_php', uniq_cnt * 20,
    'note', clean_note
  );
end $$;
grant execute on function accept_partial_shift_coverage(bigint, text) to authenticated;

drop function if exists adjust_worker_schedule_by_employer(bigint, text, text, text);
create or replace function adjust_worker_schedule_by_employer(p_app_id bigint, p_new_start text, p_new_end text, p_note text default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  a applications;
  g gigs;
  gs int;
  ge int;
  ns int;
  ne int;
  cur int;
  nxt int;
  cnt int;
  req int;
  clean_note text := left(coalesce(nullif(trim(p_note), ''), 'Employer adjusted assigned shift schedule'), 200);
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into a from applications where id = p_app_id;
  if a.id is null then raise exception 'Application not found'; end if;
  select * into g from gigs where id = a.gig_id;
  if g.id is null or (g.employer_id <> uid and not is_admin()) then raise exception 'Not authorized'; end if;
  if a.status <> 'Accepted' then raise exception 'Only Accepted shifts can be adjusted'; end if;

  select gb.start_min, gb.end_min into gs, ge from gig_bounds_minutes(g) gb;
  ns := parse_hhmm_minutes(p_new_start);
  ne := parse_hhmm_minutes(p_new_end);
  if ns is null or ne is null or ne <= ns or ns < gs or ne > ge or (ne - ns) < 30 then
    raise exception 'Adjusted shift must stay at least 30 minutes within posted schedule (% - %)', minutes_to_hhmm(gs), minutes_to_hhmm(ge);
  end if;
  if coalesce(g.scheduling_mode, 'full') = 'full' and (ns <> gs or ne <> ge) then
    raise exception 'Full-Shift gigs cannot be adjusted to partial hours';
  end if;

  if exists (
    select 1
    from applications a2
    join gigs g2 on g2.id = a2.gig_id
    cross join lateral app_window_minutes(g2, a2.availability, a2.avail_start, a2.avail_end, a2.assigned_start, a2.assigned_end) w2
    where a2.student_id = a.student_id
      and a2.id <> a.id
      and a2.status = 'Accepted'
      and g2.work_date = g.work_date
      and (
        (w2.start_min < ne and ns < w2.end_min)
        or (
          g2.id <> g.id
          and coalesce(g.mode, 'physical') <> 'online'
          and coalesce(g2.mode, 'physical') <> 'online'
          and w2.start_min < (ne + 30)
          and (ns - 30) < w2.end_min
        )
      )
  ) then
    raise exception 'Adjusted window overlaps another confirmed shift or <30m travel conflict on %', g.work_date;
  end if;

  req := greatest(1, coalesce(g.simultaneous_staff, g.slots, 1));
  cur := ns;
  while cur < ne loop
    nxt := least(ne, cur + 30);
    select count(*)::int into cnt
    from applications a3,
         lateral app_window_minutes(g, a3.availability, a3.avail_start, a3.avail_end, a3.assigned_start, a3.assigned_end) w3
    where a3.gig_id = g.id
      and a3.id <> a.id
      and a3.status in ('Accepted', 'Completed')
      and not coalesce(a3.no_show, false)
      and w3.start_min < nxt
      and w3.end_min > cur;
    if cnt >= req then
      raise exception 'Interval % - % is already fully staffed (%/%)', minutes_to_hhmm(cur), minutes_to_hhmm(nxt), cnt, req;
    end if;
    cur := nxt;
  end loop;

  perform set_config('giglet.trusted_rpc', '1', true);
  update applications
  set assigned_start = minutes_to_hhmm(ns),
      assigned_end = minutes_to_hhmm(ne),
      availability = minutes_to_hhmm(ns) || ' - ' || minutes_to_hhmm(ne),
      schedule_change_status = 'approved',
      schedule_change_request = jsonb_build_object(
        'new_start', minutes_to_hhmm(ns),
        'new_end', minutes_to_hhmm(ne),
        'employer_note', clean_note,
        'adjusted_by_employer', true,
        'responded_at', now()
      )
  where id = a.id;

  insert into notifications (user_id, body, kind, link)
  values (
    a.student_id,
    '🕒 Schedule Adjusted for "' || g.title || '": ' || minutes_to_hhmm(ns) || ' – ' || minutes_to_hhmm(ne) || ' (' || clean_note || ').',
    'app',
    'app:' || a.id::text
  );

  return json_build_object(
    'ok', true,
    'application_id', a.id,
    'assigned_start', minutes_to_hhmm(ns),
    'assigned_end', minutes_to_hhmm(ne),
    'fully_staffed', gig_is_fully_staffed(g.id)
  );
end $$;
grant execute on function adjust_worker_schedule_by_employer(bigint, text, text, text) to authenticated;

drop function if exists request_schedule_modification(bigint, text, text, text);
create or replace function request_schedule_modification(p_app_id bigint, p_new_start text, p_new_end text, p_reason text default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  a applications;
  g gigs;
  gs int;
  ge int;
  ns int;
  ne int;
  req_payload jsonb;
  clean_reason text := left(coalesce(nullif(trim(p_reason), ''), 'Schedule adjustment requested'), 200);
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into a from applications where id = p_app_id;
  if a.id is null then raise exception 'Application not found'; end if;
  if a.student_id <> uid and not is_admin() then raise exception 'Not authorized'; end if;
  if a.status <> 'Accepted' then raise exception 'Schedule modification is only available for Accepted shifts'; end if;

  select * into g from gigs where id = a.gig_id;
  if coalesce(g.scheduling_mode, 'full') = 'full' then
    raise exception 'Full-Shift gigs cannot be modified to partial hours';
  end if;
  select gb.start_min, gb.end_min into gs, ge from gig_bounds_minutes(g) gb;
  ns := parse_hhmm_minutes(p_new_start);
  ne := parse_hhmm_minutes(p_new_end);
  if ns is null or ne is null or ne <= ns or ns < gs or ne > ge or (ne - ns) < 30 then
    raise exception 'Requested time must stay at least 30 minutes within posted shift (% - %)', minutes_to_hhmm(gs), minutes_to_hhmm(ge);
  end if;

  if exists (
    select 1
    from applications a2
    join gigs g2 on g2.id = a2.gig_id
    cross join lateral app_window_minutes(g2, a2.availability, a2.avail_start, a2.avail_end, a2.assigned_start, a2.assigned_end) w2
    where a2.student_id = a.student_id
      and a2.id <> a.id
      and a2.status = 'Accepted'
      and g2.work_date = g.work_date
      and w2.start_min < ne
      and ns < w2.end_min
  ) then
    raise exception 'Requested modification overlaps another confirmed shift on %', g.work_date;
  end if;

  req_payload := jsonb_build_object(
    'new_start', minutes_to_hhmm(ns),
    'new_end', minutes_to_hhmm(ne),
    'reason', clean_reason,
    'requested_at', now()
  );

  perform set_config('giglet.trusted_rpc', '1', true);
  update applications
  set schedule_change_status = 'pending',
      schedule_change_request = req_payload
  where id = a.id;

  return json_build_object('ok', true, 'application_id', a.id, 'schedule_change_status', 'pending', 'request', req_payload);
end $$;
grant execute on function request_schedule_modification(bigint, text, text, text) to authenticated;

drop function if exists respond_schedule_modification(bigint, boolean, text);
create or replace function respond_schedule_modification(p_app_id bigint, p_approve boolean, p_note text default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  a applications;
  g gigs;
  ns int;
  ne int;
  cur int;
  nxt int;
  cnt int;
  req int;
  clean_note text := left(coalesce(nullif(trim(p_note), ''), ''), 200);
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into a from applications where id = p_app_id;
  if a.id is null then raise exception 'Application not found'; end if;
  select * into g from gigs where id = a.gig_id;
  if g.id is null or (g.employer_id <> uid and not is_admin()) then raise exception 'Not authorized'; end if;
  if coalesce(a.schedule_change_status, 'none') <> 'pending' or a.schedule_change_request is null then
    raise exception 'No pending schedule modification request found';
  end if;

  perform set_config('giglet.trusted_rpc', '1', true);
  if not p_approve then
    update applications
    set schedule_change_status = 'rejected',
        schedule_change_request = coalesce(a.schedule_change_request, '{}'::jsonb) || jsonb_build_object('employer_note', clean_note, 'responded_at', now())
    where id = a.id;
    return json_build_object('ok', true, 'approved', false, 'fully_staffed', gig_is_fully_staffed(g.id));
  end if;

  ns := parse_hhmm_minutes(a.schedule_change_request->>'new_start');
  ne := parse_hhmm_minutes(a.schedule_change_request->>'new_end');
  if ns is null or ne is null or ne <= ns then
    raise exception 'Invalid requested modification window';
  end if;

  if exists (
    select 1
    from applications a2
    join gigs g2 on g2.id = a2.gig_id
    cross join lateral app_window_minutes(g2, a2.availability, a2.avail_start, a2.avail_end, a2.assigned_start, a2.assigned_end) w2
    where a2.student_id = a.student_id
      and a2.id <> a.id
      and a2.status = 'Accepted'
      and g2.work_date = g.work_date
      and w2.start_min < ne
      and ns < w2.end_min
  ) then
    raise exception 'Cannot approve: student has a conflicting confirmed shift';
  end if;

  req := greatest(1, coalesce(g.simultaneous_staff, g.slots, 1));
  cur := ns;
  while cur < ne loop
    nxt := least(ne, cur + 30);
    select count(*)::int into cnt
    from applications a3,
         lateral app_window_minutes(g, a3.availability, a3.avail_start, a3.avail_end, a3.assigned_start, a3.assigned_end) w3
    where a3.gig_id = g.id
      and a3.id <> a.id
      and a3.status in ('Accepted', 'Completed')
      and not coalesce(a3.no_show, false)
      and w3.start_min < nxt
      and w3.end_min > cur;
    if cnt >= req then
      raise exception 'Cannot approve: interval % - % is already fully staffed (%/%)', minutes_to_hhmm(cur), minutes_to_hhmm(nxt), cnt, req;
    end if;
    cur := nxt;
  end loop;

  update applications
  set assigned_start = minutes_to_hhmm(ns),
      assigned_end = minutes_to_hhmm(ne),
      availability = minutes_to_hhmm(ns) || ' - ' || minutes_to_hhmm(ne),
      schedule_change_status = 'approved',
      schedule_change_request = coalesce(a.schedule_change_request, '{}'::jsonb) || jsonb_build_object('employer_note', clean_note, 'responded_at', now())
  where id = a.id;

  return json_build_object(
    'ok', true,
    'approved', true,
    'assigned_start', minutes_to_hhmm(ns),
    'assigned_end', minutes_to_hhmm(ne),
    'fully_staffed', gig_is_fully_staffed(g.id)
  );
end $$;
grant execute on function respond_schedule_modification(bigint, boolean, text) to authenticated;

-- 9b. Digital Escrow, Atomic ₱20 Fee Settlement, Cashout Requests & Official Gateway Config
drop function if exists get_payout_gateway_config();
create or replace function get_payout_gateway_config() returns json
language plpgsql security definer set search_path = public as $$
declare
  raw_val text;
  parsed jsonb;
begin
  select v into raw_val from app_config where k = 'payout_gateway' limit 1;
  if coalesce(trim(raw_val), '') = '' then
    return json_build_object('configured', false);
  end if;
  begin
    parsed := raw_val::jsonb;
  exception when others then
    return json_build_object('configured', false);
  end;
  if coalesce(trim(parsed->>'account_number'), '') = '' then
    return json_build_object('configured', false);
  end if;
  return json_build_object(
    'configured', true,
    'label', coalesce(nullif(trim(parsed->>'label'), ''), 'Giglet Official Settlement'),
    'channel', coalesce(nullif(trim(parsed->>'channel'), ''), 'GCash / QR Ph'),
    'account_name', coalesce(nullif(trim(parsed->>'account_name'), ''), 'Giglet Platform'),
    'account_number', trim(parsed->>'account_number')
  );
end $$;
grant execute on function get_payout_gateway_config() to anon, authenticated;

drop function if exists fund_application_escrow(bigint, text, text, text, numeric, boolean);
create or replace function fund_application_escrow(
  p_app_id bigint,
  p_channel text,
  p_ref text,
  p_session_id text default null,
  p_amount numeric default null,
  p_include_fee boolean default true
) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  a applications;
  g gigs;
  aw_start int;
  aw_end int;
  eff_hrs numeric;
  expected_wage numeric;
  wage_amt numeric;
  fee_amt numeric := case when coalesce(p_include_fee, true) then 20 else 0 end;
  clean_ref text := trim(coalesce(p_ref, ''));
  clean_ch text := trim(coalesce(p_channel, ''));
  clean_sid text := nullif(trim(coalesce(p_session_id, '')), '');
  verif_status text := case when nullif(trim(coalesce(p_session_id, '')), '') is not null then 'verified' else 'pending_review' end;
  adm record;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into a from applications where id = p_app_id for update;
  if a.id is null then raise exception 'Application not found'; end if;
  select * into g from gigs where id = a.gig_id;
  if g.id is null or (g.employer_id <> uid and not is_admin()) then raise exception 'Not authorized'; end if;
  if a.status <> 'Accepted' then raise exception 'Digital escrow can only be funded for Accepted shifts'; end if;
  if coalesce(a.no_show, false) then raise exception 'Cannot fund escrow for a no-show record'; end if;
  if length(clean_ref) < 6 then raise exception 'Enter a valid payment/escrow reference number (min 6 characters)'; end if;
  if clean_sid is null and clean_ref ~* '^ESC-[0-9]+-[0-9]{4}$' then
    raise exception 'Enter the real GCash, Maya, or QR Ph reference number from your receipt (dummy auto-references are not accepted)';
  end if;
  if clean_ch not in ('GCash', 'Maya', 'MariBank', 'QR Ph', 'PayMongo Gateway') then
    raise exception 'Unsupported digital escrow channel (use GCash, Maya, MariBank, or QR Ph)';
  end if;

  select aw.start_min, aw.end_min into aw_start, aw_end
  from app_window_minutes(g, a.availability, a.avail_start, a.avail_end, a.assigned_start, a.assigned_end) aw;
  eff_hrs := greatest(0.5, round(((aw_end - aw_start)::numeric / 60.0), 2));
  if coalesce(g.comp_type, 'hourly') = 'fixed' then
    expected_wage := greatest(0, round(coalesce(g.rate, 0)));
  else
    expected_wage := greatest(0, round(coalesce(g.rate, 0) * eff_hrs));
  end if;
  wage_amt := greatest(expected_wage, coalesce(round(p_amount), expected_wage));

  if coalesce(a.escrow_status, 'none') = 'held' and clean_sid is not null and a.escrow_session_id = clean_sid then
    return json_build_object(
      'ok', true,
      'already_funded', true,
      'application_id', a.id,
      'escrow_status', 'held',
      'escrow_verification_status', coalesce(a.escrow_verification_status, 'verified'),
      'escrow_amount', a.escrow_amount,
      'escrow_fee_php', a.escrow_fee_php
    );
  end if;

  perform set_config('giglet.trusted_rpc', '1', true);
  update applications
  set escrow_status = 'held',
      escrow_verification_status = verif_status,
      escrow_amount = wage_amt,
      escrow_fee_php = fee_amt,
      escrow_channel = clean_ch,
      escrow_ref = clean_ref,
      escrow_session_id = clean_sid,
      escrow_funded_at = now()
  where id = a.id;

  insert into escrow_transactions (application_id, gig_id, employer_id, student_id, kind, channel, reference, session_id, wages_php, fee_php, total_php, status, note)
  values (
    a.id,
    g.id,
    g.employer_id,
    a.student_id,
    'escrow_fund',
    clean_ch,
    clean_ref,
    clean_sid,
    wage_amt,
    fee_amt,
    wage_amt + fee_amt,
    'held',
    case when verif_status = 'verified' then 'Digital escrow verified & funded for "' || g.title || '".' else 'Manual escrow reference submitted for verification on "' || g.title || '".' end
  );

  insert into notifications (user_id, body, kind, link)
  values (
    a.student_id,
    case
      when verif_status = 'verified' then '🔒 Digital Escrow Verified: ₱' || wage_amt::text || ' wage is secured in escrow for "' || g.title || '" via ' || clean_ch || ' (Ref: ' || clean_ref || ').'
      else '🔒 Digital Escrow Submitted (Pending Verification): ₱' || wage_amt::text || ' receipt ref ' || clean_ref || ' via ' || clean_ch || ' for "' || g.title || '".'
    end,
    'pay',
    'app:' || a.id::text
  );

  if verif_status = 'pending_review' then
    for adm in select id from profiles where role = 'admin' loop
      insert into notifications (user_id, body)
      values (adm.id, 'Escrow review needed for app #' || a.id::text || ' (' || clean_ch || ' Ref: ' || clean_ref || ', ₱' || (wage_amt + fee_amt)::text || ').');
    end loop;
  end if;

  return json_build_object(
    'ok', true,
    'application_id', a.id,
    'escrow_status', 'held',
    'escrow_verification_status', verif_status,
    'escrow_amount', wage_amt,
    'escrow_fee_php', fee_amt,
    'total_php', wage_amt + fee_amt
  );
end $$;
grant execute on function fund_application_escrow(bigint, text, text, text, numeric, boolean) to authenticated;

drop function if exists complete_application_with_escrow(bigint, numeric, int, int, int, text, text[], text, text, text);
create or replace function complete_application_with_escrow(
  p_app_id bigint,
  p_actual_hours numeric default null,
  p_rq int default 5,
  p_rp int default 5,
  p_ra int default 5,
  p_feedback text default null,
  p_endorsed text[] default '{}',
  p_override_note text default null,
  p_pay_method text default null,
  p_pay_ref text default null
) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  a applications;
  g gigs;
  aw_start int;
  aw_end int;
  manila_now timestamp := now() at time zone 'Asia/Manila';
  manila_date date := manila_now::date;
  manila_min int := extract(hour from manila_now)::int * 60 + extract(minute from manila_now)::int;
  override_txt text := trim(coalesce(p_override_note, ''));
  clean_pm text := nullif(trim(coalesce(p_pay_method, '')), '');
  clean_pr text := nullif(trim(coalesce(p_pay_ref, '')), '');
  has_escrow boolean;
  settle_fee boolean := false;
  release_wages boolean := false;
  final_wage numeric := 0;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into a from applications where id = p_app_id for update;
  if a.id is null then raise exception 'Application not found'; end if;
  select * into g from gigs where id = a.gig_id;
  if g.id is null or (g.employer_id <> uid and not is_admin()) then raise exception 'Not authorized'; end if;
  if a.status <> 'Accepted' or coalesce(a.no_show, false) then
    raise exception 'Only Accepted non-absent workers can be marked Completed';
  end if;

  if override_txt = '' then override_txt := trim(coalesce(a.check_in_override_note, '')); end if;
  if a.checked_in is null and length(override_txt) < 8 then
    raise exception 'Verify Check-in PIN or record an 8+ character attendance confirmation note first';
  end if;

  select aw.start_min, aw.end_min into aw_start, aw_end
  from app_window_minutes(g, a.availability, a.avail_start, a.avail_end, a.assigned_start, a.assigned_end) aw;
  if (g.work_date > manila_date or (g.work_date = manila_date and manila_min < aw_end - 15))
     and length(override_txt) < 8 then
    raise exception 'Cannot complete shift more than 15 minutes before scheduled end without a written exception note';
  end if;

  if p_rq < 1 or p_rq > 5 or p_rp < 1 or p_rp > 5 or p_ra < 1 or p_ra > 5 then
    raise exception 'Ratings must be between 1 and 5';
  end if;

  has_escrow := coalesce(a.escrow_status, 'none') = 'held';
  release_wages := has_escrow or (clean_pm is not null and clean_pr is not null);
  settle_fee := (has_escrow and coalesce(a.escrow_fee_php, 0) >= 20) or coalesce(a.fee_paid, false);
  final_wage := coalesce(
    a.escrow_amount,
    case when coalesce(g.comp_type, 'hourly') = 'fixed' then round(g.rate)
         else round(g.rate * coalesce(p_actual_hours, greatest(0.5, round(((aw_end - aw_start)::numeric / 60.0), 2))))
    end
  );

  perform set_config('giglet.trusted_rpc', '1', true);
  update applications
  set status = 'Completed',
      actual_hours = coalesce(p_actual_hours, a.actual_hours, greatest(0.5, round(((aw_end - aw_start)::numeric / 60.0), 2))),
      rating_quality = p_rq,
      rating_punctuality = p_rp,
      rating_attitude = p_ra,
      feedback = nullif(trim(coalesce(p_feedback, '')), ''),
      endorsed = coalesce(p_endorsed, '{}'),
      check_in_override_note = case when length(override_txt) >= 8 then left(override_txt, 240) else a.check_in_override_note end,
      escrow_status = case when has_escrow then 'released' else coalesce(a.escrow_status, 'none') end,
      escrow_released_at = case when has_escrow then now() else a.escrow_released_at end,
      pay_status = case when release_wages then 'paid' else a.pay_status end,
      pay_method = case when release_wages then coalesce(clean_pm, a.escrow_channel, 'GCash') else a.pay_method end,
      pay_ref = case when release_wages then coalesce(clean_pr, a.escrow_ref) else a.pay_ref end,
      paid_at = case when release_wages then coalesce(a.paid_at, now()) else a.paid_at end,
      fee_paid = settle_fee
  where id = a.id;

  if release_wages then
    insert into escrow_transactions (application_id, gig_id, employer_id, student_id, kind, channel, reference, wages_php, fee_php, total_php, status, note)
    values (
      a.id,
      g.id,
      g.employer_id,
      a.student_id,
      'escrow_release',
      coalesce(clean_pm, a.escrow_channel, 'GCash'),
      coalesce(clean_pr, a.escrow_ref),
      final_wage,
      case when settle_fee then 20 else 0 end,
      final_wage + case when settle_fee then 20 else 0 end,
      'released',
      case when has_escrow then 'Released held escrow wages & settled platform fee upon completion.'
           else 'Direct payout recorded upon completion.' end
    );
    insert into notifications (user_id, body, kind, link)
    values (
      a.student_id,
      '💸 Escrow Released! Your shift "' || g.title || '" is Completed and ₱' || final_wage::text || ' payout was recorded (' || coalesce(clean_pm, a.escrow_channel, 'GCash') || '). Confirm receipt in Earnings.',
      'pay',
      'app:' || a.id::text
    );
  end if;

  return json_build_object(
    'ok', true,
    'application_id', a.id,
    'status', 'Completed',
    'escrow_released', has_escrow,
    'pay_status', case when release_wages then 'paid' else a.pay_status end,
    'fee_paid', settle_fee
  );
end $$;
grant execute on function complete_application_with_escrow(bigint, numeric, int, int, int, text, text[], text, text, text) to authenticated;

drop function if exists settle_employer_fees_atomic(bigint[], text, text, text, boolean);
create or replace function settle_employer_fees_atomic(
  p_app_ids bigint[],
  p_channel text,
  p_ref text,
  p_session_id text default null,
  p_verified_online boolean default false
) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  clean_ch text := trim(coalesce(p_channel, ''));
  clean_ref text := trim(coalesce(p_ref, ''));
  clean_sid text := nullif(trim(coalesce(p_session_id, '')), '');
  target_ids bigint[];
  settled_cnt int := 0;
  total_fee numeric := 0;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if length(clean_ref) < 6 then raise exception 'Valid payment reference number (min 6 characters) is required'; end if;
  if clean_ch in ('Bank', 'Bank transfer', 'bank', 'bank transfer') then
    raise exception 'Bank transfer is disabled; use GCash, Maya, QR Ph, or PayMongo Gateway';
  end if;
  if coalesce(array_length(p_app_ids, 1), 0) = 0 then
    raise exception 'No completed applications selected for fee settlement';
  end if;

  select array_agg(a.id) into target_ids
  from applications a
  join gigs g on g.id = a.gig_id
  where a.id = any(p_app_ids)
    and (g.employer_id = uid or is_admin())
    and a.status = 'Completed'
    and not coalesce(a.no_show, false)
    and not coalesce(a.fee_waived, false)
    and not coalesce(a.fee_paid, false);

  if coalesce(array_length(target_ids, 1), 0) = 0 then
    return json_build_object('ok', true, 'already_settled', true, 'settled_count', 0, 'total_fee', 0);
  end if;

  settled_cnt := array_length(target_ids, 1);
  total_fee := settled_cnt * 20;

  if coalesce(p_verified_online, false) or is_admin() then
    perform set_config('giglet.trusted_rpc', '1', true);
    update applications set fee_paid = true where id = any(target_ids);
  end if;

  insert into escrow_transactions (application_id, gig_id, employer_id, student_id, kind, channel, reference, session_id, wages_php, fee_php, total_php, status, note)
  select
    a.id,
    a.gig_id,
    g.employer_id,
    a.student_id,
    'fee_settlement',
    clean_ch,
    clean_ref,
    clean_sid,
    0,
    20,
    20,
    case when coalesce(p_verified_online, false) or is_admin() then 'settled' else 'submitted' end,
    'Platform ₱20 fee settlement (' || array_to_string(target_ids, ',') || ')'
  from applications a
  join gigs g on g.id = a.gig_id
  where a.id = any(target_ids);

  return json_build_object(
    'ok', true,
    'settled_count', settled_cnt,
    'settled_ids', target_ids,
    'total_fee', total_fee,
    'marked_paid', (coalesce(p_verified_online, false) or is_admin())
  );
end $$;
grant execute on function settle_employer_fees_atomic(bigint[], text, text, text, boolean) to authenticated;

drop function if exists request_student_cashout(bigint[], text, text, text, text, text);
create or replace function request_student_cashout(
  p_app_ids bigint[],
  p_method text,
  p_account_name text default null,
  p_account_num text default null,
  p_ref text default null,
  p_note text default null
) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  clean_m text := trim(coalesce(p_method, ''));
  clean_name text := trim(coalesce(p_account_name, ''));
  clean_num text := regexp_replace(coalesce(p_account_num, ''), '\D', '', 'g');
  clean_ref text := coalesce(nullif(trim(coalesce(p_ref, '')), ''), 'CO-' || to_char(now(), 'YYMMDDHH24MISS'));
  clean_note text := left(trim(coalesce(p_note, '')), 180);
  target_ids bigint[];
  rec record;
  total_amt numeric := 0;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if clean_m not in ('GCash', 'Maya', 'MariBank', 'Cash') then
    raise exception 'Unsupported cashout method. Choose GCash, Maya, MariBank, or Cash.';
  end if;
  if clean_m <> 'Cash' and (clean_name = '' or length(clean_num) < 10) then
    raise exception 'Valid account name and 10+ digit wallet number are required for %', clean_m;
  end if;

  select array_agg(a.id) into target_ids
  from applications a
  where a.id = any(p_app_ids)
    and a.student_id = uid
    and a.status = 'Completed'
    and not coalesce(a.no_show, false)
    and coalesce(a.pay_status, 'unpaid') = 'unpaid';

  if coalesce(array_length(target_ids, 1), 0) = 0 then
    raise exception 'No eligible unpaid completed shifts found for cashout';
  end if;

  perform set_config('giglet.trusted_rpc', '1', true);
  update profiles
  set payout_method = clean_m,
      payout_name = case when clean_m = 'Cash' then null else clean_name end,
      payout_number = case when clean_m = 'Cash' then null else clean_num end
  where id = uid;

  update applications
  set cashout_status = 'requested',
      cashout_ref = clean_ref,
      cashout_requested_at = now()
  where id = any(target_ids);

  for rec in
    select a.id, a.gig_id, g.employer_id, g.title, g.rate, g.comp_type,
      coalesce(a.actual_hours, greatest(0.5, round(((aw.end_min - aw.start_min)::numeric / 60.0), 2))) as hrs
    from applications a
    join gigs g on g.id = a.gig_id
    cross join lateral app_window_minutes(g, a.availability, a.avail_start, a.avail_end, a.assigned_start, a.assigned_end) aw
    where a.id = any(target_ids)
  loop
    declare w numeric := case when coalesce(rec.comp_type, 'hourly') = 'fixed' then round(rec.rate) else round(rec.rate * rec.hrs) end;
    begin
      total_amt := total_amt + w;
      insert into escrow_transactions (application_id, gig_id, employer_id, student_id, kind, channel, reference, wages_php, fee_php, total_php, status, note)
      values (rec.id, rec.gig_id, rec.employer_id, uid, 'cashout_request', clean_m, clean_ref, w, 0, w, 'requested', clean_note);

      insert into notifications (user_id, body, kind, link)
      values (
        rec.employer_id,
        '💸 Cash Out Request (' || clean_ref || '): Gigler requested ₱' || w::text || ' via ' || clean_m || case when clean_m = 'Cash' then ' (in-person)' else ' (' || clean_num || ')' end || ' for "' || rec.title || '".',
        'pay',
        'gig:' || rec.gig_id::text
      );
    end;
  end loop;

  return json_build_object(
    'ok', true,
    'ref', clean_ref,
    'method', clean_m,
    'count', array_length(target_ids, 1),
    'total_php', total_amt,
    'app_ids', target_ids
  );
end $$;
grant execute on function request_student_cashout(bigint[], text, text, text, text, text) to authenticated;

-- 9b. Server/DB-Only Check-In PINs, Private Residence Scrub, Structured Tickets, Cross-Role Conflict & Admin Escrow Verification
create table if not exists application_checkins (
  application_id bigint primary key references applications(id) on delete cascade,
  gig_id bigint not null references gigs(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  pin_code text not null check (pin_code ~ '^[0-9]{4}$'),
  failed_attempts int not null default 0,
  locked_until timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
alter table application_checkins enable row level security;
drop policy if exists ac_sel on application_checkins;
create policy ac_sel on application_checkins for select using (owns_gig(gig_id) or is_admin());

insert into application_checkins (application_id, gig_id, student_id, pin_code)
select
  a.id,
  a.gig_id,
  a.student_id,
  lpad((1000 + (('x' || substr(md5(gen_random_uuid()::text || ':' || a.id::text), 1, 6))::bit(24)::int % 9000))::text, 4, '0')
from applications a
where a.status = 'Accepted'
on conflict (application_id) do nothing;

-- Ensure gig_private has private address/coordinate columns and scrub any previously saved raw private residence addresses from public gigs
alter table public.gig_private add column if not exists exact_address text;
alter table public.gig_private add column if not exists exact_lat double precision;
alter table public.gig_private add column if not exists exact_lng double precision;

do $$
declare r record;
declare raw_addr text;
begin
  for r in
    select id, location_address, lat, lng
    from gigs
    where location_address ~* '^\[PRIVATE_VENUE\]'
  loop
    raw_addr := trim(regexp_replace(coalesce(r.location_address, ''), '^\[PRIVATE_VENUE\]\s*', '', 'i'));
    if raw_addr <> '' then
      insert into gig_private (gig_id, address, exact_address, exact_lat, exact_lng)
      values (r.id, raw_addr, raw_addr, r.lat, r.lng)
      on conflict (gig_id) do update
        set exact_address = coalesce(nullif(trim(gig_private.exact_address), ''), excluded.exact_address),
            address = coalesce(nullif(trim(gig_private.address), ''), excluded.address),
            exact_lat = coalesce(gig_private.exact_lat, excluded.exact_lat),
            exact_lng = coalesce(gig_private.exact_lng, excluded.exact_lng);
    end if;
    update gigs
    set location_address = '[PRIVATE_VENUE]',
        lat = case when r.lat is not null then round(r.lat::numeric, 2)::double precision else null end,
        lng = case when r.lng is not null then round(r.lng::numeric, 2)::double precision else null end
    where id = r.id
      and (location_address <> '[PRIVATE_VENUE]' or lat is distinct from round(lat::numeric, 2)::double precision or lng is distinct from round(lng::numeric, 2)::double precision);
  end loop;
end $$;

drop function if exists get_employer_application_pins(bigint);
create or replace function get_employer_application_pins(p_gig_id bigint default null)
returns table(application_id bigint, gig_id bigint, pin_code text)
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return; end if;

  insert into application_checkins (application_id, gig_id, student_id, pin_code)
  select
    a.id,
    a.gig_id,
    a.student_id,
    lpad((1000 + (('x' || substr(md5(gen_random_uuid()::text || ':' || a.id::text), 1, 6))::bit(24)::int % 9000))::text, 4, '0')
  from applications a
  join gigs g on g.id = a.gig_id
  where a.status = 'Accepted'
    and (p_gig_id is null or a.gig_id = p_gig_id)
    and (g.employer_id = uid or is_admin())
  on conflict (application_id) do nothing;

  return query
  select ac.application_id, ac.gig_id, ac.pin_code
  from application_checkins ac
  join gigs g on g.id = ac.gig_id
  where (p_gig_id is null or ac.gig_id = p_gig_id)
    and (g.employer_id = uid or is_admin());
end $$;
grant execute on function get_employer_application_pins(bigint) to authenticated;

drop function if exists verify_application_checkin_pin(bigint, text);
create or replace function verify_application_checkin_pin(p_app_id bigint, p_pin text)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  a applications;
  g gigs;
  ac application_checkins;
  clean_pin text := regexp_replace(coalesce(p_pin, ''), '\D', '', 'g');
  as_min int;
  ae_min int;
  manila_now timestamp := now() at time zone 'Asia/Manila';
  manila_date date := (now() at time zone 'Asia/Manila')::date;
  manila_min int;
  next_fails int;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if length(clean_pin) <> 4 then
    return json_build_object('ok', false, 'error', 'Enter a valid 4-digit check-in PIN.');
  end if;
  select * into a from applications where id = p_app_id for update;
  if a.id is null or a.student_id <> uid or a.status <> 'Accepted' then
    return json_build_object('ok', false, 'error', 'Only your own Accepted shifts can be checked in.');
  end if;
  if a.checked_in is not null then
    return json_build_object('ok', false, 'error', 'Check-in PIN was already used for this shift.');
  end if;

  select * into g from gigs where id = a.gig_id;
  select aw.start_min, aw.end_min into as_min, ae_min
  from app_window_minutes(g, a.availability, a.avail_start, a.avail_end, a.assigned_start, a.assigned_end) aw;
  manila_min := extract(hour from manila_now)::int * 60 + extract(minute from manila_now)::int;
  if g.work_date > manila_date or (g.work_date = manila_date and manila_min < as_min - 30) then
    return json_build_object('ok', false, 'error', 'Check-in opens 30 minutes before shift start (' || minutes_to_hhmm(as_min) || ' PHT).');
  end if;
  if g.work_date < manila_date - 1 or (g.work_date = manila_date and manila_min > ae_min + 120) then
    return json_build_object('ok', false, 'error', 'Shift check-in window has closed.');
  end if;

  insert into application_checkins (application_id, gig_id, student_id, pin_code)
  values (
    a.id,
    a.gig_id,
    a.student_id,
    lpad((1000 + (('x' || substr(md5(gen_random_uuid()::text || ':' || a.id::text), 1, 6))::bit(24)::int % 9000))::text, 4, '0')
  )
  on conflict (application_id) do nothing;

  select * into ac from application_checkins where application_id = a.id for update;
  if ac.locked_until is not null and ac.locked_until > now() then
    return json_build_object(
      'ok', false,
      'locked', true,
      'error', 'Too many wrong check-in PIN attempts. Try again in ' || ceil(extract(epoch from (ac.locked_until - now())) / 60.0)::int::text || ' min.'
    );
  end if;

  if ac.pin_code <> clean_pin then
    next_fails := coalesce(ac.failed_attempts, 0) + 1;
    update application_checkins
    set failed_attempts = next_fails,
        locked_until = case when next_fails >= 5 then now() + interval '15 minutes' else null end
    where application_id = a.id;
    return json_build_object(
      'ok', false,
      'locked', next_fails >= 5,
      'error', case
        when next_fails >= 5 then 'Too many wrong PIN attempts. Locked for 15 min.'
        else 'Check-in PIN doesn''t match (' || (5 - next_fails)::text || ' tries left).'
      end
    );
  end if;

  update application_checkins
  set failed_attempts = 0, locked_until = null, verified_at = coalesce(verified_at, now())
  where application_id = a.id;

  perform set_config('giglet.trusted_rpc', '1', true);
  update applications
  set checked_in = coalesce(checked_in, now())
  where id = a.id;

  return json_build_object('ok', true);
end $$;
grant execute on function verify_application_checkin_pin(bigint, text) to authenticated;

drop function if exists admin_verify_escrow(bigint, boolean);
create or replace function admin_verify_escrow(p_app_id bigint, p_verified boolean default true)
returns json
language plpgsql security definer set search_path = public as $$
declare
  a applications;
  g gigs;
begin
  if not is_admin() then raise exception 'Admin access required'; end if;
  select * into a from applications where id = p_app_id for update;
  if a.id is null then raise exception 'Application not found'; end if;
  select * into g from gigs where id = a.gig_id;
  perform set_config('giglet.trusted_rpc', '1', true);
  if coalesce(p_verified, true) then
    update applications set escrow_verification_status = 'verified' where id = a.id;
    insert into notifications (user_id, body, kind, link)
    values (a.student_id, '✅ Admin verified Digital Escrow for "' || coalesce(g.title, 'your shift') || '".', 'pay', 'app:' || a.id::text);
    return json_build_object('ok', true, 'escrow_verification_status', 'verified');
  else
    update applications
    set escrow_status = 'none',
        escrow_verification_status = 'none',
        escrow_amount = null,
        escrow_fee_php = 0,
        escrow_channel = null,
        escrow_ref = null,
        escrow_session_id = null,
        escrow_funded_at = null
    where id = a.id;
    if g.id is not null then
      insert into notifications (user_id, body, kind, link)
      values (g.employer_id, '⚠️ Manual Digital Escrow reference for "' || g.title || '" could not be verified. Please re-submit with a valid receipt.', 'pay', 'gig:' || g.id::text);
    end if;
    return json_build_object('ok', true, 'escrow_verification_status', 'none');
  end if;
end $$;
grant execute on function admin_verify_escrow(bigint, boolean) to authenticated;

drop function if exists submit_structured_ticket(text, text, text, bigint);
create or replace function submit_structured_ticket(
  p_kind text,
  p_topic text,
  p_message text,
  p_app_id bigint default null
) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  clean_kind text := upper(trim(coalesce(p_kind, '')));
  clean_topic text := left(trim(coalesce(p_topic, '')), 140);
  clean_msg text := left(trim(coalesce(p_message, '')), 1800);
  sp profiles;
  u_email text := '';
  a applications;
  g gigs;
  adm record;
  v_ref text;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if clean_kind not in (
    'FEE_SETTLEMENT',
    'WAGE_DISPUTE',
    'REVIEW_DISPUTE',
    'PASSPORT_ERROR',
    'AI_REPORT',
    'SUSPENSION_APPEAL',
    'DELETE_ACCOUNT',
    'ATTENDANCE_OVERRIDE'
  ) then
    raise exception 'Unsupported ticket category';
  end if;
  if length(clean_msg) < 3 then
    raise exception 'Please provide details for your submission.';
  end if;

  if p_app_id is not null then
    select * into a from applications where id = p_app_id;
    if a.id is null then raise exception 'Application record not found'; end if;
    select * into g from gigs where id = a.gig_id;
    if a.student_id <> uid and (g.id is null or g.employer_id <> uid) and not is_admin() then
      raise exception 'Not authorized for that application record';
    end if;
  end if;

  select * into sp from profiles where id = uid;
  select coalesce(email, '') into u_email from auth.users where id = uid;
  v_ref := 'GL-' || to_char(now() at time zone 'Asia/Manila', 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  perform set_config('giglet.trusted_rpc', '1', true);
  insert into feedback (name, email, role, topic, message, ticket_ref, status)
  values (
    coalesce(nullif(trim(sp.business_name), ''), sp.full_name, 'Giglet User'),
    coalesce(u_email, ''),
    coalesce(sp.role, 'user'),
    coalesce(nullif(clean_topic, ''), clean_kind),
    '[' || clean_kind || '] ' || clean_msg,
    v_ref,
    'New'
  );

  for adm in select id from profiles where role = 'admin' loop
    insert into notifications (user_id, body)
    values (adm.id, 'Support Ticket [' || clean_kind || '] (' || v_ref || '): ' || left(clean_msg, 120));
  end loop;

  return json_build_object('ok', true, 'ticket_ref', v_ref);
end $$;
grant execute on function submit_structured_ticket(text, text, text, bigint) to authenticated;

drop function if exists check_cross_role_conflict(bigint);
create or replace function check_cross_role_conflict(p_gig_id bigint)
returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g gigs;
  sp profiles;
  emp profiles;
  stu_email text := '';
  emp_email text := '';
begin
  if uid is null then return json_build_object('conflict', false); end if;
  select * into g from gigs where id = p_gig_id;
  if g.id is null then return json_build_object('conflict', false); end if;
  select * into sp from profiles where id = uid;
  select * into emp from profiles where id = g.employer_id;
  select lower(trim(coalesce(email, ''))) into stu_email from auth.users where id = uid;
  select lower(trim(coalesce(email, ''))) into emp_email from auth.users where id = g.employer_id;

  if g.employer_id = uid
     or (stu_email <> '' and emp_email <> '' and stu_email = emp_email)
     or (length(regexp_replace(coalesce(sp.phone, ''), '\D', '', 'g')) >= 10
         and right(regexp_replace(coalesce(sp.phone, ''), '\D', '', 'g'), 10) = right(regexp_replace(coalesce(emp.phone, ''), '\D', '', 'g'), 10)) then
    return json_build_object(
      'conflict', true,
      'reason', 'Cannot apply to a listing posted by an employer account sharing your own email or mobile number.'
    );
  end if;
  return json_build_object('conflict', false);
end $$;
grant execute on function check_cross_role_conflict(bigint) to authenticated;

-- 10. Auto-Promote Platform Admin Accounts (idempotent, safe to re-run)
insert into public.profiles (id, role, full_name, verified, verify_level, consent_status, birthdate)
select id, 'admin', 'Giglet Admin', true, 'admin', 'none', null
from auth.users
where lower(email) in ('usegiglet.ph+admin@gmail.com', 'admin@giglet.site')
on conflict (id) do update
  set role = 'admin',
      verified = true,
      verify_level = 'admin',
      consent_status = 'none',
      birthdate = null,
      full_name = case
        when lower(coalesce(trim(public.profiles.full_name), '')) in ('', 'usegiglet.ph+admin', 'admin', 'gigler') then 'Giglet Admin'
        else public.profiles.full_name
      end;

