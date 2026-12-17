-- اشتراك YJ (100 ج/شهر) + علامة «متراجعة من YJ» على الصيانة.
-- شغّله مرة واحدة من Supabase → SQL Editor → New query → Run. (آمن يتشغل أكتر من مرة)
--
-- مهم: الجدولين دول للقراية بس من الموقع. العميل يقدر يشوف اشتراكه هو بس،
-- ومحدش يقدر يفعّل اشتراك أو يحط علامة مراجعة غير صاحب المشروع (من Supabase نفسه).
-- أوامر التفعيل والمراجعة الجاهزة في supabase/admin-subscriptions.sql

-- 1) الاشتراكات: صف لكل مشترك، مفعّل لحد active_until
create table if not exists public.subscriptions (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  active_until date not null,
  note         text,
  updated_at   timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
drop policy if exists "own sub: read" on public.subscriptions;
create policy "own sub: read" on public.subscriptions for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;

-- 2) الصيانات اللي YJ راجع فواتيرها
create table if not exists public.reviewed_logs (
  user_id     uuid not null references auth.users (id) on delete cascade,
  log_id      text not null,
  reviewed_at date not null default current_date,
  primary key (user_id, log_id)
);
alter table public.reviewed_logs enable row level security;
drop policy if exists "own reviews: read" on public.reviewed_logs;
create policy "own reviews: read" on public.reviewed_logs for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.reviewed_logs from anon, authenticated;
grant select on public.reviewed_logs to authenticated;

-- 3) فحص (لازم يطلع 2 صف، والاتنين rls_on = true)
select relname, relrowsecurity as rls_on from pg_class
where oid in ('public.subscriptions'::regclass, 'public.reviewed_logs'::regclass);
