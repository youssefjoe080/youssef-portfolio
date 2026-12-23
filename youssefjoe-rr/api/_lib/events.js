// عدّاد الموقع → جدول click_events في Supabase (supabase/click_events.sql):
//   whatsapp_click   ← من المتصفح (clicks.js) عن طريق POST /api/lead?op=click
//   lead_form_submit ← من السيرفر نفسه، بعد ما الفورم يتسجل بنجاح بس (api/sell.js و api/lead.js)
// مفيش أي بيانات شخصية بتتخزن. ولو Supabase مش متاح، الموقع بيكمّل عادي من غير عدّ.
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

module.exports = { logEvent, pathOf, handleClick };
