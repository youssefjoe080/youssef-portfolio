// «عايز مكانيكي»
//   GET  /api/mech?op=list            → الميكانيكية النشطين (اشتراكهم لسه شغال) — JSON
//   GET  /m/<id>  (→ /api/mech?op=page&id=) → صفحة بروفايل كاملة + Open Graph
//   POST /api/mech?op=join-start  { بيانات الورشة, txn_ref, proof:{kind,size}, photo:{size}|null }
//        → روابط رفع مؤقتة (صورة التحويل في subscription-proofs/mech، صورة الورشة في mechanic-photos/pending)
//   POST /api/mech?op=join-submit { نفس البيانات, proof_path, photo_path } → طلب pending + إشعار تليجرام
//   GET  /api/mech?op=ics             → ملف تقويم لتذكير الصيانة (api/_lib/ics.js)
// الموافقة بتتم من /admin/mechanics بس.
const crypto = require("crypto");
const supa = require("./_lib/supa");
const { notify } = require("./_lib/telegram");
const M = require("./_lib/mech");
const challenge = require("./_lib/challenge");
const ics = require("./_lib/ics");

const SITE = "https://www.yj-motor.space";
const WA = "201041322971";
const MAX_PROOF = 5 * 1024 * 1024, MAX_PHOTO = 2 * 1024 * 1024;
const PREVIEW_ORIGIN = /^https:\/\/youssefjoe-rr-[a-z0-9-]+-yyjj2054-6316s-projects\.vercel\.app$/;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PROOF_RE = new RegExp(`^mech/${UUID}\\.(jpg|pdf)$`), PHOTO_RE = new RegExp(`^pending/${UUID}\\.jpg$`);

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const json = (res, code, body, cache) => {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (cache) { res.setHeader("Cache-Control", "public, max-age=0, must-revalidate"); res.setHeader("Vercel-CDN-Cache-Control", "max-age=60, stale-while-revalidate=120"); }
  else res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};
const fail = (res, code, msg, extra) => json(res, code, { ok: false, error: msg || "حصلت مشكلة عندنا — جرّب تاني بعد دقيقة.", ...(extra || {}) });

function originOk(req) {
  const h = req.headers || {};
  let o = h.origin;
  if (!o && h.referer) { try { o = new URL(h.referer).origin; } catch (e) { o = ""; } }
  if (process.env.SELL_ALLOW_ORIGIN && o === process.env.SELL_ALLOW_ORIGIN) return true; // تجربة محلية بس
  return !!o && (o === SITE || PREVIEW_ORIGIN.test(o));
}
const hits = new Map();
function throttled(key, limit, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > limit;
}
const ipOf = (req) => String((req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket?.remoteAddress || "?").trim();
function readBody(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b && typeof b === "object" ? b : null;
}

// للعرض: من غير الحاجات الداخلية
const pub = (m) => ({
  id: Number(m.id), name: m.name, governorate: m.governorate, district: m.district, area: m.area || "",
  phone: m.phone, photo_url: m.photo_url || "", specialty: m.specialty || [], type: m.type, maps_url: m.maps_url || "",
  rating: m.rating == null ? null : Number(m.rating), reviews: Number(m.reviews) || 0, is_verified: !!m.is_verified,
});

// ---------- صفحة البروفايل ----------
const waOf = (p) => (/^01\d{9}$/.test(p) ? "20" + p.slice(1) : "");
const stars = (r) => { const n = Math.round(Number(r) || 0); return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n); };
const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", day: "numeric", month: "long", year: "numeric" }); } catch (e) { return ""; } };
const NAV = `<header class="nav"><div class="container nav-inner">
  <a href="/" class="logo" aria-label="YJ"><span class="logo-mark">YJ</span><span class="logo-sub">MOTORCYCLES</span></a>
  <ul class="nav-links">
        <li><a href="/">الرئيسية</a></li>
        <li><a href="/bikes">البايكات</a></li>
        <li><a href="/bikes#quiz">اخترلي بايك</a></li>
        <li class="nl-sell"><a href="/sell"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>بيع بايكك</a></li>
        <li><a href="/challenge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5A3.5 3.5 0 0 0 8 10M16 6h3.5A3.5 3.5 0 0 1 16 10M12 13v4M8 20h8M9.5 17h5"/></svg>التحدي</a></li>
        <li><a href="/mechanics" class="active" aria-current="page">عايز مكانيكي</a></li>
        <li><a href="/account">بايكي</a></li>
      </ul>
</div></header>`;
const TABBAR = `<nav class="tabbar" aria-label="التنقل">
  <a href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>الرئيسية</a>
  <a href="/bikes"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5l4-6h6l3 6M9.5 10.5L12 16h3M14 7h3l1.5 3.5M7 9h3"/></svg>البايكات</a>
  <a href="/sell" class="tab-sell"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>بيع</a>
  <a href="/challenge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5A3.5 3.5 0 0 0 8 10M16 6h3.5A3.5 3.5 0 0 1 16 10M12 13v4M8 20h8M9.5 17h5"/></svg>التحدي</a>
  <a href="/account" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7v9H3zM8 20v-6h8v6M8 17h8"/></svg>بايكي</a>
</nav>`;
const FOOT = `<footer><div class="container"><span>© ${new Date().getFullYear()} YJ — يوسف حامد</span>
  <span>YJ بيعرض بيانات الميكانيكية زي ما هم كتبوها. اتفق على السعر والشغل معاهم مباشرة.</span>
  <nav class="foot-legal" aria-label="روابط قانونية"><a href="/privacy">سياسة الخصوصية</a><a href="/terms">شروط الاستخدام</a></nav></div></footer>`;
function shell({ title, desc, url, image, body, noindex, status }) {
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}" />
${noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${esc(url)}" />`}
<meta property="og:title" content="${esc(title)}" /><meta property="og:description" content="${esc(desc)}" />
<meta property="og:image" content="${esc(image || SITE + "/images/og.jpg?v=2")}" /><meta property="og:type" content="profile" /><meta property="og:url" content="${esc(url)}" />
<meta name="twitter:card" content="summary_large_image" /><meta name="theme-color" content="#0b0b0d" />
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/alexandria-arabic.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
<link rel="stylesheet" href="/look.css" />
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-L2K180S13Q"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-L2K180S13Q');
</script>
</head><body data-page="mechanics">${NAV}${body}${FOOT}${TABBAR}<div class="toast" id="toast" role="status" aria-live="polite"></div><script src="/send-wa.js"></script></body></html>`;
}
function profileHtml(m, reviews) {
  const loc = `${m.district}، ${m.governorate}`;
  const specs = m.specialty.map((s) => M.SPECS[s]).filter(Boolean);
  const wa = waOf(m.phone);
  const title = `${m.name} — ميكانيكي موتوسيكلات في ${loc} | YJ`;
  const desc = `${M.TYPES[m.type] || ""} · ${specs.join("، ")} · ${loc}${m.reviews ? ` · تقييم ${m.rating} من 5 (${m.reviews})` : ""}. كلّمه على طول من موقع YJ.`;
  const body = `<main class="container mp">
  <a class="mp-back" href="/mechanics">→ كل الميكانيكية</a>
  <section class="mp-card">
    <div class="mp-head">
      <div class="mp-photo">${m.photo_url ? `<img src="${esc(m.photo_url)}" alt="${esc(m.name)}" />` : `<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/></svg></span>`}</div>
      <div class="mp-id">
        <h1>${esc(m.name)}${m.is_verified ? ` <span class="mc-ver" title="YJ اتأكد من الورشة">✓ موثّق</span>` : ""}</h1>
        <p class="mp-loc">${esc(loc)}</p>
        ${m.area ? `<p class="mp-area">${esc(m.area)}</p>` : ""}
        <div class="mp-rate">${m.reviews ? `<span class="stars" aria-label="${m.rating} من 5">${stars(m.rating)}</span> <b>${m.rating}</b> <small>(${m.reviews} تقييم)</small>` : `<small>لسه مفيش تقييمات</small>`}</div>
      </div>
    </div>
    <div class="mc-tags"><span class="mc-tag type">${esc(M.TYPES[m.type] || "")}</span>${specs.map((s) => `<span class="mc-tag">${esc(s)}</span>`).join("")}</div>
    <a class="mp-phone ltr" href="tel:${esc(m.phone)}">${esc(m.phone)}</a>
    <div class="mp-actions">
      <a class="btn btn-primary" href="tel:${esc(m.phone)}">كلّمه</a>
      ${wa ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent("السلام عليكم، لقيتك على موقع YJ — عايز أسأل على صيانة موتوسيكل.")}">واتساب</a>` : ""}
      ${m.maps_url ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(m.maps_url)}">اللوكيشن</a>` : ""}
    </div>
  </section>
  <section class="mp-reviews" id="reviews">
    <h2>تقييمات الزباين</h2>
    <div id="rvForm" data-id="${m.id}" data-name="${esc(m.name)}"></div>
    <div class="rv-list" id="rvList">${reviews.length ? reviews.map((r) => `<article class="rv"><div class="rv-top"><b>${esc(r.name)}</b><span class="stars" aria-label="${r.stars} من 5">${stars(r.stars)}</span></div>${r.comment ? `<p>${esc(r.comment)}</p>` : ""}<small>${esc(fmtDate(r.created_at))}</small></article>`).join("") : `<p class="rv-empty">لسه محدش قيّم. لو اتعاملت معاه، قيّمه وساعد غيرك.</p>`}</div>
  </section>
  <a class="mp-join" href="/mechanic-join">إنت ميكانيكي؟ <b>ضيف ورشتك</b> بـ100 جنيه في الشهر ←</a>
</main>
<script src="/login.js" defer></script>
<script src="/mechanic.js" defer></script>`;
  return shell({ title, desc, url: `${SITE}/m/${m.id}`, image: m.photo_url || "", body });
}
function goneHtml() {
  return shell({ title: "الميكانيكي ده مش متاح دلوقتي | YJ", desc: "البروفايل ده مش متاح دلوقتي.", url: SITE + "/mechanics", noindex: true,
    body: `<main class="container mp"><section class="mp-card mp-gone"><span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/></svg></span><h1>الميكانيكي ده مش متاح دلوقتي</h1><p>ممكن يكون اشتراكه خلص أو البروفايل اتشال.</p><a class="btn btn-primary" href="/mechanics">شوف الميكانيكية المتاحين</a></section></main>` });
}

// ---------- طلب «ضيف ورشتك» ----------
// الشهر المجاني مرة واحدة للرقم: لو ليه بروفايل، أو طلب مجاني قبل كده (مستني أو اتوافق) → لازم يدفع
async function freeUsed(phone) {
  const p = encodeURIComponent(phone);
  const [m, r] = await Promise.all([
    supa.rest(`mechanics?select=id&phone=eq.${p}&limit=1`),
    supa.rest(`mechanic_requests?select=id&phone=eq.${p}&is_free=eq.true&status=neq.rejected&limit=1`),
  ]);
  return (m || []).length > 0 || (r || []).length > 0;
}
const FREE_USED = "الرقم ده خد الشهر المجاني قبل كده. اختار «بجدّد اشتراكي» وحوّل 100 جنيه.";
const FREE_NOT_READY = "أول شهر مجاني لسه بيتفعّل — كلّمنا على واتساب وإحنا نسجّلك.";
const notReady = (e) => /is_free/.test(String(e && (e.message || "") + JSON.stringify(e.data || {})));

async function pendingFor(phone) {
  const rows = await supa.rest(`mechanic_requests?select=id&status=eq.pending&phone=eq.${encodeURIComponent(phone)}`);
  return (rows || []).length;
}

module.exports = async (req, res) => {
  const op = String((req.query && req.query.op) || "");
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
  if (op.startsWith("ch-")) return challenge.handle(req, res, op); // «تحدي YJ»
  if (req.method === "GET" && op === "ics") return ics(req, res); // «تذكير الصيانة» في صفحة «بايكي»

  if (req.method === "GET" && op === "list") {
    if (!supa.ready()) return json(res, 200, { ok: true, items: [], configured: false });
    try { const rows = await supa.rpc("mechanics_public", {}); return json(res, 200, { ok: true, items: (rows || []).map(pub) }, true); }
    catch (e) {
      // الجداول لسه متعملتش في Supabase (supabase/mechanics.sql) → قايمة فاضية بدل رسالة خطأ
      if (e.status === 404 || (e.data && /^PGRST20/.test(e.data.code || ""))) return json(res, 200, { ok: true, items: [], configured: false });
      console.error("[mech] list", e.status, e.message); return fail(res, 502);
    }
  }

  if (req.method === "GET" && op === "page") {
    const id = parseInt(String(req.query.id || ""), 10);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    let m = null, reviews = [];
    if (id > 0 && supa.ready()) {
      try {
        const [rows, rv] = await Promise.all([supa.rpc("mechanics_public", { p_id: id }), supa.rpc("mechanic_reviews_public", { p_id: id, p_limit: 30 })]);
        m = rows && rows[0] ? pub(rows[0]) : null; reviews = rv || [];
      } catch (e) {
        const missing = e.status === 404 || (e.data && /^PGRST20/.test(e.data.code || ""));
        if (!missing) console.error("[mech] page", e.status, e.message);
        res.statusCode = missing ? 404 : 502; res.setHeader("Cache-Control", "no-store"); return res.end(goneHtml());
      }
    }
    if (!m) { res.statusCode = 404; res.setHeader("Cache-Control", "public, max-age=0, must-revalidate"); res.setHeader("Vercel-CDN-Cache-Control", "max-age=60"); return res.end(goneHtml()); }
    res.statusCode = 200;
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.setHeader("Vercel-CDN-Cache-Control", "max-age=60, stale-while-revalidate=120");
    return res.end(profileHtml(m, reviews));
  }

  if (req.method !== "POST") return fail(res, 405, "Method not allowed");
  if (!originOk(req)) return fail(res, 403, "الطلب لازم يتبعت من صفحة «ضيف ورشتك» على الموقع.");
  if (!supa.ready()) return fail(res, 503, "التسجيل لسه بيتفعّل. كلّمنا على واتساب لحد ما يشتغل.", { code: "not_configured" });
  const ip = ipOf(req);
  const b = readBody(req);
  if (!b) return fail(res, 400, "البيانات مش واضحة — جرّب تاني.");
  if (b.website) return json(res, 200, { ok: true, id: 0 }); // فخ للبوتات
  const { v, error } = M.validate(b);
  if (error) return fail(res, 400, error);

  if (op === "join-start") {
    if (throttled("ms:" + ip, 10, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير — استنى شوية وجرّب تاني.");
    const proof = b.proof || {}, photo = b.photo || null;
    const pk = proof.kind === "pdf" ? "pdf" : proof.kind === "jpg" ? "jpg" : "";
    if (!v.free && (!pk || !(proof.size > 0) || proof.size > MAX_PROOF)) return fail(res, 400, "صورة التحويل لازم تبقى صورة أو PDF أقل من 5 ميجا.");
    if (photo && (!(photo.size > 0) || photo.size > MAX_PHOTO)) return fail(res, 400, "صورة الورشة كبيرة — جرّب صورة تانية.");
    try { if ((await pendingFor(v.phone)) >= 2) return fail(res, 429, "عندك طلب لسه بيتراجع على الرقم ده. استنى نراجعه، أو كلّمنا على واتساب."); }
    catch (e) { console.error("[mech] pending", e.status, e.message); return fail(res, 502); }
    if (v.free) {
      try { if (await freeUsed(v.phone)) return fail(res, 409, FREE_USED, { code: "free_used" }); }
      catch (e) { if (notReady(e)) return fail(res, 503, FREE_NOT_READY, { code: "not_configured" }); console.error("[mech] free", e.status, e.message); return fail(res, 502); }
    }
    try {
      const pr = v.free ? null : await supa.signedUpload("subscription-proofs", `mech/${crypto.randomUUID()}.${pk}`);
      const ph = photo ? await supa.signedUpload("mechanic-photos", `pending/${crypto.randomUUID()}.jpg`) : null;
      return json(res, 200, { ok: true, proof: pr ? { bucket: "subscription-proofs", path: pr.path, token: pr.token } : null, photo: ph ? { bucket: "mechanic-photos", path: ph.path, token: ph.token } : null });
    } catch (e) { console.error("[mech] signed upload", e.status, e.message); return fail(res, 502); }
  }

  if (op === "join-submit") {
    if (throttled("mj:" + ip, 10, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير — استنى شوية وجرّب تاني.");
    const proofPath = v.free ? null : String(b.proof_path || ""), photoPath = b.photo_path ? String(b.photo_path) : null;
    if (!v.free && !PROOF_RE.test(proofPath)) return fail(res, 400, "ارفع صورة التحويل الأول.");
    if (photoPath && !PHOTO_RE.test(photoPath)) return fail(res, 400, "صورة الورشة ما اترفعتش — جرّب تاني.");
    try {
      if ((await pendingFor(v.phone)) >= 2) return fail(res, 429, "عندك طلب لسه بيتراجع على الرقم ده.");
      if (v.free && (await freeUsed(v.phone))) return fail(res, 409, FREE_USED, { code: "free_used" });
      if (!v.free && !(await supa.objectExists("subscription-proofs", proofPath))) return fail(res, 400, "صورة التحويل ما اترفعتش — جرّب تاني.");
      if (photoPath && !(await supa.objectExists("mechanic-photos", photoPath))) return fail(res, 400, "صورة الورشة ما اترفعتش — جرّب تاني.");
    } catch (e) { if (notReady(e)) return fail(res, 503, FREE_NOT_READY, { code: "not_configured" }); console.error("[mech] check", e.status, e.message); return fail(res, 502); }
    let row;
    try {
      const rows = await supa.rest("mechanic_requests?select=id", {
        method: "POST", headers: { Prefer: "return=representation" },
        body: { name: v.name, governorate: v.governorate, district: v.district, area: v.area, phone: v.phone, specialty: v.specialty, type: v.type, maps_url: v.maps_url, txn_ref: v.txn_ref, proof_path: proofPath, photo_path: photoPath, ...(v.free ? { is_free: true } : {}) },
      });
      row = rows && rows[0];
      if (!row) throw new Error("no row");
    } catch (e) {
      if (e.data && e.data.code === "23505") return fail(res, 409, "الطلب ده اتبعت قبل كده.");
      if (v.free && notReady(e)) return fail(res, 503, FREE_NOT_READY, { code: "not_configured" });
      console.error("[mech] insert", e.status, e.message); return fail(res, 502);
    }
    await notify(`🔧 طلب ميكانيكي جديد #${row.id}\n${v.name} — ${v.district}، ${v.governorate}\nالرقم: ${v.phone}\n${v.free ? "🎁 أول شهر مجاني" : `رقم العملية: ${v.txn_ref}`}\n\nراجع ووافق: ${SITE}/admin/mechanics`);
    return json(res, 200, { ok: true, id: Number(row.id) });
  }
  return fail(res, 400, "خطوة مش معروفة.");
};
