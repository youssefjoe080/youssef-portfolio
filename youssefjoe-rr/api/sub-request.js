// طلب اشتراك YJ من /subscribe — خطوتين:
//   POST /api/sub-request { step: "start",  email, txn_ref, kind: "jpg"|"pdf", size }
//        → بيتأكد إن الإيميل ليه حساب، ويرجّع رابط رفع مؤقت لصورة التحويل { ok, path, token }
//        (العميل بيرفع الملف مباشرة لـ Supabase — الملف مش بيعدّي على Vercel)
//   POST /api/sub-request { step: "submit", email, txn_ref, path }
//        → بيتأكد إن الصورة اترفعت، ويسجّل الطلب pending، ويبعت إشعار تليجرام → { ok, id }
// التفعيل نفسه مش هنا: من /admin/subscriptions بس.
const crypto = require("crypto");
const supa = require("./_lib/supa");
const { notify } = require("./_lib/telegram");

const BUCKET = "subscription-proofs";
const MAX_FILE = 5 * 1024 * 1024;
const MAX_PENDING = 3; // طلبات مستنية لنفس الإيميل
const SITE = "https://www.yj-motor.space";
const ALLOWED_ORIGINS = [SITE];
const PREVIEW_ORIGIN = /^https:\/\/youssefjoe-rr-[a-z0-9-]+-yyjj2054-6316s-projects\.vercel\.app$/;

function originOk(req) {
  const h = req.headers || {};
  let o = h.origin;
  if (!o && h.referer) { try { o = new URL(h.referer).origin; } catch (e) { o = ""; } }
  if (process.env.SELL_ALLOW_ORIGIN && o === process.env.SELL_ALLOW_ORIGIN) return true; // تجربة محلية بس
  return !!o && (ALLOWED_ORIGINS.includes(o) || PREVIEW_ORIGIN.test(o));
}
const send = (res, code, body) => { res.statusCode = code; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(body)); };
const fail = (res, code, msg, extra) => send(res, code, { ok: false, error: msg || "حصلت مشكلة عندنا — جرّب تاني بعد دقيقة.", ...(extra || {}) });

// حماية من الإغراق ومن تجربة إيميلات كتير (لكل instance)
const hits = new Map();
function throttled(key, limit, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > limit;
}
const ipOf = (req) => String((req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket?.remoteAddress || "?").trim();

const digits = (s) => String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,24}$/i;
const PATH_RE = /^requests\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|pdf)$/;

function readBody(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b && typeof b === "object" ? b : null;
}
function clean(b) {
  const email = String(b.email || "").trim().toLowerCase();
  const txn = digits(b.txn_ref).replace(/[\s\u200e\u200f]/g, "").toUpperCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return { error: "اكتب إيميل حسابك صح." };
  if (!/^[A-Z0-9-]{4,40}$/.test(txn)) return { error: "اكتب رقم العملية أو آخر 4 أرقام منها (أرقام وحروف إنجليزي بس)." };
  return { email, txn };
}

async function checkEmail(res, req, email) {
  let exists;
  try { exists = await supa.rpc("sub_email_exists", { p_email: email }); }
  catch (e) { console.error("[sub-request] email check", e.status, e.message); fail(res, 502); return false; }
  if (exists !== true) {
    // محاولات إيميلات غلط كتير من نفس الجهاز = حد بيجرّب إيميلات
    throttled("miss:" + ipOf(req), 8, 60 * 60 * 1000);
    fail(res, 404, "الإيميل ده مش مسجل عندنا. اتأكد إنه نفس الإيميل اللي بتدخل بيه «حسابي» على الموقع.", { code: "no_user" });
    return false;
  }
  let pending = [];
  try { pending = await supa.rest(`subscription_requests?select=id&status=eq.pending&email=eq.${encodeURIComponent(email)}`); }
  catch (e) { console.error("[sub-request] pending check", e.status, e.message); fail(res, 502); return false; }
  if ((pending || []).length >= MAX_PENDING) {
    fail(res, 429, `عندك ${pending.length} طلبات لسه بتتراجع. استنى نراجعهم، أو كلّمنا على واتساب.`, { code: "too_many_pending" });
    return false;
  }
  return true;
}

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (req.method !== "POST") return fail(res, 405, "Method not allowed");
  if (!originOk(req)) return fail(res, 403, "الطلب لازم يتبعت من صفحة الاشتراك على الموقع.");
  // الاشتراك الشهري متوقف: مفيش طلبات جديدة (notes/RESTORE-subscription.md)
  const CLOSED = true;
  if (CLOSED) return fail(res, 410, "اشتراك YJ الشهري اتوقف ومبقاش بيستقبل طلبات. لو كنت حوّلت فلوس، كلّمنا على واتساب.", { code: "closed" });
  if (!supa.ready()) return fail(res, 503, "طلبات الاشتراك لسه بتتفعّل. كلّمنا على واتساب لحد ما تشتغل.", { code: "not_configured" });
  const ip = ipOf(req);
  // اللي جرّب إيميلات غلط كتير يتوقف ساعة
  const misses = (hits.get("miss:" + ip) || []).filter((t) => Date.now() - t < 60 * 60 * 1000).length;
  if (misses >= 8) return fail(res, 429, "محاولات كتير — استنى شوية وجرّب تاني.");

  const b = readBody(req);
  if (!b) return fail(res, 400, "البيانات مش واضحة — جرّب تاني.");
  if (b.website) return send(res, 200, { ok: true, id: 0 }); // فخ للبوتات
  const v = clean(b);
  if (v.error) return fail(res, 400, v.error);

  if (b.step === "start") {
    if (throttled("start:" + ip, 12, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير — استنى شوية وجرّب تاني.");
    const kind = b.kind === "pdf" ? "pdf" : b.kind === "jpg" ? "jpg" : "";
    const size = Number(b.size) || 0;
    if (!kind) return fail(res, 400, "صورة التحويل لازم تبقى صورة أو PDF.");
    if (size <= 0 || size > MAX_FILE) return fail(res, 400, "صورة التحويل لازم تبقى أقل من 5 ميجا.");
    if (!(await checkEmail(res, req, v.email))) return;
    try {
      const up = await supa.signedUpload(BUCKET, `requests/${crypto.randomUUID()}.${kind}`);
      if (!up.token) throw new Error("no token");
      return send(res, 200, { ok: true, path: up.path, token: up.token, bucket: BUCKET });
    } catch (e) { console.error("[sub-request] signed upload", e.status, e.message); return fail(res, 502); }
  }

  if (b.step === "submit") {
    if (throttled("submit:" + ip, 12, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير — استنى شوية وجرّب تاني.");
    const path = String(b.path || "");
    if (!PATH_RE.test(path)) return fail(res, 400, "ارفع صورة التحويل الأول.");
    if (!(await checkEmail(res, req, v.email))) return;
    try {
      if (!(await supa.objectExists(BUCKET, path))) return fail(res, 400, "صورة التحويل ما اترفعتش — جرّب تاني.");
    } catch (e) { console.error("[sub-request] exists", e.status, e.message); return fail(res, 502); }
    let row;
    try {
      const rows = await supa.rest("subscription_requests?select=id,created_at", {
        method: "POST", headers: { Prefer: "return=representation" },
        body: { email: v.email, txn_ref: v.txn, screenshot_path: path },
      });
      row = rows && rows[0];
      if (!row) throw new Error("no row");
    } catch (e) {
      if (e.data && e.data.code === "23505") return fail(res, 409, "الطلب ده اتبعت قبل كده.");
      console.error("[sub-request] insert", e.status, e.message);
      return fail(res, 502);
    }
    await notify(`🆕 طلب اشتراك YJ #${row.id}\nالإيميل: ${v.email}\nرقم العملية: ${v.txn}\n\nراجع وفعّل: ${SITE}/admin/subscriptions`);
    return send(res, 200, { ok: true, id: row.id });
  }

  return fail(res, 400, "خطوة مش معروفة.");
};
