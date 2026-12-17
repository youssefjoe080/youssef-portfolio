-- أوامر جاهزة ليوسف (Supabase → SQL Editor). غيّر الإيميل بس وشغّل الأمر اللي محتاجه.
-- كل الأوامر بتدوّر على العميل بالإيميل اللي بيجي في رسالة الواتساب.

-- ===== 1) فعّل اشتراك شهر (بعد ما التحويل يوصل) =====
-- لو مشترك ولسه فاضله أيام، الشهر بيتضاف على آخر يوم عنده.
insert into public.subscriptions (user_id, active_until, note)
select id, current_date + 30, 'تحويل ' || to_char(current_date, 'YYYY-MM-DD') from auth.users where email = 'EMAIL@gmail.com'
on conflict (user_id) do update
  set active_until = greatest(public.subscriptions.active_until, current_date) + 30,
      note = excluded.note, updated_at = now();

-- ===== 2) شوف المشتركين ولحد إمتى =====
select u.email, s.active_until, s.active_until >= current_date as active, s.note
from public.subscriptions s join auth.users u on u.id = s.user_id order by s.active_until desc;

-- ===== 3) فواتير مشترك طلب مراجعة =====
-- بيطلّع كل ملف بالمسار. افتحه من Storage → maintenance-docs → فولدر الـ id ده.
-- الفولدر التاني في المسار هو رقم الصيانة (log_id).
select name, created_at from storage.objects
where bucket_id = 'maintenance-docs'
  and (storage.foldername(name))[1] = (select id::text from auth.users where email = 'EMAIL@gmail.com')
order by created_at desc;

-- ===== 4) بعد ما تراجع: حط «متراجعة من YJ» على كل صيانة عليها فواتير =====
insert into public.reviewed_logs (user_id, log_id)
select distinct (storage.foldername(name))[1]::uuid, (storage.foldername(name))[2]
from storage.objects
where bucket_id = 'maintenance-docs'
  and (storage.foldername(name))[1] = (select id::text from auth.users where email = 'EMAIL@gmail.com')
on conflict (user_id, log_id) do update set reviewed_at = current_date;

-- ===== 5) شيل علامة المراجعة من صيانة واحدة (لو الفاتورة طلعت مش مظبوطة) =====
delete from public.reviewed_logs
where user_id = (select id from auth.users where email = 'EMAIL@gmail.com') and log_id = 'LOG_ID';

-- ===== 6) إلغاء اشتراك =====
delete from public.subscriptions where user_id = (select id from auth.users where email = 'EMAIL@gmail.com');
