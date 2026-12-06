-- صفحة «حسابي»: صف واحد لكل مستخدم فيه موتوسيكلاته ومواعيده وسجل الصيانة (JSON).
-- شغّله مرة واحدة من Supabase → SQL Editor → New query → Run.
create table if not exists public.rider_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- كل مستخدم يشوف ويعدّل بياناته هو بس
alter table public.rider_data enable row level security;

drop policy if exists "own row: read"   on public.rider_data;
drop policy if exists "own row: insert" on public.rider_data;
drop policy if exists "own row: update" on public.rider_data;
drop policy if exists "own row: delete" on public.rider_data;
create policy "own row: read"   on public.rider_data for select using (auth.uid() = user_id);
create policy "own row: insert" on public.rider_data for insert with check (auth.uid() = user_id);
create policy "own row: update" on public.rider_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own row: delete" on public.rider_data for delete using (auth.uid() = user_id);

-- صلاحيات الجدول للمستخدمين اللي داخلين بس (الحماية فوق بتمنع أي حد يشوف بيانات غيره)
grant select, insert, update, delete on public.rider_data to authenticated;
