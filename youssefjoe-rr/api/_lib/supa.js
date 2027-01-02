// Supabase من السيرفر بمفتاح service role (من غير مكتبات — fetch بس).
// متغيرات البيئة في Vercel:
//   SUPABASE_SERVICE_ROLE_KEY  (أو SUPABASE_SECRET_KEY) — مفتاح سري، مكانه Vercel بس ومايتحطش في الكود أبدًا
//   SUPABASE_URL أو NEXT_PUBLIC_SUPABASE_URL — اختياري (فيه قيمة افتراضية عامة)
const DEFAULT_URL = "https://ekazjzznphxcyevtigac.supabase.co";
const BASE = () => String(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL).trim().replace(/\/+$/, "");
const KEY = () => String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "").trim();
const ready = () => !!KEY();

async function call(path, { method = "GET", body, headers = {}, timeout = 8000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(BASE() + path, {
      method,
      signal: ctrl.signal,
      headers: { apikey: KEY(), Authorization: "Bearer " + KEY(), ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!r.ok) {
      const err = new Error((data && (data.message || data.error || data.msg)) || "HTTP " + r.status);
      err.status = r.status; err.data = data;
      throw err;
    }
    return data;
  } finally { clearTimeout(t); }
}

const rpc = (fn, args) => call(`/rest/v1/rpc/${fn}`, { method: "POST", body: args || {} });
const rest = (path, opts) => call(`/rest/v1/${path}`, opts);
const encPath = (p) => String(p).split("/").map(encodeURIComponent).join("/");

// رابط رفع مؤقت (العميل بيرفع عليه مباشرة لـ Supabase — الملف مش بيعدّي على Vercel)
async function signedUpload(bucket, path) {
  const d = await call(`/storage/v1/object/upload/sign/${bucket}/${encPath(path)}`, { method: "POST", body: {} });
  const u = new URL(BASE() + "/storage/v1" + d.url);
  return { path, token: u.searchParams.get("token") };
}
// روابط فتح مؤقتة لكذا ملف
async function signedUrls(bucket, paths, expiresIn = 900) {
  if (!paths.length) return [];
  const d = await call(`/storage/v1/object/sign/${bucket}`, { method: "POST", body: { expiresIn, paths } });
  return (d || []).map((x) => ({ path: x.path, url: x.signedURL ? BASE() + "/storage/v1" + x.signedURL : null }));
}
// الملف موجود؟ (رابط مؤقت بيفشل لو الملف مش موجود)
async function objectExists(bucket, path) {
  try { await call(`/storage/v1/object/sign/${bucket}/${encPath(path)}`, { method: "POST", body: { expiresIn: 60 } }); return true; }
  catch (e) { if (e.status === 400 || e.status === 404) return false; throw e; }
}

module.exports = { ready, call, rpc, rest, signedUpload, signedUrls, objectExists, BASE };
