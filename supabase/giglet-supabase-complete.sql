-- =============================================================================
-- GIGLET SUPABASE COMPLETE SYNC & UPGRADE SCRIPT
-- Safe to run on your existing Giglet Supabase project (idempotent: preserves data).
-- Paste into: Supabase Dashboard > SQL Editor > New query > Run
-- =============================================================================

-- 1. Profile, Gig, and Application Columns
alter table if exists profiles add column if not exists share_passport boolean default false;
alter table if exists profiles add column if not exists verification_path text;
alter table if exists profiles add column if not exists payout_method text;
alter table if exists profiles add column if not exists email_notifs boolean default true;
alter table if exists profiles add column if not exists emergency_phone text;
alter table if exists profiles add column if not exists skills text[] default '{}';

alter table if exists gigs add column if not exists featured boolean default false;
alter table if exists gigs add column if not exists mode text default 'physical';
alter table if exists gigs add column if not exists start_time text;
alter table if exists gigs add column if not exists end_time text;
alter table if exists gigs add column if not exists review_status text default 'approved';
alter table if exists gigs add column if not exists review_note text;

alter table if exists applications add column if not exists pay_status text default 'unpaid';
alter table if exists applications add column if not exists pay_method text;
alter table if exists applications add column if not exists pay_ref text;
alter table if exists applications add column if not exists paid_at timestamptz;
alter table if exists applications add column if not exists pay_proof_path text;
alter table if exists applications add column if not exists fee_paid boolean default false;
alter table if exists applications add column if not exists endorsed text[] default '{}';
alter table if exists applications add column if not exists checked_in timestamptz;
alter table if exists applications add column if not exists checked_out timestamptz;
alter table if exists applications add column if not exists employer_rating int;
alter table if exists applications add column if not exists employer_review text;
alter table if exists applications add column if not exists no_show boolean default false;

do $$ begin
  alter table gigs add constraint min_rate check (rate >= 65) not valid;
exception when duplicate_object then null;
end $$;

grant update (payout_method, share_passport, email_notifs) on profiles to authenticated;

-- 2. Private Meeting Details (visible only to employer, admins, and accepted students)
create table if not exists gig_private (
  gig_id bigint primary key references gigs on delete cascade,
  address text,
  contact_person text,
  contact_number text,
  instructions text
);
alter table gig_private enable row level security;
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
create policy gp_ins on gig_private for insert with check (owns_gig(gig_id));
create policy gp_upd on gig_private for update using (owns_gig(gig_id));

-- 3. Announcements Banner & User Feedback Tables
create table if not exists announcements (
  id bigint generated always as identity primary key,
  body text not null,
  active boolean default true,
  created_at timestamptz default now()
);
alter table announcements enable row level security;
drop policy if exists ann_sel on announcements;
drop policy if exists ann_adm on announcements;
create policy ann_sel on announcements for select using (active or is_admin());
create policy ann_adm on announcements for all using (is_admin()) with check (is_admin());

create table if not exists feedback (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  topic text not null,
  message text not null,
  status text default 'New',
  created_at timestamptz default now()
);
alter table feedback enable row level security;
drop policy if exists fb_ins on feedback;
drop policy if exists fb_adm on feedback;
create policy fb_ins on feedback for insert with check (true);
create policy fb_adm on feedback for all using (is_admin()) with check (is_admin());

-- 4. App Configuration (auto-verify toggle, etc.)
create table if not exists app_config (
  k text primary key,
  v text
);
alter table app_config enable row level security;
drop policy if exists cfg_adm on app_config;
create policy cfg_adm on app_config for all using (is_admin()) with check (is_admin());
insert into app_config (k, v) values ('auto_verify', 'on') on conflict (k) do nothing;

create or replace function admin_get_config(k text) returns text
language sql security definer set search_path = public as $$
  select v from app_config where app_config.k = admin_get_config.k limit 1
$$;

create or replace function admin_set_config(k text, v text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  insert into app_config (k, v) values (k, v)
  on conflict (k) do update set v = excluded.v;
end $$;

-- 5. Guards & Triggers (gigs, slots, applications, notifications)
create or replace function gig_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.featured := false;
  elsif new.featured is distinct from old.featured or new.employer_id <> old.employer_id then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;
drop trigger if exists gig_guard_t on gigs;
create trigger gig_guard_t before insert or update on gigs for each row execute function gig_guard();

create or replace function fill_gig() returns trigger
language plpgsql security definer set search_path = public as $$
declare c int; s int; st text;
begin
  select slots, status into s, st from gigs where id = new.gig_id;
  select count(*) into c from applications where gig_id = new.gig_id and status in ('Accepted', 'Completed');
  if c >= coalesce(s, 1) and st = 'open' then
    update gigs set status = 'filled' where id = new.gig_id;
  elsif c < coalesce(s, 1) and st = 'filled' then
    update gigs set status = 'open' where id = new.gig_id;
  end if;
  return null;
end $$;
drop trigger if exists fill_gig_t on applications;
create trigger fill_gig_t after insert or update on applications for each row execute function fill_gig();

create or replace function app_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if new.gig_id <> old.gig_id or new.student_id <> old.student_id or new.fee_paid is distinct from old.fee_paid then
    raise exception 'Not allowed';
  end if;
  if auth.uid() = old.student_id then
    if new.status is distinct from old.status and new.status <> 'Withdrawn' then raise exception 'Students can only withdraw'; end if;
    if new.status = 'Withdrawn' and old.status not in ('Pending', 'Accepted') then raise exception 'Cannot withdraw now'; end if;
    if new.rating_quality is distinct from old.rating_quality
       or new.rating_punctuality is distinct from old.rating_punctuality
       or new.rating_attitude is distinct from old.rating_attitude
       or new.feedback is distinct from old.feedback
       or new.no_show is distinct from old.no_show
       or new.pay_method is distinct from old.pay_method
       or new.pay_ref is distinct from old.pay_ref
       or new.paid_at is distinct from old.paid_at
       or new.pay_proof_path is distinct from old.pay_proof_path
       or new.endorsed is distinct from old.endorsed then
      raise exception 'Not allowed';
    end if;
    if new.pay_status is distinct from old.pay_status and not (old.pay_status = 'paid' and new.pay_status = 'confirmed') then
      raise exception 'You can only confirm a recorded payment';
    end if;
    if new.employer_rating is distinct from old.employer_rating and old.status <> 'Completed' then
      raise exception 'Rate after completion';
    end if;
    if (new.checked_in is distinct from old.checked_in or new.checked_out is distinct from old.checked_out) and old.status <> 'Accepted' then
      raise exception 'Not accepted yet';
    end if;
  else
    if new.availability is distinct from old.availability
       or new.message is distinct from old.message
       or new.checked_in is distinct from old.checked_in
       or new.checked_out is distinct from old.checked_out
       or new.employer_rating is distinct from old.employer_rating then
      raise exception 'Not allowed';
    end if;
    if new.status not in ('Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled') then
      raise exception 'Bad status';
    end if;
    if new.pay_status is distinct from old.pay_status and not (old.pay_status = 'unpaid' and new.pay_status = 'paid' and old.status = 'Completed') then
      raise exception 'Record payment after the gig is completed';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists app_guard_t on applications;
create trigger app_guard_t before update on applications for each row execute function app_guard();

create or replace function notify_app() returns trigger
language plpgsql security definer set search_path = public as $$
declare g gigs; sn text;
begin
  select * into g from gigs where id = new.gig_id;
  select full_name into sn from profiles where id = new.student_id;
  if tg_op = 'INSERT' then
    insert into notifications (user_id, body)
    values (g.employer_id, coalesce(sn, 'A Gigler') || ' applied to ' || g.title || '.');
  elsif new.status is distinct from old.status then
    if auth.uid() = new.student_id then
      insert into notifications (user_id, body)
      values (g.employer_id, coalesce(sn, 'A Gigler') || ' set ' || g.title || ' to ' || new.status || '.');
    else
      insert into notifications (user_id, body)
      values (new.student_id, 'Your application for ' || g.title || ' is now ' || new.status || '.');
    end if;
  elsif new.pay_status is distinct from old.pay_status then
    if new.pay_status = 'paid' then
      insert into notifications (user_id, body)
      values (new.student_id, 'Payment recorded for ' || g.title || '. Please confirm you received it.');
    else
      insert into notifications (user_id, body)
      values (g.employer_id, coalesce(sn, 'A Gigler') || ' confirmed receiving payment for ' || g.title || '.');
    end if;
  elsif new.checked_in is distinct from old.checked_in or new.checked_out is distinct from old.checked_out then
    insert into notifications (user_id, body)
    values (g.employer_id, coalesce(sn, 'A Gigler') || ' checked in/out for ' || g.title || '.');
  end if;
  return new;
end $$;
drop trigger if exists notify_app_t on applications;
create trigger notify_app_t after insert or update on applications for each row execute function notify_app();

-- 6. Admin & Verification RPCs
create or replace function admin_feature(g bigint, f boolean) returns void
language sql security definer set search_path = public as $$
  update gigs set featured = f where id = g and is_admin()
$$;

create or replace function admin_mark_fees(e uuid) returns void
language sql security definer set search_path = public as $$
  update applications set fee_paid = true
  where status = 'Completed' and not coalesce(fee_paid, false) and is_admin()
    and gig_id in (select id from gigs where employer_id = e)
$$;

create or replace function admin_gig_review(g bigint, s text, note text default null) returns void
language sql security definer set search_path = public as $$
  update gigs set review_status = s, review_note = note
  where id = g and is_admin()
$$;

create or replace function submit_verification(p text) returns void
language sql security definer set search_path = public as $$
  update profiles set verification_path = p
  where id = auth.uid() and role = 'employer'
$$;

-- 7. Views (student_public & opt-in passport_public)
drop view if exists student_public;
create view student_public as
  select p.id, p.full_name, p.municipality, p.school, p.skills, p.consent_status,
    case when p.birthdate is null then null else date_part('year', age(p.birthdate))::int end as age,
    coalesce(st.done, 0) as done, st.avg_rating, coalesce(st.no_shows, 0) as no_shows,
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

drop view if exists passport_public;
create view passport_public as
  select p.id, p.full_name, p.municipality, p.school, p.skills,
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
