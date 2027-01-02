-- «إعلان 200»: عدّ «كام واحد كلّم صاحب البايك» (= داس «اظهر الرقم»).
-- شغّله مرة واحدة في Supabase → SQL Editor. آمن لو اتشغّل أكتر من مرة، ومش بيمسح أي حاجة.
-- مفيش بيانات شخصية: visitor = hash للزيارة (مش ممكن يترجع لرقم أو IP). نفس الشخص في نفس اليوم على نفس البايك = مرة واحدة.
create table if not exists public.ad_contacts (
  id         bigint generated always as identity primary key,
  code       integer not null check (code > 0),
  day        date not null,
  visitor    text not null check (visitor ~ '^[0-9a-f]{32}$'),
  created_at timestamptz not null default now(),
  unique (code, day, visitor)
);
create index if not exists ad_contacts_code_idx on public.ad_contacts (code, day);
alter table public.ad_contacts enable row level security;
revoke all on public.ad_contacts from anon, authenticated;
grant select, insert on public.ad_contacts to service_role;

-- الفحص: لازم يطلع  ad_contacts | true
select 'ad_contacts' as tbl, true as ok from information_schema.tables where table_schema = 'public' and table_name = 'ad_contacts';
