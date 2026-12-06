-- ===== مراجعة وتأمين Supabase (البند 6) =====
-- شغّله من Supabase → SQL Editor. الجزء 1 قراءة بس، الجزء 2 تأمين (آمن يتشغل أكتر من مرة)، الجزء 3 اختبار بحسابين.

-- ---------- 1) فحص (قراءة بس) ----------
-- RLS مفعّلة؟ (لازم true)
select relname, relrowsecurity as rls_on, relforcerowsecurity as rls_forced
from pg_class where oid = 'public.rider_data'::regclass;

-- الـ policies (لازم 4 بس: select/insert/update/delete، كلها لـ authenticated أو public وشرطها auth.uid() = user_id، ومفيش واحدة لـ anon)
select policyname, cmd, roles, qual, with_check from pg_policies
where schemaname = 'public' and tablename = 'rider_data' order by cmd;

-- صلاحيات الجدول (anon لازم ما يكونش ليه أي حاجة)
select grantee, string_agg(privilege_type, ', ') from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'rider_data' group by grantee;

-- delete_my_account: لازم security_definer = true، و search_path = public، و anon/public مايقدروش ينفذوها
select p.oid::regprocedure as fn, p.prosecdef as security_definer, p.proconfig as settings,
       has_function_privilege('anon', p.oid, 'execute') as anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'execute') as authenticated_can_execute
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'delete_my_account';
-- اتفرج كمان على الكود بتاعها، ولازم يحذف auth.uid() بس:
select pg_get_functiondef('public.delete_my_account()'::regprocedure);

-- ---------- 2) تأمين (من غير ما نعمل فنكشن جديدة) ----------
alter table public.rider_data enable row level security;
revoke all on public.rider_data from anon;
grant select, insert, update, delete on public.rider_data to authenticated;

alter function public.delete_my_account() security definer;
alter function public.delete_my_account() set search_path = public;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- 3) اختبار بحسابين (A يحاول يقرا صف B → لازم 0) ----------
-- هات الـ id بتوع حسابين من هنا:
select id, email from auth.users order by created_at desc limit 5;
-- حط id الحساب A مكان AAAA و id الحساب B مكان BBBB وشغّل البلوك كله مرة واحدة:
begin;
  set local role authenticated;
  select set_config('request.jwt.claims', '{"sub":"AAAA-AAAA","role":"authenticated"}', true);
  select count(*) as rows_of_B_visible_to_A from public.rider_data where user_id = 'BBBB-BBBB';  -- لازم 0
  select count(*) as rows_A_can_update_of_B from (
    update public.rider_data set data = data where user_id = 'BBBB-BBBB' returning 1) t;          -- لازم 0
rollback;
