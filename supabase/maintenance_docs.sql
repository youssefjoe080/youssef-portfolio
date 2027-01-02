-- صفحة «حسابي» → سجل الصيانة الموثّق: صور الفواتير وملفات PDF لكل صيانة.
-- شغّله مرة واحدة من Supabase → SQL Editor → New query → Run. (آمن يتشغل أكتر من مرة)
--
-- الملفات بتتحفظ في مكان خاص (private) اسمه maintenance-docs:
--   <user_id>/<id الصيانة>/<اسم عشوائي>.jpg|pdf
-- كل مستخدم يقدر يرفع ويشوف ويمسح الملفات اللي جوه فولدره هو بس.
-- مفيش رابط عام: الصفحة بتعمل رابط مؤقت (ساعة) لصاحب الحساب بس وقت ما يفتح الملف.

-- 1) المكان نفسه: خاص، 5 ميجا للملف، صور JPG/PNG/WebP و PDF بس
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('maintenance-docs', 'maintenance-docs', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2) الصلاحيات: أول فولدر في المسار لازم يكون الـ id بتاع المستخدم نفسه
drop policy if exists "maintenance docs: read own"   on storage.objects;
drop policy if exists "maintenance docs: insert own" on storage.objects;
drop policy if exists "maintenance docs: update own" on storage.objects;
drop policy if exists "maintenance docs: delete own" on storage.objects;

create policy "maintenance docs: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'maintenance-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "maintenance docs: insert own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'maintenance-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "maintenance docs: update own" on storage.objects
  for update to authenticated
  using (bucket_id = 'maintenance-docs' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'maintenance-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "maintenance docs: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'maintenance-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 3) فحص سريع (لازم يطلع صف واحد public = false، و 4 policies)
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'maintenance-docs';
select policyname, cmd from pg_policies
where schemaname = 'storage' and tablename = 'objects' and policyname like 'maintenance docs:%' order by cmd;
