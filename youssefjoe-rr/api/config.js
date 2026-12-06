// /api/config → مفاتيح Supabase العامة لصفحة «حسابي» (الدخول بجوجل).
// القيم بتيجي من متغيرات البيئة في Vercel:
//   NEXT_PUBLIC_SUPABASE_URL       مثال: https://abcd1234.supabase.co
//   NEXT_PUBLIC_SUPABASE_ANON_KEY  المفتاح اللي اسمه anon public (مسموح يبقى ظاهر في المتصفح)
// لو مش موجودين بترجع فاضي، وزرار جوجل بيفضل مقفول لحد ما تتضاف.
module.exports = (req, res) => {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
  res.end(JSON.stringify(url && anonKey ? { url, anonKey } : {}));
};
