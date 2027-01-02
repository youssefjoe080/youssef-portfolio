-- طلبات اشتراك YJ: العميل بيبعت إيميله + رقم العملية + صورة التحويل من /subscribe،
-- ويوسف بيفعّل أو يرفض بدوسة من /admin/subscriptions.
-- شغّله مرة واحدة من Supabase → SQL Editor → New query → Run (من غير ترجمة الصفحة). آمن يتشغل أكتر من مرة.
-- لازم يكون supabase/subscriptions.sql اتشغّل قبله (جدول subscriptions).
--
-- الأمان:
--   - الجدول مقفول تمامًا على المتصفح (anon و authenticated): لا قراية ولا إضافة ولا تعديل.
--     الطلب بيتسجل من السيرفر (/api/sub-request) بعد ما يتأكد إن الإيميل ليه حساب.
--   - التفعيل والرفض من السيرفر بس (/api/admin-subs) بمفتاح service role + ADMIN_KEY.
--   - صور التحويل في مكان خاص (subscription-proofs). العميل بيرفع برابط رفع مؤقت من السيرفر،
--     ومحدش يقدر يفتحها غير صفحة الأدمن برابط مؤقت.

-- 1) الجدول
create table if not exists public.subscription_requests (
  id              bigint generated always as identity primary key,
  email           text not null check (char_length(email) between 3 and 254),
  txn_ref         text not null check (char_length(txn_ref) between 4 and 40),
  screenshot_path text not null unique check (screenshot_path ~ '^requests/[0-9a-f-]{36}\.(jpg|pdf)$'),
  status          text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at      timestamptz not null default now(),
  reviewed_at     timestamptz,
  note            text check (note is null or char_length(note) <= 300)
);
create index if not exists subscription_requests_status_idx on public.subscription_requests (status, created_at desc);
create index if not exists subscription_requests_email_idx on public.subscription_requests (lower(email));

alter table public.subscription_requests enable row level security;
-- مفيش policies خالص = المتصفح مالوش أي وصول. السيرفر (service_role) بس.
revoke all on public.subscription_requests from anon, authenticated;
grant select, insert, update on public.subscription_requests to service_role;

-- 2) مكان صور التحويل: خاص، 5 ميجا، صور و PDF بس
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('subscription-proofs', 'subscription-proofs', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 3) الإيميل ليه حساب؟ (السيرفر بيسأل قبل ما يقبل الطلب)
create or replace function public.sub_email_exists(p_email text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from auth.users where lower(email) = lower(trim(p_email)));
$$;

-- 4) تفعيل: +30 يوم. لو مفعّل بيتزوّد على آخر يوم عنده، لو مش مفعّل بيبدأ من النهارده (بتوقيت القاهرة).
--    بيرجّع آخر يوم في الاشتراك. الطلب لازم يكون pending (دوستين ورا بعض مش بيزوّدوا شهرين).
create or replace function public.approve_sub_request(p_id bigint, p_note text default null)
returns date
language plpgsql security definer set search_path = ''
as $$
declare
  r     public.subscription_requests%rowtype;
  uid   uuid;
  today date := (now() at time zone 'Africa/Cairo')::date;
  until date;
begin
  select * into r from public.subscription_requests where id = p_id for update;
  if not found then raise exception 'request_not_found'; end if;
  if r.status <> 'pending' then raise exception 'request_not_pending'; end if;

  select id into uid from auth.users where lower(email) = lower(r.email) limit 1;
  if uid is null then raise exception 'user_not_found'; end if;

  insert into public.subscriptions (user_id, active_until, note)
  values (uid, today + 30, 'طلب #' || r.id)
  on conflict (user_id) do update
    set active_until = greatest(public.subscriptions.active_until, today) + 30,
        note = excluded.note,
        updated_at = now()
  returning active_until into until;

  update public.subscription_requests
     set status = 'approved', reviewed_at = now(), note = nullif(left(trim(coalesce(p_note, '')), 300), '')
   where id = p_id;
  return until;
end;
$$;

-- 5) رفض مع ملاحظة اختيارية
create or replace function public.reject_sub_request(p_id bigint, p_note text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.subscription_requests
     set status = 'rejected', reviewed_at = now(), note = nullif(left(trim(coalesce(p_note, '')), 300), '')
   where id = p_id and status = 'pending';
  if not found then raise exception 'request_not_pending'; end if;
end;
$$;

-- 6) قايمة صفحة الأدمن: الطلبات + هل الإيميل ليه حساب + الاشتراك الحالي + رقم العملية اتكرر كام مرة
create or replace function public.sub_requests_admin(p_limit int default 300)
returns table (
  id bigint, email text, txn_ref text, screenshot_path text, status text,
  created_at timestamptz, reviewed_at timestamptz, note text,
  has_account boolean, active_until date, txn_seen int
)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.email, r.txn_ref, r.screenshot_path, r.status, r.created_at, r.reviewed_at, r.note,
         (u.id is not null) as has_account,
         s.active_until,
         (select count(*)::int from public.subscription_requests x where x.txn_ref = r.txn_ref and x.id <> r.id) as txn_seen
    from public.subscription_requests r
    left join auth.users u on lower(u.email) = lower(r.email)
    left join public.subscriptions s on s.user_id = u.id
   order by (r.status = 'pending') desc, r.created_at desc
   limit least(greatest(coalesce(p_limit, 300), 1), 500);
$$;

-- الفنكشنز دي للسيرفر بس
revoke execute on function public.sub_email_exists(text) from public, anon, authenticated;
revoke execute on function public.approve_sub_request(bigint, text) from public, anon, authenticated;
revoke execute on function public.reject_sub_request(bigint, text) from public, anon, authenticated;
revoke execute on function public.sub_requests_admin(int) from public, anon, authenticated;
grant execute on function public.sub_email_exists(text) to service_role;
grant execute on function public.approve_sub_request(bigint, text) to service_role;
grant execute on function public.reject_sub_request(bigint, text) to service_role;
grant execute on function public.sub_requests_admin(int) to service_role;

-- 7) فحص: لازم يطلع rls_on = true، و bucket خاص (public = false)
select relname, relrowsecurity as rls_on from pg_class where oid = 'public.subscription_requests'::regclass;
select id, public, file_size_limit from storage.buckets where id = 'subscription-proofs';
