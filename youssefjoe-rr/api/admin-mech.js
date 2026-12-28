// /admin/mechanics — لازم الهيدر x-admin-key يساوي ADMIN_KEY (نفس مفتاح طلبات الاشتراك).
//   GET  /api/admin-mech → { requests, mechanics, reviews } + روابط مؤقتة لصور التحويل
//   POST /api/admin-mech { action, ... }:
//     approve {id, verified}   → بروفايل جديد لحد النهارده + 30 يوم (أو تجديد لو الرقم ليه بروفايل)
//     reject  {id, note}       → الطلب rejected + صورة الورشة المعلّقة بتتمسح
//     renew   {mechanic_id}    → +30 يوم (على آخر يوم لو لسه شغال، أو من النهارده)
//     stop    {mechanic_id}    → البروفايل يختفي من غير ما يتمسح
//     verify  {mechanic_id, value} → علامة «موثّق»
//     delete_review {id}       → مسح تقييم (المتوسط بيتحدّث لوحده)
//     note    {mechanic_id, notes} → ملاحظة خاصة بالأدمن (مش بتظهر للناس)
const crypto = require("crypto");
const supa = require("./_lib/supa");
const challenge = require("./_lib/challenge");

const send = (res, code, body) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.setHeader("X-Robots-Tag", "noindex"); res.end(JSON.stringify(body)); };
const fail = (res, code, msg, extra) => send(res, code, { ok: false, error: msg, ...(extra || {}) });
const fails = new Map();
const ipOf = (req) => String((req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket?.remoteAddress || "?").trim();
function failCount(ip) { const now = Date.now(); const a = (fails.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000); fails.set(ip, a); return a.length; }
function addFail(ip) { const a = fails.get(ip) || []; a.push(Date.now()); fails.set(ip, a); if (fails.size > 5000) fails.clear(); }
function keyOk(given) {
  const a = crypto.createHash("sha256").update(String(given || "")).digest();
  const b = crypto.createHash("sha256").update(String(process.env.ADMIN_KEY || "")).digest();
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
  mechanic_not_found: [404, "الميكانيكي ده مش موجود."],
  free_not_allowed: [409, "الرقم ده ليه بروفايل قبل كده — الشهر المجاني للورش الجديدة بس. ارفضه واطلب منه يحوّل 100."],
};
const dbError = (res, e) => {
  const k = Object.keys(ERR).find((x) => String(e.message || "").includes(x));
  if (k) return fail(res, ERR[k][0], ERR[k][1]);
  console.error("[admin-mech]", e.status, e.message);
  return fail(res, 502, "حصلت مشكلة مع قاعدة البيانات — جرّب تاني.");
};
const photoUrl = (path) => (path ? `${supa.BASE()}/storage/v1/object/public/mechanic-photos/${path.split("/").map(encodeURIComponent).join("/")}` : null);
const posInt = (x) => { const n = Number(x); return Number.isInteger(n) && n > 0 ? n : 0; };

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (String(process.env.ADMIN_KEY || "").length < 16) return fail(res, 503, "ADMIN_KEY مش متظبط في Vercel (لازم 16 حرف على الأقل).", { code: "no_admin_key" });
  if (!supa.ready()) return fail(res, 503, "SUPABASE_SERVICE_ROLE_KEY مش متظبط في Vercel.", { code: "not_configured" });
  const ip = ipOf(req);
  if (failCount(ip) >= 10) return fail(res, 429, "محاولات غلط كتير — استنى ربع ساعة.");
  if (!keyOk(req.headers["x-admin-key"])) { addFail(ip); return fail(res, 401, "المفتاح غلط.", { code: "bad_key" }); }
  if (req.query && req.query.sec === "challenge") return challenge.admin(req, res); // «تحدي YJ»

  if (req.method === "GET") {
    let requests, mechanics, reviews;
    try {
      [requests, mechanics, reviews] = await Promise.all([
        supa.rest("mechanic_requests?select=*&order=status.desc,created_at.desc&limit=300"),
        supa.rest("mechanics?select=id,name,phone,district,governorate,area,specialty,type,maps_url,photo_url,rating,is_verified,subscription_until,notes,created_at&order=subscription_until.desc.nullslast&limit=500"),
        supa.rest("mechanic_reviews?select=id,mechanic_id,reviewer_name,stars,comment,created_at&order=created_at.desc&limit=60"),
      ]);
    } catch (e) { return dbError(res, e); }
    requests = requests || []; mechanics = mechanics || []; reviews = reviews || [];
    let links = [];
    try { links = await supa.signedUrls("subscription-proofs", requests.map((r) => r.proof_path).filter(Boolean), 900); } catch (e) { console.error("[admin-mech] sign", e.message); }
    const urlOf = new Map(links.map((l) => [l.path, l.url]));
    const byPhone = new Map(mechanics.map((m) => [m.phone, m]));
    const txnCount = requests.reduce((m, r) => (r.txn_ref ? m.set(r.txn_ref, (m.get(r.txn_ref) || 0) + 1) : m), new Map());
    const nameOf = new Map(mechanics.map((m) => [Number(m.id), m.name]));
    const out = requests.map((r) => {
      const ex = byPhone.get(r.phone);
      return { ...r, id: Number(r.id), proof_url: urlOf.get(r.proof_path) || null, proof_kind: /\.pdf$/.test(r.proof_path || "") ? "pdf" : "image", is_free: !!r.is_free,
        photo_url: photoUrl(r.photo_path), txn_seen: r.txn_ref ? (txnCount.get(r.txn_ref) || 1) - 1 : 0,
        existing: ex ? { id: Number(ex.id), subscription_until: ex.subscription_until } : null };
    });
    return send(res, 200, {
      ok: true,
      pending: out.filter((r) => r.status === "pending"),
      history: out.filter((r) => r.status !== "pending"),
      mechanics: mechanics.map((m) => ({ ...m, id: Number(m.id) })),
      reviews: reviews.map((r) => ({ ...r, id: Number(r.id), mechanic_id: Number(r.mechanic_id), mechanic: nameOf.get(Number(r.mechanic_id)) || "" })),
    });
  }

  if (req.method === "POST") {
    const b = readBody(req);
    const note = String(b.note || "").trim().slice(0, 300) || null;
    try {
      if (b.action === "approve") {
        const id = posInt(b.id); if (!id) return fail(res, 400, "رقم الطلب غلط.");
        const rows = await supa.rest(`mechanic_requests?select=photo_path&id=eq.${id}`);
        const p = rows && rows[0]; if (!p) return fail(res, 404, "الطلب ده مش موجود.");
        const r = await supa.rpc("approve_mechanic_request", { p_id: id, p_photo_url: photoUrl(p.photo_path), p_verified: typeof b.verified === "boolean" ? b.verified : null, p_note: note });
        const x = Array.isArray(r) ? r[0] : r;
        return send(res, 200, { ok: true, mechanic_id: Number(x.mechanic_id), subscription_until: x.subscription_until, renewed: !!x.renewed });
      }
      if (b.action === "reject") {
        const id = posInt(b.id); if (!id) return fail(res, 400, "رقم الطلب غلط.");
        const photo = await supa.rpc("reject_mechanic_request", { p_id: id, p_note: note });
        if (photo) { try { await supa.call("/storage/v1/object/mechanic-photos", { method: "DELETE", body: { prefixes: [photo] } }); } catch (e) { console.warn("[admin-mech] photo remove", e.message); } }
        return send(res, 200, { ok: true });
      }
      const mid = posInt(b.mechanic_id);
      if (b.action === "renew") { if (!mid) return fail(res, 400, "رقم الميكانيكي غلط."); const until = await supa.rpc("renew_mechanic", { p_id: mid, p_days: 30 }); return send(res, 200, { ok: true, subscription_until: until }); }
      if (b.action === "stop") { if (!mid) return fail(res, 400, "رقم الميكانيكي غلط."); await supa.rpc("stop_mechanic", { p_id: mid }); return send(res, 200, { ok: true }); }
      if (b.action === "verify") {
        if (!mid) return fail(res, 400, "رقم الميكانيكي غلط.");
        const rows = await supa.rest(`mechanics?id=eq.${mid}&select=id`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: { is_verified: !!b.value } });
        if (!rows || !rows.length) return fail(res, 404, "الميكانيكي ده مش موجود.");
        return send(res, 200, { ok: true });
      }
      if (b.action === "note") {
        if (!mid) return fail(res, 400, "رقم الميكانيكي غلط.");
        const notes = String(b.notes == null ? "" : b.notes).trim().slice(0, 500) || null;
        const rows = await supa.rest(`mechanics?id=eq.${mid}&select=id`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: { notes } });
        if (!rows || !rows.length) return fail(res, 404, "الميكانيكي ده مش موجود.");
        return send(res, 200, { ok: true });
      }
      if (b.action === "delete_review") {
        const id = posInt(b.id); if (!id) return fail(res, 400, "رقم التقييم غلط.");
        await supa.rest(`mechanic_reviews?id=eq.${id}`, { method: "DELETE" });
        return send(res, 200, { ok: true });
      }
    } catch (e) { return dbError(res, e); }
    return fail(res, 400, "إجراء مش معروف.");
  }
  return fail(res, 405, "Method not allowed");
};
