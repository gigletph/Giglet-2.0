-- =============================================================================
-- GIGLET PRODUCTION GMAIL ALIAS & LIVE SUPABASE ROLE PROVISIONING
-- Safe & Idempotent: Run in Supabase Dashboard > SQL Editor AFTER running
-- giglet-supabase-complete.sql and signing up your real Gmail accounts on /signup
-- (Gmail supports "+tag" aliases so one inbox receives all verification emails!)
--
-- Recommended Gmail alias accounts to create on /signup:
--   Admin:            usegiglet.ph+admin@gmail.com
--   Hopper (Free):    usegiglet.ph+student@gmail.com
--   Sprout Pass:      usegiglet.ph+sprout@gmail.com
--   Pond VIP:         usegiglet.ph+vip@gmail.com
--   Pond VIP Annual:  usegiglet.ph+vipyear@gmail.com
--   Minor (15-17):    usegiglet.ph+minor@gmail.com
--   Starter Employer: usegiglet.ph+employer@gmail.com
--   Boost Weekly:     usegiglet.ph+boost@gmail.com
--   Partner Pro:      usegiglet.ph+partner@gmail.com
--   Partner Annual:   usegiglet.ph+annualbiz@gmail.com
-- =============================================================================

-- 1. Confirm email for all usegiglet.ph+* Gmail alias accounts (if SMTP isn't configured yet)
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where lower(email) like 'usegiglet.ph+%@gmail.com'
   or lower(email) = 'admin@giglet.site';

-- 2. Admin Promotion (usegiglet.ph+admin@gmail.com & admin@giglet.site)
insert into public.profiles (id, role, full_name, verified, verify_level, consent_status, birthdate)
select id, 'admin', 'Giglet Admin', true, 'admin', 'none', null
from auth.users
where lower(email) in ('usegiglet.ph+admin@gmail.com', 'admin@giglet.site')
on conflict (id) do update
  set role = 'admin',
      verified = true,
      verify_level = 'admin',
      consent_status = 'none',
      birthdate = null;

-- 3. Verified Student Tiers (+student, +sprout, +vip, +vipyear)
update public.profiles p
set role = 'student',
    verified = true,
    verify_level = 'manual',
    municipality = coalesce(p.municipality, 'Koronadal City'),
    school = coalesce(p.school, 'Koronadal National Comprehensive High School'),
    birthdate = coalesce(p.birthdate, '2006-05-14'::date),
    consent_status = 'verified',
    payout_method = coalesce(p.payout_method, 'GCash'),
    payout_name = coalesce(p.payout_name, p.full_name),
    payout_number = coalesce(p.payout_number, '09171234567'),
    skills = case when cardinality(coalesce(p.skills, '{}')) = 0 then array['Proactive','Punctual','Customer service','Tech-savvy'] else p.skills end,
    app_state = case
      when lower(u.email) = 'usegiglet.ph+sprout@gmail.com' then
        coalesce(p.app_state, '{}'::jsonb) || jsonb_build_object('plus', jsonb_build_object(
          'status', 'active', 'planRole', 'student', 'cycle', 'weekly', 'amount', 19,
          'channel', 'QR Ph', 'ref', 'GMAIL-SPROUT', 'activatedAt', now(), 'expiresAt', now() + interval '7 days'
        ))
      when lower(u.email) = 'usegiglet.ph+vip@gmail.com' then
        coalesce(p.app_state, '{}'::jsonb) || jsonb_build_object('plus', jsonb_build_object(
          'status', 'active', 'planRole', 'student', 'cycle', 'monthly', 'amount', 49,
          'channel', 'QR Ph', 'ref', 'GMAIL-VIP', 'activatedAt', now(), 'expiresAt', now() + interval '30 days'
        ))
      when lower(u.email) = 'usegiglet.ph+vipyear@gmail.com' then
        coalesce(p.app_state, '{}'::jsonb) || jsonb_build_object('plus', jsonb_build_object(
          'status', 'active', 'planRole', 'student', 'cycle', 'yearly', 'amount', 399,
          'channel', 'QR Ph', 'ref', 'GMAIL-VIPYR', 'activatedAt', now(), 'expiresAt', now() + interval '365 days'
        ))
      else coalesce(p.app_state, '{}'::jsonb)
    end
from auth.users u
where p.id = u.id
  and lower(u.email) in (
    'usegiglet.ph+student@gmail.com',
    'usegiglet.ph+sprout@gmail.com',
    'usegiglet.ph+vip@gmail.com',
    'usegiglet.ph+vipyear@gmail.com'
  );

-- 4. Verified Employer Tiers (+employer, +boost, +partner, +annualbiz)
update public.profiles p
set role = 'employer',
    verified = true,
    verify_level = 'manual',
    municipality = coalesce(p.municipality, 'Koronadal City'),
    business_name = coalesce(nullif(trim(p.business_name), ''), 'Marbel Craft & Trade Co.'),
    consent_status = 'none',
    birthdate = null,
    app_state = case
      when lower(u.email) = 'usegiglet.ph+boost@gmail.com' then
        coalesce(p.app_state, '{}'::jsonb) || jsonb_build_object('plus', jsonb_build_object(
          'status', 'active', 'planRole', 'employer', 'cycle', 'weekly', 'amount', 79,
          'channel', 'QR Ph', 'ref', 'GMAIL-BOOST', 'activatedAt', now(), 'expiresAt', now() + interval '7 days'
        ))
      when lower(u.email) = 'usegiglet.ph+partner@gmail.com' then
        coalesce(p.app_state, '{}'::jsonb) || jsonb_build_object('plus', jsonb_build_object(
          'status', 'active', 'planRole', 'employer', 'cycle', 'monthly', 'amount', 199,
          'channel', 'QR Ph', 'ref', 'GMAIL-PARTNER', 'activatedAt', now(), 'expiresAt', now() + interval '30 days'
        ))
      when lower(u.email) = 'usegiglet.ph+annualbiz@gmail.com' then
        coalesce(p.app_state, '{}'::jsonb) || jsonb_build_object('plus', jsonb_build_object(
          'status', 'active', 'planRole', 'employer', 'cycle', 'yearly', 'amount', 1799,
          'channel', 'QR Ph', 'ref', 'GMAIL-ANNUAL', 'activatedAt', now(), 'expiresAt', now() + interval '365 days'
        ))
      else coalesce(p.app_state, '{}'::jsonb)
    end
from auth.users u
where p.id = u.id
  and lower(u.email) in (
    'usegiglet.ph+employer@gmail.com',
    'usegiglet.ph+boost@gmail.com',
    'usegiglet.ph+partner@gmail.com',
    'usegiglet.ph+annualbiz@gmail.com'
  );
