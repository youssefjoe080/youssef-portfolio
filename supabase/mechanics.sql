-- «عايز مكانيكي»: دليل ميكانيكية الموتوسيكلات + اشتراك الميكانيكي (100 ج/شهر) + تقييم الزباين.
-- شغّله مرة واحدة من Supabase → SQL Editor → New query → Run (من غير ترجمة الصفحة). آمن يتشغل أكتر من مرة.
-- لازم يكون supabase/subscription_requests.sql اتشغّل قبله (مكان subscription-proofs لصور التحويل).
--
-- الأمان:
--   - mechanics و mechanic_requests مقفولين تمامًا على المتصفح. الموقع بيعرض الميكانيكية النشطين بس من السيرفر.
--   - البروفايل بيظهر بس لو subscription_until النهارده أو بعده (بتوقيت القاهرة). لو انتهى بيختفي من غير ما يتمسح.
--   - طلب «ضيف ورشتك» بيتسجل من السيرفر (/api/mech)، والموافقة/الرفض/التجديد من /admin/mechanics بس.
--   - التقييم: لازم الزبون يدخل بحساب جوجل. تقييم واحد لكل حساب لكل ميكانيكي (يقدر يعدّله أو يمسحه)،
--     ولميكانيكي نشط بس. الزبون يشوف تقييمه هو بس من المتصفح؛ التقييمات المنشورة بتتعرض من السيرفر.

-- ===== 1) الميكانيكية =====
create table if not exists public.mechanics (
  id                 bigint generated always as identity primary key,
  name               text not null check (char_length(name) between 2 and 60),
  area               text check (area is null or char_length(area) <= 120),          -- العنوان أو علامة مميزة
  district           text not null check (char_length(district) between 2 and 60),   -- الحي / المنطقة
  governorate        text not null check (char_length(governorate) between 2 and 40),
  phone              text not null unique check (phone ~ '^0[0-9]{9,10}$'),
  photo_url          text check (photo_url is null or char_length(photo_url) <= 500),
  specialty          text[] not null check (cardinality(specialty) between 1 and 5
                       and specialty <@ array['japanese', 'chinese', 'racing', 'scooter', 'general']::text[]),
  type               text not null check (type in ('shop', 'mobile')),
  maps_url           text check (maps_url is null or char_length(maps_url) <= 500),
  rating             numeric(2,1),                    -- متوسط تقييم الزباين (بيتحدّث لوحده)
  notes              text check (notes is null or char_length(notes) <= 500),  -- ملاحظات الأدمن (مش بتظهر للناس)
  is_verified        boolean not null default false,  -- YJ اتأكد من الورشة بنفسه
  subscription_until date,
  created_at         timestamptz not null default now()
);
create index if not exists mechanics_active_idx on public.mechanics (subscription_until);
alter table public.mechanics enable row level security;
revoke all on public.mechanics from anon, authenticated;
grant select, insert, update on public.mechanics to service_role;

-- ===== 2) طلبات «ضيف ورشتك» =====
create table if not exists public.mechanic_requests (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 2 and 60),
  area        text check (area is null or char_length(area) <= 120),
  district    text not null check (char_length(district) between 2 and 60),
  governorate text not null check (char_length(governorate) between 2 and 40),
  phone       text not null check (phone ~ '^0[0-9]{9,10}$'),
  specialty   text[] not null check (cardinality(specialty) between 1 and 5
                and specialty <@ array['japanese', 'chinese', 'racing', 'scooter', 'general']::text[]),
  type        text not null check (type in ('shop', 'mobile')),
  maps_url    text check (maps_url is null or char_length(maps_url) <= 500),
  photo_path  text check (photo_path is null or photo_path ~ '^pending/[0-9a-f-]{36}\.jpg$'),
  txn_ref     text not null check (char_length(txn_ref) between 4 and 40),
  proof_path  text not null unique check (proof_path ~ '^mech/[0-9a-f-]{36}\.(jpg|pdf)$'),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz,
  note        text check (note is null or char_length(note) <= 300),
  mechanic_id bigint references public.mechanics (id) on delete set null
);
create index if not exists mechanic_requests_status_idx on public.mechanic_requests (status, created_at desc);
create index if not exists mechanic_requests_phone_idx on public.mechanic_requests (phone);
alter table public.mechanic_requests enable row level security;
revoke all on public.mechanic_requests from anon, authenticated;
grant select, insert, update on public.mechanic_requests to service_role;

-- ===== 3) تقييم الزباين =====
create table if not exists public.mechanic_reviews (
  id            bigint generated always as identity primary key,
  mechanic_id   bigint not null references public.mechanics (id) on delete cascade,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reviewer_name text not null check (char_length(reviewer_name) between 1 and 40),
  stars         smallint not null check (stars between 1 and 5),
  comment       text check (comment is null or char_length(comment) <= 300),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (mechanic_id, user_id)
);
create index if not exists mechanic_reviews_mech_idx on public.mechanic_reviews (mechanic_id, created_at desc);
alter table public.mechanic_reviews enable row level security;

-- الميكانيكي نشط؟ (النهارده بتوقيت القاهرة)
create or replace function public.mechanic_is_active(p_id bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.mechanics
                  where id = p_id and subscription_until >= (now() at time zone 'Africa/Cairo')::date);
$$;
revoke execute on function public.mechanic_is_active(bigint) from public, anon;
grant execute on function public.mechanic_is_active(bigint) to authenticated, service_role;

revoke all on public.mechanic_reviews from anon, authenticated;
grant select, delete on public.mechanic_reviews to authenticated;
grant insert (mechanic_id, reviewer_name, stars, comment) on public.mechanic_reviews to authenticated;
grant update (reviewer_name, stars, comment, updated_at) on public.mechanic_reviews to authenticated;
grant select, insert, update, delete on public.mechanic_reviews to service_role;

drop policy if exists "reviews: read own"   on public.mechanic_reviews;
drop policy if exists "reviews: insert own" on public.mechanic_reviews;
drop policy if exists "reviews: update own" on public.mechanic_reviews;
drop policy if exists "reviews: delete own" on public.mechanic_reviews;
create policy "reviews: read own" on public.mechanic_reviews for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "reviews: insert own" on public.mechanic_reviews for insert to authenticated
  with check ((select auth.uid()) = user_id and public.mechanic_is_active(mechanic_id));
create policy "reviews: update own" on public.mechanic_reviews for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and public.mechanic_is_active(mechanic_id));
create policy "reviews: delete own" on public.mechanic_reviews for delete to authenticated
  using ((select auth.uid()) = user_id);

-- متوسط التقييم بيتحدّث لوحده في mechanics.rating
create or replace function public.mechanic_rating_sync()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare mid bigint := coalesce(new.mechanic_id, old.mechanic_id);
begin
  update public.mechanics
     set rating = (select round(avg(stars)::numeric, 1) from public.mechanic_reviews where mechanic_id = mid)
   where id = mid;
  return null;
end;
$$;
drop trigger if exists mechanic_rating_sync on public.mechanic_reviews;
create trigger mechanic_rating_sync after insert or update or delete on public.mechanic_reviews
  for each row execute function public.mechanic_rating_sync();
revoke execute on function public.mechanic_rating_sync() from public, anon, authenticated;

-- ===== 4) أماكن الملفات =====
-- صور الميكانيكية: عامة (بتظهر في الموقع). صور التحويل: في subscription-proofs الخاص تحت mech/
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mechanic-photos', 'mechanic-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ===== 5) فنكشنز السيرفر (service_role بس) =====
-- الميكانيكية النشطين للعرض (من غير notes) + عدد التقييمات
create or replace function public.mechanics_public(p_id bigint default null)
returns table (
  id bigint, name text, area text, district text, governorate text, phone text, photo_url text,
  specialty text[], type text, maps_url text, rating numeric, reviews int, is_verified boolean,
  subscription_until date, created_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.name, m.area, m.district, m.governorate, m.phone, m.photo_url, m.specialty, m.type, m.maps_url,
         m.rating, (select count(*)::int from public.mechanic_reviews r where r.mechanic_id = m.id), m.is_verified,
         m.subscription_until, m.created_at
    from public.mechanics m
   where m.subscription_until >= (now() at time zone 'Africa/Cairo')::date
     and (p_id is null or m.id = p_id)
   order by m.is_verified desc, m.rating desc nulls last, m.created_at desc;
$$;

-- تقييمات ميكانيكي للعرض: الاسم الأول بس
create or replace function public.mechanic_reviews_public(p_id bigint, p_limit int default 30)
returns table (id bigint, name text, stars smallint, comment text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select r.id, split_part(trim(r.reviewer_name), ' ', 1), r.stars, r.comment, r.created_at
    from public.mechanic_reviews r
   where r.mechanic_id = p_id and public.mechanic_is_active(p_id)
   order by r.updated_at desc
   limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;

-- موافقة: لو الرقم ليه بروفايل قبل كده → تحديث البيانات + تجديد (+30 يوم على آخر يوم أو من النهارده).
--         لو جديد → بروفايل جديد مشترك لحد النهارده + 30 يوم.
create or replace function public.approve_mechanic_request(p_id bigint, p_photo_url text default null, p_verified boolean default null, p_note text default null)
returns table (mechanic_id bigint, subscription_until date, renewed boolean)
language plpgsql security definer set search_path = ''
as $$
declare
  r     public.mechanic_requests%rowtype;
  today date := (now() at time zone 'Africa/Cairo')::date;
  mid   bigint;
  until date;
  old   boolean := false;
begin
  select * into r from public.mechanic_requests where id = p_id for update;
  if not found then raise exception 'request_not_found'; end if;
  if r.status <> 'pending' then raise exception 'request_not_pending'; end if;

  select m.id into mid from public.mechanics m where m.phone = r.phone for update;
  if mid is not null then
    old := true;
    update public.mechanics m
       set name = r.name, area = r.area, district = r.district, governorate = r.governorate,
           specialty = r.specialty, type = r.type, maps_url = r.maps_url,
           photo_url = coalesce(p_photo_url, m.photo_url),
           is_verified = coalesce(p_verified, m.is_verified),
           subscription_until = greatest(coalesce(m.subscription_until, today), today) + 30
     where m.id = mid
    returning m.subscription_until into until;
  else
    insert into public.mechanics (name, area, district, governorate, phone, photo_url, specialty, type, maps_url, is_verified, subscription_until)
    values (r.name, r.area, r.district, r.governorate, r.phone, p_photo_url, r.specialty, r.type, r.maps_url, coalesce(p_verified, false), today + 30)
    returning id, mechanics.subscription_until into mid, until;
  end if;

  update public.mechanic_requests
     set status = 'approved', reviewed_at = now(), mechanic_id = mid, note = nullif(left(trim(coalesce(p_note, '')), 300), '')
   where id = p_id;
  return query select mid, until, old;
end;
$$;

create or replace function public.reject_mechanic_request(p_id bigint, p_note text default null)
returns text
language plpgsql security definer set search_path = ''
as $$
declare ph text;
begin
  update public.mechanic_requests
     set status = 'rejected', reviewed_at = now(), note = nullif(left(trim(coalesce(p_note, '')), 300), '')
   where id = p_id and status = 'pending'
  returning photo_path into ph;
  if not found then raise exception 'request_not_pending'; end if;
  return ph; -- السيرفر بيمسح الصورة المعلّقة
end;
$$;

-- تجديد يدوي (+30 يوم) أو إيقاف (البروفايل يختفي من غير ما يتمسح)
create or replace function public.renew_mechanic(p_id bigint, p_days int default 30)
returns date
language plpgsql security definer set search_path = ''
as $$
declare today date := (now() at time zone 'Africa/Cairo')::date; until date;
begin
  if p_days is null or p_days < 1 or p_days > 366 then raise exception 'bad_days'; end if;
  update public.mechanics m set subscription_until = greatest(coalesce(m.subscription_until, today), today) + p_days
   where m.id = p_id returning m.subscription_until into until;
  if until is null then raise exception 'mechanic_not_found'; end if;
  return until;
end;
$$;

create or replace function public.stop_mechanic(p_id bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.mechanics set subscription_until = (now() at time zone 'Africa/Cairo')::date - 1 where id = p_id;
  if not found then raise exception 'mechanic_not_found'; end if;
end;
$$;

revoke execute on function public.mechanics_public(bigint) from public, anon, authenticated;
revoke execute on function public.mechanic_reviews_public(bigint, int) from public, anon, authenticated;
revoke execute on function public.approve_mechanic_request(bigint, text, boolean, text) from public, anon, authenticated;
revoke execute on function public.reject_mechanic_request(bigint, text) from public, anon, authenticated;
revoke execute on function public.renew_mechanic(bigint, int) from public, anon, authenticated;
revoke execute on function public.stop_mechanic(bigint) from public, anon, authenticated;
grant execute on function public.mechanics_public(bigint) to service_role;
grant execute on function public.mechanic_reviews_public(bigint, int) to service_role;
grant execute on function public.approve_mechanic_request(bigint, text, boolean, text) to service_role;
grant execute on function public.reject_mechanic_request(bigint, text) to service_role;
grant execute on function public.renew_mechanic(bigint, int) to service_role;
grant execute on function public.stop_mechanic(bigint) to service_role;

-- ===== 6) فحص: لازم 3 جداول rls_on = true، و mechanic-photos عام =====
select relname, relrowsecurity as rls_on from pg_class
 where oid in ('public.mechanics'::regclass, 'public.mechanic_requests'::regclass, 'public.mechanic_reviews'::regclass);
select id, public from storage.buckets where id = 'mechanic-photos';
