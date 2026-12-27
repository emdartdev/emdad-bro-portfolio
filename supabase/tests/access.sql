-- Proves who can read what. Everything is rolled back. Any failure raises an error.
begin;
create schema zz_test;
grant usage on schema zz_test to anon, authenticated;
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1','admin@test.invalid'),
  ('00000000-0000-4000-8000-0000000000a2','other@test.invalid');
-- There is one admin and no more. The rule is lifted only inside this test, so that a made-up admin can stand in.
do $$ begin
  insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-0000000000a1'), ('00000000-0000-4000-8000-0000000000a2');
  raise exception 'FAILED: a second admin was accepted';
exception when unique_violation then null; end $$;
drop index public.admin_users_only_one;
insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-0000000000a1');
insert into public.projects (id, category_id, slug, title, status, permission_ok) values
  ('00000000-0000-4000-8000-0000000000b1',1,'zz-draft','D','draft',false),
  ('00000000-0000-4000-8000-0000000000b2',1,'zz-live','P','published',true);
insert into public.project_media (project_id, path, alt, width, height) values
  ('00000000-0000-4000-8000-0000000000b1','d','d',1,1),('00000000-0000-4000-8000-0000000000b2','p','p',1,1);
insert into public.contact_messages (name, reply_to, topic, message) values ('t','t@t.t','x','ten chars long');

create function zz_test.expect(ok boolean, what text) returns void language plpgsql as
  $$ begin if ok is not true then raise exception 'FAILED: %', what; end if; end $$;
create function zz_test.denied(q text) returns boolean language plpgsql as
  $$ begin execute q; return false; exception when insufficient_privilege then return true; end $$;


set local role anon;
select zz_test.expect((select count(*) from public.projects where slug like 'zz-%') = 1, 'visitor sees only published projects');
select zz_test.expect((select count(*) from public.project_media where path in ('d','p')) = 1, 'visitor sees only published images');
select zz_test.expect(zz_test.denied('select * from public.contact_messages'), 'visitor cannot read messages');
select zz_test.expect(zz_test.denied('select * from public.admin_users'), 'visitor cannot read admins');
select zz_test.expect(zz_test.denied('select * from public.rate_limits'), 'visitor cannot read rate limits');
select zz_test.expect(zz_test.denied('insert into public.ventures (slug,name,role) values (''zz'',''z'',''z'')'), 'visitor cannot write');
select zz_test.expect(zz_test.denied('select public.take_rate_limit(''k'',1,1)'), 'visitor cannot touch rate limits');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-0000000000a2","aal":"aal2"}',true);
select zz_test.expect((select count(*) from public.projects) = 0 and (select count(*) from public.contact_messages) = 0, 'signed-in stranger sees nothing');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-0000000000a1","aal":"aal1"}',true);
select zz_test.expect((select count(*) from public.projects) = 0 and (select count(*) from public.contact_messages) = 0, 'admin without code sees nothing');
select zz_test.expect(zz_test.denied('insert into public.ventures (slug,name,role) values (''zz'',''z'',''z'')'), 'admin without code cannot write');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-0000000000a1","aal":"aal2"}',true);
select zz_test.expect((select count(*) from public.projects where slug like 'zz-%') = 2, 'full admin sees drafts');
select zz_test.expect((select count(*) from public.contact_messages where name = 't') = 1, 'full admin reads messages');
select public.reorder('projects', array['00000000-0000-4000-8000-0000000000b2','00000000-0000-4000-8000-0000000000b1']);
select zz_test.expect((select sort_order from public.projects where slug='zz-draft') = 2, 'reorder saves');
rollback;
select 'all access checks passed' as result;
