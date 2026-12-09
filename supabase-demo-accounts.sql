-- Giglet demo accounts: run once in Supabase SQL Editor (after giglet-supabase-complete.sql).
-- Same idea as usegiglet.ph+admin@gmail.com: real accounts, one per plan tier, so the panel can log in normally.
-- Change the password below before running. Safe to re-run (skips emails that already exist).
create extension if not exists pgcrypto;

do $$
declare
  pw text := 'GigletDemo#2026';   -- <== CHANGE ME
  rec record;
  uid uuid;
  plus_state jsonb;
begin
  for rec in
    select * from (values
      -- email, role, full name, business, birthdate, cycle (null = free)
      ('usegiglet.ph+admin@gmail.com',            'admin',    'Giglet Admin',            null,                      null,         null),
      ('usegiglet.ph+hopper@gmail.com',           'student',  'Maria Clara (Hopper)',    null,                      '2005-06-15', null),
      ('usegiglet.ph+sproutpass@gmail.com',       'student',  'Maria Clara (Sprout)',    null,                      '2005-06-15', 'weekly'),
      ('usegiglet.ph+pondvip@gmail.com',          'student',  'Maria Clara (Pond VIP)',  null,                      '2005-06-15', 'monthly'),
      ('usegiglet.ph+pondvipannual@gmail.com',    'student',  'Maria Clara (VIP Annual)',null,                      '2005-06-15', 'yearly'),
      ('usegiglet.ph+starterbooth@gmail.com',     'employer', 'Marbel Craft Owner',      'Marbel Craft & Trade Co.',null,         null),
      ('usegiglet.ph+boostweekly@gmail.com',      'employer', 'Boost Weekly Owner',      'Marbel Craft (Boost)',    null,         'weekly'),
      ('usegiglet.ph+partnerpro@gmail.com',       'employer', 'Partner Pro Owner',       'Marbel Craft (Pro)',      null,         'monthly'),
      ('usegiglet.ph+foundingpartner@gmail.com',  'employer', 'Founding Partner Owner',  'Marbel Craft (Founding)', null,         'yearly')
    ) as t(email, role, full_name, biz, bd, cycle)
  loop
    if exists (select 1 from auth.users where lower(email) = rec.email) then
      continue;
    end if;
    uid := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', rec.email,
      crypt(pw, gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('role', rec.role, 'full_name', rec.full_name, 'business_name', rec.biz,
                         'birthdate', rec.bd, 'municipality', 'Koronadal City',
                         'school', case when rec.role = 'student' then 'Koronadal National Comprehensive High School' end,
                         'phone', '09170000000', 'emergency_contact', 'Demo Guardian', 'emergency_phone', '09170000001'),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text,
            jsonb_build_object('sub', uid::text, 'email', rec.email, 'email_verified', true),
            'email', now(), now(), now());

    -- handle_new_user() trigger has now created the profile row; finish setting it up.
    if rec.role = 'employer' then
      update profiles set verified = true, verify_level = 'manual' where id = uid;
    end if;

    if rec.cycle is not null then
      plus_state := jsonb_build_object(
        'status', 'active', 'planRole', rec.role, 'cycle', rec.cycle, 'channel', 'Demo account',
        'ref', 'DEMO-' || upper(rec.cycle), 'activatedAt', now(),
        'expiresAt', now() + case rec.cycle when 'weekly' then interval '7 days'
                                            when 'monthly' then interval '30 days'
                                            else interval '365 days' end);
      update profiles set app_state = coalesce(app_state, '{}'::jsonb) || jsonb_build_object('plus', plus_state)
      where id = uid;
    end if;
  end loop;
end $$;
