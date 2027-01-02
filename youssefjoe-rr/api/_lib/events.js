// عدّاد الموقع → جدول click_events في Supabase (supabase/click_events.sql):
//   whatsapp_click   ← من المتصفح (clicks.js) عن طريق POST /api/lead?op=click
//   lead_form_submit ← من السيرفر نفسه، بعد ما الفورم يتسجل بنجاح بس (api/sell.js و api/lead.js)
//   فتح صفحة بايك و«اظهر رقم صاحب البايك» ← عدد لكل بايك في اليوم، في جدول bike_stats (supabase/bike_stats.sql)
// مفيش أي بيانات شخصية بتتخزن. ولو Supabase مش متاح، الموقع بيكمّل عادي من غير عدّ.
const crypto = require("crypto");
const supa = require("./supa");

const cleanWhere = (v) => (typeof v === "string" && /^[a-z_]{2,30}$/.test(v) ? v : "");
const cleanPath = (v) => (typeof v === "string" && /^\/[\w\-/.#]{0,150}$/.test(v) ? v : "");
// الصفحة اللي الطلب جاي منها (من غير أي query)
const pathOf = (req) => { try { return cleanPath(new URL((req.headers || {}).referer).pathname) || "/"; } catch (e) { return "/"; } };

async function logEvent(event_name, where_from, page_path) {
  if (!supa.ready()) return false;
  try {
    await supa.rest("click_events", { method: "POST", headers: { Prefer: "return=minimal" }, body: { event_name, where_from, page_path }, timeout: 2500 });
    return true;
  } catch (e) { console.warn("[events]", event_name, e.status || "", e.message); return false; }
}

const hits = new Map();
function throttled(ip, limit = 120, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const a = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  a.push(now); hits.set(ip, a);
  if (hits.size > 5000) hits.clear();
  return a.length > limit;
}

// POST /api/lead?op=click { where, path } — المتصفح مسموحله يسجّل ضغطة واتساب بس
async function handleClick(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(body)); };
  let b = req.body;
  if (typeof b === "string") { try { b = b.length < 1000 ? JSON.parse(b) : null; } catch (e) { b = null; } }
  const where = cleanWhere(b && b.where), path = cleanPath(b && b.path);
  if (!where || !path) return send(400, { ok: false });
  const ip = String((req.headers["x-forwarded-for"] || "").split(",")[0] || "?").trim();
  if (throttled(ip)) return send(429, { ok: false });
  return send(200, { ok: true, saved: await logEvent("whatsapp_click", where, path) });
}

// ---------- عدّاد كل بايك ----------
// kind: "view" (صفحة البايك اتفتحت) أو "reveal" (اتداس «اظهر الرقم» — من api/ad.js)
async function countBike(code, kind) {
  if (!supa.ready() || !Number.isInteger(code) || code < 1 || code > 99999) return false;
  try {
    await supa.call("/rest/v1/rpc/bike_hit", { method: "POST", body: { p_code: code, p_reveal: kind === "reveal" }, timeout: 2500 });
    return true;
  } catch (e) { console.warn("[bike]", kind, e.status || "", e.message); return false; }
}
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit/i;
// POST /api/lead?op=view { code } ← من clicks.js لما صفحة البايك تتفتح
async function handleView(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(body)); };
  let b = req.body;
  if (typeof b === "string") { try { b = b.length < 1000 ? JSON.parse(b) : null; } catch (e) { b = null; } }
  const code = b && b.code;
  if (!Number.isInteger(code) || code < 1 || code > 99999) return send(400, { ok: false });
  const h = req.headers || {}, ip = String((h["x-forwarded-for"] || "").split(",")[0] || "?").trim();
  if (BOT.test(h["user-agent"] || "")) return send(200, { ok: true, saved: false });
  if (throttled("v:" + ip, 600)) return send(429, { ok: false }); // ناس كتير على نفس شبكة الموبايل بيطلعوا بنفس الـIP
  return send(200, { ok: true, saved: await countBike(code, "view") });
}
// null = ملف bike_stats.sql لسه ما اتشغّلش (أو الجدول مش متاح) — وباقي /stats بيشتغل عادي
async function bikeStats() {
  try { return await supa.rpc("bike_stats_summary"); } catch (e) { console.warn("[bike] summary", e.status || "", e.message); return null; }
}

// ---------- صفحة /stats ----------
// POST /api/lead?op=stats { key } ← كلمة السر من متغير البيئة STATS_PASSWORD (6 حروف أو أكتر)، ومفتاح الأدمن ADMIN_KEY بيفتح برضه
// كيبورد عربي بيكتب ١٢٣ بدل 123، والنسخ من واتساب بيزوّد مسافات وحروف مخفية: نوحّدهم قبل المقارنة
const tidy = (v) => String(v || "").normalize("NFKC").replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (c) => c.charCodeAt(0) & 15).replace(/[\s\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "");
const H = (v) => crypto.createHash("sha256").update(tidy(v)).digest();
function keyOk(given) {
  const pass = tidy(process.env.STATS_PASSWORD), admin = tidy(process.env.ADMIN_KEY);
  const real = [pass.length >= 6 ? pass : "", admin.length >= 16 ? admin : ""].filter(Boolean);
  if (!real.length) return null; // مفيش كلمة سر متظبطة
  return real.map((k) => crypto.timingSafeEqual(H(given), H(k))).some(Boolean);
}
const fails = new Map();
const PAGE = 1000, MAX_ROWS = 30000; // Supabase بيرجّع 1000 صف في المرة

async function recentClicks(sinceIso) {
  const out = [];
  while (out.length < MAX_ROWS) {
    const rows = await supa.rest(`click_events?select=where_from,page_path,created_at&event_name=eq.whatsapp_click&where_from=neq.system_test&created_at=gte.${encodeURIComponent(sinceIso)}&order=id.asc&limit=${PAGE}&offset=${out.length}`);
    out.push(...(rows || []));
    if (!rows || rows.length < PAGE) return { rows: out, partial: false };
  }
  return { rows: out, partial: true };
}
// الكود من مسار الضغطة: /b/545 أو /bikes#bike-545
const codeOf = (p) => { const m = /^\/b\/(\d+)$|#bike-(\d+)$/.exec(p || ""); return m ? Number(m[1] || m[2]) : 0; };

function summarize(rows, now) {
  const zero = () => ({ total: 0, bike_page: 0, bikes_card: 0, parts: 0, exhausts: 0, other: 0 });
  const d1 = zero(), d7 = zero(), others = {}, codes = new Map();
  rows.forEach((r) => {
    const day = now - Date.parse(r.created_at) < 864e5, code = codeOf(r.page_path), w = r.where_from;
    const g = w === "bike_page" || w === "parts" || w === "exhausts" ? w : w === "bikes_list" && code ? "bikes_card" : "other";
    [d7, ...(day ? [d1] : [])].forEach((d) => { d.total++; d[g]++; });
    if (g === "other") others[w] = (others[w] || 0) + 1;
    if (code) { const c = codes.get(code) || { code, d1: 0, d7: 0 }; c.d7++; if (day) c.d1++; codes.set(code, c); }
  });
  const list = [...codes.values()], top = (k) => [...list].sort((a, b) => b[k] - a[k] || b.d7 - a.d7 || b.code - a.code).slice(0, 10);
  return { d1, d7, others, codes: [...new Set([...top("d1"), ...top("d7")])] };
}

async function handleStats(req, res) {
  const send = (code, body) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.setHeader("X-Robots-Tag", "noindex"); res.end(JSON.stringify(body)); };
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
  const ip = String((req.headers["x-forwarded-for"] || "").split(",")[0] || "?").trim();
  const n = (fails.get(ip) || []).filter((t) => Date.now() - t < 15 * 60 * 1000);
  if (n.length >= 10) return send(429, { ok: false, error: "محاولات غلط كتير. استنى ربع ساعة." });
  const ok = keyOk(b && typeof b.key === "string" ? b.key.trim().slice(0, 200) : "");
  if (ok === null) return send(503, { ok: false, error: "كلمة السر لسه مش متظبطة في Vercel (STATS_PASSWORD)." });
  if (!ok) { n.push(Date.now()); fails.set(ip, n); if (fails.size > 5000) fails.clear(); return send(401, { ok: false, error: "كلمة السر غلط." }); }
  if (!supa.ready()) return send(503, { ok: false, error: "Supabase مش متوصل." });
  const now = Date.now();
  try {
    const [{ rows, partial }, first, bikes] = await Promise.all([
      recentClicks(new Date(now - 7 * 864e5).toISOString()),
      supa.rest("click_events?select=created_at&event_name=eq.whatsapp_click&where_from=neq.system_test&order=id.asc&limit=1"),
      bikeStats(),
    ]);
    return send(200, { ok: true, ...summarize(rows, now), partial, first: (first && first[0] && first[0].created_at) || null, bikes });
  } catch (e) { console.error("[stats]", e.status || "", e.message); return send(502, { ok: false, error: "مقدرناش نقرا الأرقام. جرّب تاني." }); }
}

module.exports = { logEvent, pathOf, handleClick, handleView, countBike, handleStats, summarize };
