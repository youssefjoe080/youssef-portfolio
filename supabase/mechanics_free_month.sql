-- «عايز مكانيكي»: أول شهر مجانًا للورشة الجديدة، والتجديد بعدها 100 جنيه.
-- شغّله مرة واحدة في Supabase → SQL Editor (آمن لو اتشغّل أكتر من مرة، ومش بيمسح أي بيانات).

-- 1) طلب مجاني = من غير رقم عملية ولا صورة تحويل
alter table public.mechanic_requests add column if not exists is_free boolean not null default false;
alter table public.mechanic_requests alter column txn_ref drop not null;
alter table public.mechanic_requests alter column proof_path drop not null;
alter table public.mechanic_requests drop constraint if exists mechanic_requests_payment_chk;
alter table public.mechanic_requests add constraint mechanic_requests_payment_chk check (
  (is_free and txn_ref is null and proof_path is null)
  or (not is_free and txn_ref is not null and proof_path is not null)
);

-- 2) الموافقة: الشهر المجاني للرقم الجديد بس (لو الرقم ليه بروفايل قبل كده → لازم يدفع)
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
  if mid is not null and r.is_free then raise exception 'free_not_allowed'; end if;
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
revoke execute on function public.approve_mechanic_request(bigint, text, boolean, text) from public, anon, authenticated;
grant execute on function public.approve_mechanic_request(bigint, text, boolean, text) to service_role;

-- 3) الفحص: لازم يطلع  is_free | true
select column_name as is_free, true as ok from information_schema.columns
 where table_schema = 'public' and table_name = 'mechanic_requests' and column_name = 'is_free';
