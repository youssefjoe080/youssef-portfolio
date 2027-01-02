// /api/config → مفاتيح Supabase العامة لصفحة «حسابي» (الدخول بجوجل).
// الترتيب: متغيرات البيئة في Vercel الأول، ولو مش موجودة → القيم العامة اللي تحت.
//   NEXT_PUBLIC_SUPABASE_URL       رابط مشروع Supabase
//   NEXT_PUBLIC_SUPABASE_ANON_KEY  المفتاح العام (publishable) — مسموح يبقى ظاهر في المتصفح
// نفس القيمتين مكتوبين في login.js (الدخول بجوجل). لو المشروع اتغيّر، غيّرهم هناك كمان.
// القيمتين دول عامّين (publishable) ومسموح يبقوا في الكود. أي مفتاح سري (service_role / Notion) مكانه Vercel بس.
const DEFAULTS = {
  url: "https://ekazjzznphxcyevtigac.supabase.co",
  anonKey: "sb_publishable_YOhzyVw_vyplciXRWiQPzA_gcrHp3rX",
};
module.exports = (req, res) => {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULTS.url || "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULTS.anonKey || "").trim();
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
  res.end(JSON.stringify(url && anonKey ? { url, anonKey } : {}));
};
