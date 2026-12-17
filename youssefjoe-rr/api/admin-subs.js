// صفحة الأدمن /admin/subscriptions — لازم الهيدر x-admin-key يساوي ADMIN_KEY (متغير بيئة في Vercel، 16 حرف على الأقل).
//   GET  /api/admin-subs                              → { ok, pending: [...], history: [...] } + روابط مؤقتة لصور التحويل (15 دقيقة)
//   POST /api/admin-subs { action: "approve", id }    → +30 يوم (على آخر يوم لو مفعّل، أو من النهارده) → { ok, active_until }
//   POST /api/admin-subs { action: "reject", id, note } → { ok }
const crypto = require("crypto");
const supa = require("./_lib/supa");

const BUCKET = "subscription-proofs";
const send = (res, code, body) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.setHeader("X-Robots-Tag", "noindex"); res.end(JSON.stringify(body)); };
const fail = (res, code, msg, extra) => send(res, code, { ok: false, error: msg, ...(extra || {}) });

const fails = new Map();
const ipOf = (req) => String((req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket?.remoteAddress || "?").trim();
function failCount(ip) { const now = Date.now(); const a = (fails.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000); fails.set(ip, a); return a.length; }
function addFail(ip) { const a = fails.get(ip) || []; a.push(Date.now()); fails.set(ip, a); if (fails.size > 5000) fails.clear(); }

function keyOk(given) {
  const real = String(process.env.ADMIN_KEY || "");
  const a = crypto.createHash("sha256").update(String(given || "")).digest();
  const b = crypto.createHash("sha256").update(real).digest();
  return crypto.timingSafeEqual(a, b);
}
function readBody(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b && typeof b === "object" ? b : {};
}
const ERR = {
  request_not_pending: [409, "الطلب ده اتراجع قبل كده."],
  request_not_found: [404, "الطلب ده مش موجود."],
  user_not_found: [409, "الإيميل ده مالوش حساب على الموقع دلوقتي — ماينفعش يتفعّل."],
};
const dbError = (res, e) => {
  const k = Object.keys(ERR).find((x) => String(e.message || "").includes(x));
  if (k) return fail(res, ERR[k][0], ERR[k][1]);
  console.error("[admin-subs]", e.status, e.message);
  return fail(res, 502, "حصلت مشكلة مع قاعدة البيانات — جرّب تاني.");
};

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (String(process.env.ADMIN_KEY || "").length < 16) return fail(res, 503, "ADMIN_KEY مش متظبط في Vercel (لازم 16 حرف على الأقل).", { code: "no_admin_key" });
  if (!supa.ready()) return fail(res, 503, "SUPABASE_SERVICE_ROLE_KEY مش متظبط في Vercel.", { code: "not_configured" });
  const ip = ipOf(req);
  if (failCount(ip) >= 10) return fail(res, 429, "محاولات غلط كتير — استنى ربع ساعة.");
  if (!keyOk(req.headers["x-admin-key"])) { addFail(ip); return fail(res, 401, "المفتاح غلط.", { code: "bad_key" }); }

  if (req.method === "GET") {
    let rows;
    try { rows = await supa.rpc("sub_requests_admin", { p_limit: 300 }); } catch (e) { return dbError(res, e); }
    rows = Array.isArray(rows) ? rows : [];
    let links = [];
    try { links = await supa.signedUrls(BUCKET, rows.map((r) => r.screenshot_path), 900); } catch (e) { console.error("[admin-subs] sign", e.message); }
    const urlOf = new Map(links.map((l) => [l.path, l.url]));
    const out = rows.map((r) => ({ ...r, proof_url: urlOf.get(r.screenshot_path) || null, proof_kind: /\.pdf$/.test(r.screenshot_path) ? "pdf" : "image" }));
    return send(res, 200, { ok: true, pending: out.filter((r) => r.status === "pending"), history: out.filter((r) => r.status !== "pending") });
  }

  if (req.method === "POST") {
    const b = readBody(req);
    const id = Number(b.id);
    if (!Number.isInteger(id) || id <= 0) return fail(res, 400, "رقم الطلب غلط.");
    const note = String(b.note || "").trim().slice(0, 300) || null;
    if (b.action === "approve") {
      try { const until = await supa.rpc("approve_sub_request", { p_id: id, p_note: note }); return send(res, 200, { ok: true, active_until: until }); }
      catch (e) { return dbError(res, e); }
    }
    if (b.action === "reject") {
      try { await supa.rpc("reject_sub_request", { p_id: id, p_note: note }); return send(res, 200, { ok: true }); }
      catch (e) { return dbError(res, e); }
    }
    return fail(res, 400, "إجراء مش معروف.");
  }
  return fail(res, 405, "Method not allowed");
};
