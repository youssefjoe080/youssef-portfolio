-- «تحدي YJ» (/challenge): 8 بايكات في 3 أيام، والناس بتصوّت.
--   يوم 1: ربع النهائي (4 ماتشات مع بعض). يوم 2: نص النهائي (ماتشين مع بعض). يوم 3: النهائي. كل ماتش 24 ساعة.
--   المواعيد (كل جمعة وكل تلات 9 بالليل) والقرعة اللي بتتعمل لوحدها: في السيرفر (api/_lib/challenge.js).
-- شغّله مرة واحدة من Supabase → SQL Editor → New query → Run (من غير ترجمة الصفحة). آمن يتشغل أكتر من مرة، ومش بيمسح حاجة.
--
-- بيانات المشتركين (الاسم والرقم والصورة) في نوشن. هنا بس اللي بيظهر للناس، والجدول، والأصوات.
-- لما «الموقع» في نوشن يبقى «منشور»، البايك بينزل هنا لوحده (challenge_sync).
--
-- الأمان:
--   - كل الجداول مقفولة على المتصفح.
--   - صوت جوجل: لازم حساب جوجل حقيقي، وصوت واحد لكل حساب في كل ماتش، وفي وقت الماتش بس. الحماية هنا مش في الصفحة.
--   - صوت الواتساب: يوسف بيسجّله من الأدمن، ورقم واحد = صوت واحد في كل ماتش.
--   - الكسبان بيتحسب من هنا لوحده أول ما الـ24 ساعة تخلص. التعادل: اللي وصل للرقم الأول يكسب.

-- ===== 1) الجداول =====
create table if not exists public.challenge_entries (
  id         bigint generated always as identity primary key,
  notion_id  text unique check (notion_id is null or notion_id ~ '^[0-9a-f]{32}$'), -- صف المشترك في نوشن
  ref        integer not null check (ref > 0),                               -- كود البايك (في نوشن أو على الموقع)
  bike_code  integer check (bike_code is null or bike_code > 0),              -- بايك معروض للبيع، يوسف ضافه من الأدمن
  name       text not null check (char_length(name) between 2 and 40),      -- الاسم الأول بس
  model      text not null check (char_length(model) between 2 and 60),
  year       smallint check (year is null or year between 1950 and 2100),
  about      text check (about is null or char_length(about) <= 120),
  photo_url  text not null check (char_length(photo_url) <= 300),
  status     text not null default 'approved' check (status in ('approved', 'removed')),
  created_at timestamptz not null default now(),
  check (notion_id is not null or bike_code is not null)
);
create index if not exists challenge_entries_status_idx on public.challenge_entries (status, created_at);

-- كل صف = تحدي واحد (3 أيام)
create table if not exists public.challenge_weeks (
  id         bigint generated always as identity primary key,
  starts_at  timestamptz not null unique,
  created_at timestamptz not null default now()
);

-- slot: 1-4 ربع النهائي، 5-6 نص النهائي، 7 النهائي
create table if not exists public.challenge_matches (
  id        bigint generated always as identity primary key,
  week_id   bigint not null references public.challenge_weeks (id) on delete cascade,
  slot      smallint not null check (slot between 1 and 7),
  a_id      bigint references public.challenge_entries (id),
  b_id      bigint references public.challenge_entries (id),
  starts_at timestamptz not null,
  ends_at   timestamptz not null check (ends_at > starts_at),
  winner_id bigint references public.challenge_entries (id),
  unique (week_id, slot)
);

create table if not exists public.challenge_votes (
  id         bigint generated always as identity primary key,
  match_id   bigint not null references public.challenge_matches (id) on delete cascade,
  entry_id   bigint not null references public.challenge_entries (id),
  user_id    uuid references auth.users (id) on delete set null,
  phone      text check (phone is null or phone ~ '^01[0125][0-9]{8}$'),
  via        text not null check (via in ('google', 'whatsapp')),
  created_at timestamptz not null default now(),
  unique (match_id, user_id),
  unique (match_id, phone)
);
create index if not exists challenge_votes_count_idx on public.challenge_votes (match_id, entry_id, created_at);

alter table public.challenge_entries enable row level security;
alter table public.challenge_weeks   enable row level security;
alter table public.challenge_matches enable row level security;
alter table public.challenge_votes   enable row level security;
revoke all on public.challenge_entries, public.challenge_weeks, public.challenge_matches, public.challenge_votes from anon, authenticated;
grant select, insert, update on public.challenge_entries to service_role;
grant select on public.challenge_weeks, public.challenge_matches, public.challenge_votes to service_role;

-- ===== 2) الكسبان + مين يطلع للدور الجاي =====
create or replace function public.challenge_winner(p_match bigint)
returns bigint
language sql stable security definer set search_path = ''
as $$
  select case
           when ea.status = 'removed' and eb.status <> 'removed' then m.b_id   -- انسحاب
           when eb.status = 'removed' and ea.status <> 'removed' then m.a_id
           when va.n > vb.n then m.a_id
           when vb.n > va.n then m.b_id
           when va.n > 0 and vb.last_at < va.last_at then m.b_id               -- تعادل: اللي وصل للرقم الأول
           else m.a_id
         end
    from public.challenge_matches m
    join public.challenge_entries ea on ea.id = m.a_id
    join public.challenge_entries eb on eb.id = m.b_id
    cross join lateral (select count(*) n, max(v.created_at) last_at from public.challenge_votes v where v.match_id = m.id and v.entry_id = m.a_id) va
    cross join lateral (select count(*) n, max(v.created_at) last_at from public.challenge_votes v where v.match_id = m.id and v.entry_id = m.b_id) vb
   where m.id = p_match;
$$;

create or replace function public.challenge_advance()
returns void
language plpgsql security definer set search_path = ''
as $$
declare m record; w bigint;
begin
  if not exists (select 1 from public.challenge_matches where winner_id is null and ends_at <= now() and a_id is not null and b_id is not null) then return; end if;
  perform pg_advisory_xact_lock(778001);
  for m in select * from public.challenge_matches
            where winner_id is null and ends_at <= now() order by ends_at, slot
  loop
    select a_id, b_id into m.a_id, m.b_id from public.challenge_matches where id = m.id; -- ممكن يكون اتملى في اللفة دي
    continue when m.a_id is null or m.b_id is null;
    w := public.challenge_winner(m.id);
    update public.challenge_matches set winner_id = w where id = m.id;
    if m.slot <= 6 then
      update public.challenge_matches n
         set a_id = case when m.slot in (1, 3, 5) then w else n.a_id end,
             b_id = case when m.slot in (2, 4, 6) then w else n.b_id end
       where n.week_id = m.week_id
         and n.slot = case when m.slot <= 2 then 5 when m.slot <= 4 then 6 else 7 end;
    end if;
  end loop;
end;
$$;

-- ===== 3) اللي الصفحة بتعرضه (من غير أي رقم موبايل) =====
create or replace function public.challenge_state()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare wk public.challenge_weeks%rowtype; ms jsonb; es jsonb; pool jsonb; champ jsonb; nxt jsonb; joined int;
begin
  perform public.challenge_advance();
  -- التحدي الشغال أو الجاي، ولو مفيش: آخر تحدي خلص (لحد أسبوع بعده، علشان الجدول والكسبان يبانوا)
  select w.* into wk from public.challenge_weeks w join public.challenge_matches f on f.week_id = w.id and f.slot = 7
   where f.ends_at > now() order by w.starts_at limit 1;
  if wk.id is null then
    select w.* into wk from public.challenge_weeks w join public.challenge_matches f on f.week_id = w.id and f.slot = 7
     where f.ends_at > now() - interval '7 days' order by w.starts_at desc limit 1;
  end if;
  if wk.id is not null then
    select jsonb_agg(jsonb_build_object('id', m.id, 'slot', m.slot, 'a', m.a_id, 'b', m.b_id, 'starts', m.starts_at, 'ends', m.ends_at, 'winner', m.winner_id,
             'va', (select count(*) from public.challenge_votes v where v.match_id = m.id and v.entry_id = m.a_id),
             'vb', (select count(*) from public.challenge_votes v where v.match_id = m.id and v.entry_id = m.b_id)) order by m.slot)
      into ms from public.challenge_matches m where m.week_id = wk.id;
    select jsonb_agg(distinct jsonb_build_object('id', e.id, 'name', e.name, 'model', e.model, 'year', e.year, 'about', e.about,
             'ref', e.ref, 'photo', e.photo_url, 'code', e.bike_code, 'out', e.status = 'removed'))
      into es from public.challenge_entries e
      join public.challenge_matches m on m.week_id = wk.id and m.slot <= 4 and e.id in (m.a_id, m.b_id);
  end if;
  -- التحديات اللي بعده وقرعتها اتعملت
  select jsonb_agg(jsonb_build_object('id', w.id, 'starts', w.starts_at, 'entries',
           (select jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'model', e.model, 'year', e.year, 'about', e.about,
                     'ref', e.ref, 'photo', e.photo_url, 'code', e.bike_code, 'out', e.status = 'removed') order by m.slot, e.id <> m.a_id)
              from public.challenge_matches m join public.challenge_entries e on e.id in (m.a_id, m.b_id) where m.week_id = w.id and m.slot <= 4)) order by w.starts_at)
    into nxt from public.challenge_weeks w where w.starts_at > now() and w.id <> wk.id;
  -- اللي اتقبلوا ولسه مالعبوش (للتحدي الجاي)، بترتيب دخولهم
  select jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'model', e.model, 'year', e.year, 'about', e.about,
           'ref', e.ref, 'photo', e.photo_url, 'code', e.bike_code) order by e.created_at, e.id)
    into pool from public.challenge_entries e
   where e.status = 'approved' and not exists (select 1 from public.challenge_matches m where e.id in (m.a_id, m.b_id));
  -- آخر بطل
  select jsonb_build_object('id', e.id, 'name', e.name, 'model', e.model, 'year', e.year, 'ref', e.ref,
           'photo', e.photo_url, 'code', e.bike_code, 'since', m.ends_at)
    into champ from public.challenge_matches m join public.challenge_entries e on e.id = m.winner_id
   where m.slot = 7 and e.status = 'approved' order by m.ends_at desc limit 1;
  select count(*) into joined from public.challenge_entries e
   where e.status = 'approved' and not exists (select 1 from public.challenge_matches m where e.id in (m.a_id, m.b_id));
  return jsonb_build_object('now', now(), 'joined', joined, 'champ', champ, 'pool', coalesce(pool, '[]'::jsonb), 'next', coalesce(nxt, '[]'::jsonb),
    'busy', (select max(ends_at) from public.challenge_matches), -- المواعيد الفاضية بتبدأ من هنا
    'week', case when wk.id is null then null else jsonb_build_object('id', wk.id, 'starts', wk.starts_at, 'matches', ms, 'entries', es) end);
end;
$$;

-- نوشن ← هنا: القايمة دي كل بايكات التحدي «المنشورة» دلوقتي. الجديد بيدخل، واللي اتعدّل بيتعدّل، واللي اتشال من نوشن بيخرج
create or replace function public.challenge_sync(p_rows jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'bad_rows'; end if;
  insert into public.challenge_entries (notion_id, ref, name, model, year, about, photo_url)
  select r.notion_id, r.ref, r.name, r.model, r.year, r.about, r.photo
    from jsonb_to_recordset(p_rows) as r (notion_id text, ref int, name text, model text, year smallint, about text, photo text)
   where not exists (select 1 from public.challenge_entries e where e.notion_id = r.notion_id)
   order by r.ref
  on conflict do nothing;
  update public.challenge_entries e
     set name = r.name, model = r.model, year = r.year, about = r.about, photo_url = r.photo, status = 'approved'
    from jsonb_to_recordset(p_rows) as r (notion_id text, ref int, name text, model text, year smallint, about text, photo text)
   where e.notion_id = r.notion_id
     and (e.name, e.model, e.year, e.about, e.photo_url, e.status) is distinct from (r.name, r.model, r.year, r.about, r.photo, 'approved');
  update public.challenge_entries e set status = 'removed'
   where e.notion_id is not null and e.status = 'approved'
     and not exists (select 1 from jsonb_array_elements(p_rows) x where x ->> 'notion_id' = e.notion_id);
  return public.challenge_state();
end;
$$;

-- ===== 4) التصويت بجوجل (المتصفح بينده الفنكشن دي بس) =====
create or replace function public.challenge_vote(p_match bigint, p_entry bigint)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid(); m public.challenge_matches%rowtype; mine bigint; fresh boolean := false;
begin
  if uid is null then raise exception 'login_required'; end if;
  if not exists (select 1 from auth.identities i where i.user_id = uid and i.provider = 'google') then raise exception 'google_required'; end if;
  select * into m from public.challenge_matches where id = p_match;
  if not found or p_entry is null or p_entry not in (coalesce(m.a_id, 0), coalesce(m.b_id, 0)) then raise exception 'bad_match'; end if;
  select v.entry_id into mine from public.challenge_votes v where v.match_id = p_match and v.user_id = uid;
  if mine is null then
    if now() < m.starts_at then raise exception 'not_started'; end if;
    if now() >= m.ends_at or m.winner_id is not null then raise exception 'match_over'; end if;
    insert into public.challenge_votes (match_id, entry_id, user_id, via) values (p_match, p_entry, uid, 'google') on conflict do nothing;
    fresh := found;
    select v.entry_id into mine from public.challenge_votes v where v.match_id = p_match and v.user_id = uid;
  end if;
  return jsonb_build_object('fresh', fresh, 'mine', mine,
    'va', (select count(*) from public.challenge_votes v where v.match_id = m.id and v.entry_id = m.a_id),
    'vb', (select count(*) from public.challenge_votes v where v.match_id = m.id and v.entry_id = m.b_id));
end;
$$;

-- أصواتي أنا بس: { "رقم الماتش": رقم البايك }
create or replace function public.challenge_my_votes()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(v.match_id, v.entry_id), '{}'::jsonb)
    from public.challenge_votes v join public.challenge_matches m on m.id = v.match_id
   where v.user_id = auth.uid() and m.ends_at > now() - interval '14 days';
$$;

-- ===== 5) الأدمن (السيرفر بس) =====
-- القرعة: 8 بايكات متوافق عليهم بترتيب عشوائي + جدول الـ7 ماتشات في 3 أيام (بتوقيت القاهرة، علشان التوقيت الصيفي)
create or replace function public.challenge_draw(p_start timestamptz, p_entries bigint[])
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare wid bigint; ids bigint[]; i int; d int; days timestamptz[];
begin
  perform pg_advisory_xact_lock(778001);
  if p_start is null or p_start <= now() then raise exception 'start_in_past'; end if;
  select array_agg(e.id order by random()) into ids from public.challenge_entries e
   where e.id = any (p_entries) and e.status = 'approved'
     and not exists (select 1 from public.challenge_matches m where e.id in (m.a_id, m.b_id));
  if coalesce(cardinality(ids), 0) <> 8 or cardinality(p_entries) <> 8 then raise exception 'need_eight'; end if;
  select array_agg(((p_start at time zone 'Africa/Cairo') + n * interval '1 day') at time zone 'Africa/Cairo' order by n) into days from generate_series(0, 3) n;
  if exists (select 1 from public.challenge_weeks w join public.challenge_matches f on f.week_id = w.id and f.slot = 7
              where w.starts_at < days[4] and p_start < f.ends_at) then raise exception 'week_overlap'; end if;
  insert into public.challenge_weeks (starts_at) values (p_start) returning id into wid;
  for i in 1..7 loop
    d := case when i <= 4 then 1 when i <= 6 then 2 else 3 end;
    insert into public.challenge_matches (week_id, slot, a_id, b_id, starts_at, ends_at)
    values (wid, i, case when i <= 4 then ids[2 * i - 1] end, case when i <= 4 then ids[2 * i] end,
            days[d], days[d + 1]);
  end loop;
  return wid;
end;
$$;

-- إلغاء القرعة قبل ما التحدي يبدأ بس (البايكات بترجع للقايمة)
create or replace function public.challenge_undraw(p_week bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.challenge_weeks where id = p_week and starts_at > now();
  if not found then raise exception 'week_started'; end if;
end;
$$;

-- صوت واتساب: 1 = اتسجّل، 0 = الرقم ده صوّت قبل كده في الماتش ده
create or replace function public.challenge_wa_vote(p_match bigint, p_entry bigint, p_phone text)
returns int
language plpgsql security definer set search_path = ''
as $$
declare m public.challenge_matches%rowtype;
begin
  select * into m from public.challenge_matches where id = p_match;
  if not found or p_entry is null or p_entry not in (coalesce(m.a_id, 0), coalesce(m.b_id, 0)) then raise exception 'bad_match'; end if;
  if now() < m.starts_at then raise exception 'not_started'; end if;
  if now() >= m.ends_at or m.winner_id is not null then raise exception 'match_over'; end if;
  insert into public.challenge_votes (match_id, entry_id, phone, via) values (p_match, p_entry, p_phone, 'whatsapp') on conflict do nothing;
  return case when found then 1 else 0 end;
end;
$$;

revoke execute on function public.challenge_winner(bigint), public.challenge_advance(), public.challenge_state(), public.challenge_sync(jsonb),
  public.challenge_vote(bigint, bigint), public.challenge_my_votes(), public.challenge_draw(timestamptz, bigint[]),
  public.challenge_undraw(bigint), public.challenge_wa_vote(bigint, bigint, text) from public, anon, authenticated;
grant execute on function public.challenge_state(), public.challenge_sync(jsonb), public.challenge_draw(timestamptz, bigint[]), public.challenge_undraw(bigint),
  public.challenge_wa_vote(bigint, bigint, text) to service_role;
grant execute on function public.challenge_vote(bigint, bigint), public.challenge_my_votes() to authenticated;

-- الفحص: لازم يطلع  challenge | true
select 'challenge' as tbl, count(*) = 4 as ok from information_schema.tables where table_schema = 'public'
   and table_name in ('challenge_entries', 'challenge_weeks', 'challenge_matches', 'challenge_votes');
