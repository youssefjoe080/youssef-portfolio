-- عدّاد الموقع: كل ضغطة واتساب (whatsapp_click) وكل فورم اتبعت بنجاح (lead_form_submit).
-- شغّله مرة واحدة في Supabase → SQL Editor. آمن لو اتشغّل أكتر من مرة، ومش بيمسح أي حاجة.
-- مفيش أي بيانات شخصية: لا اسم ولا رقم ولا IP. السيرفر بس هو اللي بيكتب (مفتاح service_role).
create table if not exists public.click_events (
  id         bigint generated always as identity primary key,
  event_name text not null check (event_name in ('whatsapp_click', 'lead_form_submit')),
  where_from text not null check (where_from ~ '^[a-z_]{2,30}$'),
  page_path  text not null check (char_length(page_path) between 1 and 160),
  created_at timestamptz not null default now()
);
create index if not exists click_events_created_idx on public.click_events (created_at desc);
alter table public.click_events enable row level security;
revoke all on public.click_events from anon, authenticated;
grant select, insert on public.click_events to service_role;

-- ملخص جاهز: كام ضغطة كل يوم ومن أنهي حتة (بتوقيت القاهرة)
create or replace view public.click_stats with (security_invoker = true) as
select (created_at at time zone 'Africa/Cairo')::date as day, event_name, where_from, count(*) as clicks
from public.click_events
group by 1, 2, 3
order by 1 desc, 4 desc;
revoke all on public.click_stats from anon, authenticated;
grant select on public.click_stats to service_role;

-- الفحص: لازم يطلع  click_events | true
select 'click_events' as tbl, count(*) = 2 as ok from information_schema.tables where table_schema = 'public' and table_name in ('click_events', 'click_stats');
