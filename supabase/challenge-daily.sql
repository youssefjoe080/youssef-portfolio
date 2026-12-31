-- «تحدي YJ» اليومي: كل يوم 9 بالليل 8 بايكات، والناس بتصوّت من غير تسجيل.
--   9 بالليل ← 7 بالليل تاني يوم: كل واحد بيختار بايك واحد من الـ8.
--   7 ← 9 بالليل: أعلى اتنين بس، والعدّ بيبدأ من الصفر.
--   9 بالليل: الكسبان «بطل واي جي»، والجولة اللي بعدها بتبدأ في نفس اللحظة.
-- شغّله مرة واحدة من Supabase → SQL Editor → New query → Run (من غير ترجمة الصفحة)، قبل الجمعة 1 يناير 2027 الساعة 9 بالليل.
-- محتاج supabase/challenge.sql يكون اتشغّل قبله. آمن يتشغل أكتر من مرة، ومش بيمسح أي صوت أو نتيجة.
--
-- النهائي اللي شغال بالنظام القديم بيكمّل بقواعده لحد ما يخلص. الـ8 اللي قرعتهم اتعملت ليوم الجمعة بيدخلوا أول جولة يومية،
-- واللي في الدور بعدهم بيدخلوا اليومين اللي بعدها. بعد كده يوسف بيختار من الأدمن.
--
-- الأمان: الجداول والفنكشنز دي مقفولة على المتصفح. الصوت بيعدّي من السيرفر بس (api/_lib/challenge.js)، وهو اللي بيبعت:
--   voter: بصمة كوكي الجهاز (صوت واحد لكل جهاز في كل جولة)
--   net / dev: بصمة النت، وبصمة النت + نوع المتصفح (حد أقصى للأصوات). بصمات مش أرقام IP، وبيتمسحوا أول ما اليوم يخلص.

-- ===== 1) الجداول =====
create table if not exists public.challenge_days (
  id         bigint generated always as identity primary key,
  starts_at  timestamptz not null unique,                                   -- 9 بالليل
  cut_at     timestamptz not null,                                          -- 7 بالليل تاني يوم: أعلى اتنين بيكملوا
  ends_at    timestamptz not null,                                          -- 9 بالليل تاني يوم: البطل
  final_a    bigint references public.challenge_entries (id),
  final_b    bigint references public.challenge_entries (id),
  winner_id  bigint references public.challenge_entries (id),
  closed_at  timestamptz,                                                   -- النتيجة اتحسبت (من غير بطل لو محدش صوّت خالص)
  created_at timestamptz not null default now(),
  check (starts_at < cut_at and cut_at < ends_at)
);

create table if not exists public.challenge_day_bikes (
  day_id   bigint not null references public.challenge_days (id) on delete cascade,
  entry_id bigint not null references public.challenge_entries (id),
  slot     smallint not null check (slot between 1 and 8),
  primary key (day_id, entry_id),
  unique (day_id, slot)
);
create index if not exists challenge_day_bikes_entry_idx on public.challenge_day_bikes (entry_id);

create table if not exists public.challenge_day_votes (
  id         bigint generated always as identity primary key,
  day_id     bigint not null,
  stage      smallint not null check (stage in (1, 2)),                     -- 1: الـ8. 2: النهائي
  entry_id   bigint not null,
  voter      text not null check (voter ~ '^[0-9a-f]{64}$'),
  net        text check (net is null or net ~ '^[0-9a-f]{64}$'),
  dev        text check (dev is null or dev ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (day_id, stage, voter),
  foreign key (day_id, entry_id) references public.challenge_day_bikes (day_id, entry_id) on delete cascade
);
create index if not exists challenge_day_votes_count_idx on public.challenge_day_votes (day_id, stage, entry_id, created_at);
create index if not exists challenge_day_votes_net_idx on public.challenge_day_votes (day_id, stage, net);

alter table public.challenge_days      enable row level security;
alter table public.challenge_day_bikes enable row level security;
alter table public.challenge_day_votes enable row level security;
revoke all on public.challenge_days, public.challenge_day_bikes, public.challenge_day_votes from anon, authenticated;
grant select on public.challenge_days, public.challenge_day_bikes, public.challenge_day_votes to service_role;

-- ===== 2) الترتيب والنتيجة =====
-- الأصوات الأكتر الأول. تعادل: اللي وصل للرقم الأول. وفي النهائي لو لسه متساويين (صفر وصفر): ترتيب الجولة الأولى.
create or replace function public.challenge_day_rank(p_day bigint, p_stage int)
returns table (entry_id bigint, votes bigint, place bigint)
language sql stable security definer set search_path = ''
as $$
  select b.entry_id, case when p_stage = 2 then v2.n else v1.n end,
         row_number() over (order by e.status = 'removed',
           case when p_stage = 2 then v2.n end desc nulls last, case when p_stage = 2 then v2.last_at end nulls last,
           v1.n desc, v1.last_at nulls last, b.slot)
    from public.challenge_day_bikes b
    join public.challenge_days d on d.id = b.day_id
    join public.challenge_entries e on e.id = b.entry_id
    cross join lateral (select count(*) n, max(v.created_at) last_at from public.challenge_day_votes v where v.day_id = b.day_id and v.stage = 1 and v.entry_id = b.entry_id) v1
    cross join lateral (select count(*) n, max(v.created_at) last_at from public.challenge_day_votes v where v.day_id = b.day_id and v.stage = 2 and v.entry_id = b.entry_id) v2
   where b.day_id = p_day and (p_stage = 1 or b.entry_id in (d.final_a, d.final_b));
$$;

-- بتتنادى مع كل زيارة: الساعة 7 بتختار أعلى اتنين، والساعة 9 بتعلن البطل
create or replace function public.challenge_day_advance()
returns void
language plpgsql security definer set search_path = ''
as $$
declare d public.challenge_days%rowtype; f bigint[];
begin
  if not exists (select 1 from public.challenge_days where closed_at is null and ((final_a is null and cut_at <= now()) or ends_at <= now())) then return; end if;
  for d in select * from public.challenge_days where closed_at is null and cut_at <= now() order by starts_at for update loop
    if d.final_a is null then
      select array_agg(r.entry_id order by r.place) into f from public.challenge_day_rank(d.id, 1) r where r.place <= 2;
      update public.challenge_days set final_a = f[1], final_b = f[2] where id = d.id;
    end if;
    if d.ends_at <= now() then
      update public.challenge_days
         set closed_at = now(),
             winner_id = case when exists (select 1 from public.challenge_day_votes v where v.day_id = d.id)
                              then (select r.entry_id from public.challenge_day_rank(d.id, 2) r where r.place = 1) end
       where id = d.id;
      update public.challenge_day_votes set net = null, dev = null where day_id = d.id and net is not null; -- مابقاش ليهم لازمة
    end if;
  end loop;
end;
$$;

-- ===== 3) اللي الصفحات بتعرضه =====
create or replace function public.challenge_bike_json(e public.challenge_entries)
returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object('id', e.id, 'ref', e.ref, 'model', e.model, 'year', e.year, 'about', e.about, 'photo', e.photo_url, 'code', e.bike_code, 'out', e.status = 'removed');
$$;

create or replace function public.challenge_day_json(p_day bigint)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', d.id, 'starts', d.starts_at, 'cut', d.cut_at, 'ends', d.ends_at, 'a', d.final_a, 'b', d.final_b, 'winner', d.winner_id,
    'bikes', (select jsonb_agg(public.challenge_bike_json(e) || jsonb_build_object(
                'v1', (select count(*) from public.challenge_day_votes v where v.day_id = d.id and v.stage = 1 and v.entry_id = e.id),
                'v2', (select count(*) from public.challenge_day_votes v where v.day_id = d.id and v.stage = 2 and v.entry_id = e.id)) order by b.slot)
              from public.challenge_day_bikes b join public.challenge_entries e on e.id = b.entry_id where b.day_id = d.id))
    from public.challenge_days d where d.id = p_day;
$$;

-- كل الأبطال بالتاريخ: اليومي + نهائيات النظام القديم. v = أصوات البطل في النهائي، vs = أصوات اللي قصاده
create or replace function public.challenge_champs(p_since timestamptz default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.challenge_advance();
  perform public.challenge_day_advance();
  return coalesce((select jsonb_agg(public.challenge_bike_json(e) || jsonb_build_object('since', w.at, 'v', w.v, 'vs', w.vs) order by w.at desc) from (
      select d.winner_id as id, d.ends_at as at,
             (select count(*) from public.challenge_day_votes v where v.day_id = d.id and v.stage = 2 and v.entry_id = d.winner_id) as v,
             (select count(*) from public.challenge_day_votes v where v.day_id = d.id and v.stage = 2 and v.entry_id <> d.winner_id) as vs
        from public.challenge_days d where d.winner_id is not null
      union all
      select m.winner_id, m.ends_at,
             (select count(*) from public.challenge_votes v where v.match_id = m.id and v.entry_id = m.winner_id),
             (select count(*) from public.challenge_votes v where v.match_id = m.id and v.entry_id <> m.winner_id)
        from public.challenge_matches m where m.slot = 7 and m.winner_id is not null
    ) w join public.challenge_entries e on e.id = w.id
   where e.status = 'approved' and (p_since is null or w.at > p_since)), '[]'::jsonb);
end;
$$;

create or replace function public.challenge_day_state()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.challenge_day_advance();
  return jsonb_build_object('now', now(),
    'day',  (select public.challenge_day_json(d.id) from public.challenge_days d where d.starts_at <= now() and now() < d.ends_at order by d.starts_at desc limit 1),
    'last', (select public.challenge_day_json(d.id) from public.challenge_days d where d.ends_at <= now() order by d.starts_at desc limit 1),
    'next', coalesce((select jsonb_agg(public.challenge_day_json(d.id) order by d.starts_at) from (select * from public.challenge_days where starts_at > now() order by starts_at limit 14) d), '[]'::jsonb),
    'champs', public.challenge_champs(now() - interval '2 days'));                  -- متثبتين فوق في الموقع يومين
end;
$$;

-- ===== 4) الصوت (السيرفر بس) =====
create or replace function public.challenge_day_vote(p_day bigint, p_stage int, p_entry bigint, p_voter text, p_net text, p_dev text, p_net_max int, p_dev_max int)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare d public.challenge_days%rowtype; st int; mine bigint; allv bigint; fresh boolean := false;
begin
  perform public.challenge_day_advance();
  select * into d from public.challenge_days where id = p_day for share;            -- النتيجة مش بتتحسب وفيه صوت داخل
  if not found or p_stage not in (1, 2) then raise exception 'bad_round'; end if;
  select v.entry_id into mine from public.challenge_day_votes v where v.day_id = p_day and v.stage = p_stage and v.voter = p_voter;
  if mine is null then
    st := case when now() < d.starts_at then 0 when now() < d.cut_at then 1 when now() < d.ends_at then 2 else 3 end;
    if st = 0 then raise exception 'not_started'; end if;
    if st <> p_stage or d.closed_at is not null or (p_stage = 1 and d.final_a is not null) then raise exception 'round_over'; end if;
    if not exists (select 1 from public.challenge_day_bikes b join public.challenge_entries e on e.id = b.entry_id
                    where b.day_id = p_day and b.entry_id = p_entry and e.status = 'approved' and (p_stage = 1 or p_entry in (d.final_a, d.final_b))) then raise exception 'bad_bike'; end if;
    perform pg_advisory_xact_lock(hashtextextended(p_net, 778002));                 -- أصوات كتير في نفس اللحظة من نفس النت مش بتعدّي الحد
    -- الحد بيكبر مع الزحمة (خُمس الأصوات للنت الواحد، وواحد من 20 لنفس النت ونفس المتصفح): شبكات الموبايل بتدّي نفس العنوان لناس كتير
    select count(*) into allv from public.challenge_day_votes v where v.day_id = p_day and v.stage = p_stage;
    if (select count(*) from public.challenge_day_votes v where v.day_id = p_day and v.stage = p_stage and v.net = p_net) >= greatest(p_net_max, allv / 5)
       or (select count(*) from public.challenge_day_votes v where v.day_id = p_day and v.stage = p_stage and v.net = p_net and v.dev = p_dev) >= greatest(p_dev_max, allv / 20) then raise exception 'net_limit'; end if;
    insert into public.challenge_day_votes (day_id, stage, entry_id, voter, net, dev) values (p_day, p_stage, p_entry, p_voter, p_net, p_dev) on conflict do nothing;
    fresh := found;
    select v.entry_id into mine from public.challenge_day_votes v where v.day_id = p_day and v.stage = p_stage and v.voter = p_voter;
  end if;
  return jsonb_build_object('fresh', fresh, 'mine', mine, 'stage', p_stage,
    'votes', (select jsonb_object_agg(b.entry_id, (select count(*) from public.challenge_day_votes v where v.day_id = p_day and v.stage = p_stage and v.entry_id = b.entry_id))
                from public.challenge_day_bikes b where b.day_id = p_day));
end;
$$;

-- ===== 5) الأدمن (السيرفر بس) =====
-- الـ8 بتوع يوم: الجولة بتبدأ p_date الساعة 9 بالليل بتوقيت القاهرة (الصيفي محسوب). قايمة فاضية = اليوم يتلغي. لحد ما تبدأ بس
create or replace function public.challenge_day_set(p_date date, p_entries bigint[])
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare st timestamptz := (p_date + time '21:00') at time zone 'Africa/Cairo'; did bigint; n int := coalesce(cardinality(p_entries), 0);
begin
  perform pg_advisory_xact_lock(778001);
  if p_date is null or st <= now() then raise exception 'day_started'; end if;
  if n > 0 and (n <> 8 or (select count(*) from public.challenge_entries e where e.id = any (p_entries) and e.status = 'approved') <> 8) then raise exception 'need_eight'; end if;
  if n > 0 and exists (select 1 from public.challenge_matches m where m.ends_at > st) then raise exception 'cup_running'; end if;
  select id into did from public.challenge_days where starts_at = st for update;
  if n = 0 then delete from public.challenge_days where id = did; return null; end if;
  if did is null then
    insert into public.challenge_days (starts_at, cut_at, ends_at)
    values (st, (p_date + 1 + time '19:00') at time zone 'Africa/Cairo', (p_date + 1 + time '21:00') at time zone 'Africa/Cairo') returning id into did;
  end if;
  delete from public.challenge_day_bikes where day_id = did;
  insert into public.challenge_day_bikes (day_id, entry_id, slot) select did, x.id, x.i from unnest(p_entries) with ordinality as x (id, i);
  return did;
end;
$$;

-- للأدمن: الجولات القريبة + كل بايك لعب آخر مرة إمتى + مين لسه في الدور + من كام نت مختلف جت الأصوات (لو الرقم قليل قوي، فيه حد بيعيد)
create or replace function public.challenge_day_admin()
returns jsonb
language sql security definer set search_path = ''
as $$
  select jsonb_build_object(
    'played', coalesce((select jsonb_object_agg(x.k, x.at) from (
        select case when e.bike_code is null then 'e' || e.id else e.bike_code::text end as k, max(d.starts_at) as at
          from public.challenge_day_bikes b join public.challenge_days d on d.id = b.day_id join public.challenge_entries e on e.id = b.entry_id group by 1) x), '{}'::jsonb),
    'line', coalesce((select jsonb_agg(public.challenge_bike_json(e) order by e.ref) from public.challenge_entries e
        where e.status = 'approved' and e.notion_id is not null
          and not exists (select 1 from public.challenge_matches m where e.id in (m.a_id, m.b_id))
          and not exists (select 1 from public.challenge_day_bikes b where b.entry_id = e.id)), '[]'::jsonb),
    'nets', coalesce((select jsonb_object_agg(x.entry_id, x.n) from (
        select v.entry_id, count(distinct v.net) as n from public.challenge_day_votes v join public.challenge_days d on d.id = v.day_id
         where d.closed_at is null and v.stage = case when now() < d.cut_at then 1 else 2 end group by 1) x), '{}'::jsonb));
$$;

revoke execute on function public.challenge_day_rank(bigint, int), public.challenge_day_advance(), public.challenge_bike_json(public.challenge_entries), public.challenge_day_json(bigint),
  public.challenge_champs(timestamptz), public.challenge_day_state(), public.challenge_day_vote(bigint, int, bigint, text, text, text, int, int),
  public.challenge_day_set(date, bigint[]), public.challenge_day_admin() from public, anon, authenticated;
grant execute on function public.challenge_champs(timestamptz), public.challenge_day_state(), public.challenge_day_vote(bigint, int, bigint, text, text, text, int, int),
  public.challenge_day_set(date, bigint[]), public.challenge_day_admin() to service_role;

-- ===== 6) النقل من النظام القديم (مرة واحدة) =====
-- القرعة القديمة وقفت: النسخة القديمة من الموقع كانت بتعملها لوحدها
create or replace function public.challenge_draw(p_start timestamptz, p_entries bigint[])
returns bigint
language plpgsql security definer set search_path = ''
as $$ begin raise exception 'moved_daily'; end; $$;
revoke execute on function public.challenge_draw(timestamptz, bigint[]) from public, anon, authenticated;
grant execute on function public.challenge_draw(timestamptz, bigint[]) to service_role;

do $$
declare d0 date := date '2027-01-01'; st timestamptz := (d0 + time '21:00') at time zone 'Africa/Cairo'; ids bigint[];
begin
  if exists (select 1 from public.challenge_days) then return; end if;              -- اشتغل قبل كده
  if now() >= st then raise exception 'الميعاد عدّى (الجمعة 9 بالليل). متكملش، وابعت الرسالة دي لكلود.'; end if;
  -- اللي قرعتهم اتعملت الأول، وبعدهم الدور بترتيب التسجيل
  select array_agg(e.id order by (m.id is null), e.ref) into ids
    from public.challenge_entries e
    left join public.challenge_matches m on e.id in (m.a_id, m.b_id) and m.week_id in (select w.id from public.challenge_weeks w where w.starts_at >= st)
   where e.status = 'approved' and e.notion_id is not null
     and not exists (select 1 from public.challenge_matches o join public.challenge_weeks w on w.id = o.week_id where e.id in (o.a_id, o.b_id) and w.starts_at < st);
  delete from public.challenge_weeks where starts_at >= st;                         -- تحديات لسه ما بدأتش، ومفيهاش ولا صوت
  for i in 0 .. coalesce(cardinality(ids), 0) / 8 - 1 loop
    perform public.challenge_day_set(d0 + i, ids[8 * i + 1 : 8 * i + 8]);
  end loop;
end;
$$;

-- الفحص: لازم يطلع  daily | true | 3 | 2027-01-01 21:00:00
select 'daily' as tbl, (select count(*) = 3 from information_schema.tables where table_schema = 'public' and table_name in ('challenge_days', 'challenge_day_bikes', 'challenge_day_votes')) as ok,
       (select count(*) from public.challenge_days) as days, (select min(starts_at) at time zone 'Africa/Cairo' from public.challenge_days) as first_day;
