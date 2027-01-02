-- عدّاد كل بايك: كام مرة صفحته اتفتحت، وكام مرة اتداس «اظهر رقم صاحب البايك».
-- شغّله مرة واحدة في Supabase → SQL Editor. آمن لو اتشغّل أكتر من مرة، ومش بيمسح أي حاجة.
-- مفيش أي بيانات شخصية: كود البايك واليوم والعدد بس. السيرفر بس هو اللي بيكتب ويقرا (مفتاح service_role).
create table if not exists public.bike_stats (
  code    integer not null check (code between 1 and 99999),
  day     date    not null,
  views   integer not null default 0 check (views >= 0),
  reveals integer not null default 0 check (reveals >= 0),
  primary key (code, day)
);
alter table public.bike_stats enable row level security;
revoke all on public.bike_stats from public, anon, authenticated;
grant select, insert, update on public.bike_stats to service_role;

-- زوّد واحد: مشاهدة (p_reveal = false) أو ضغطة «اظهر الرقم» (true). اليوم بتوقيت القاهرة
create or replace function public.bike_hit(p_code integer, p_reveal boolean)
returns void language sql security invoker set search_path = '' as $$
  insert into public.bike_stats as s (code, day, views, reveals)
  values (p_code, (now() at time zone 'Africa/Cairo')::date, case when p_reveal then 0 else 1 end, case when p_reveal then 1 else 0 end)
  on conflict (code, day) do update set views = s.views + excluded.views, reveals = s.reveals + excluded.reveals;
$$;

-- جدول /stats: لكل بايك الإجمالي وآخر 7 أيام (النهارده و6 قبله)
create or replace function public.bike_stats_summary()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'since', (select min(day) from public.bike_stats where views > 0),
    'bikes', coalesce((select jsonb_agg(to_jsonb(t) order by t.views desc, t.reveals desc, t.code desc) from (
      select code, sum(views)::int as views, sum(reveals)::int as reveals,
        coalesce(sum(views)   filter (where day > (now() at time zone 'Africa/Cairo')::date - 7), 0)::int as views7,
        coalesce(sum(reveals) filter (where day > (now() at time zone 'Africa/Cairo')::date - 7), 0)::int as reveals7
      from public.bike_stats group by code) t), '[]'::jsonb));
$$;
revoke all on function public.bike_hit(integer, boolean) from public, anon, authenticated;
revoke all on function public.bike_stats_summary() from public, anon, authenticated;
grant execute on function public.bike_hit(integer, boolean) to service_role;
grant execute on function public.bike_stats_summary() to service_role;

-- ضغطات «اظهر الرقم» القديمة متسجلة في ad_contacts (الشخص مرة واحدة في اليوم)، فبننقل عددها علشان الجدول مايبدأش من صفر
insert into public.bike_stats (code, day, reveals)
select code, day, count(*) from public.ad_contacts where code <= 99999 group by code, day
on conflict (code, day) do nothing;

-- الفحص: لازم يطلع  bike_stats | true
select 'bike_stats' as tbl, count(*) = 2 as ok from pg_proc where pronamespace = 'public'::regnamespace and proname in ('bike_hit', 'bike_stats_summary');
