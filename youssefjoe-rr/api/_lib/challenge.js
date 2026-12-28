// «تحدي YJ» (/challenge). الجداول والحماية في supabase/challenge.sql.
// بيتنادى من api/mech.js و api/admin-mech.js (Vercel المجاني بيسمح بـ12 فنكشن بس، وكلهم مستخدمين).
//   GET  /api/mech?op=ch-state → الماتشات والبايكات والعدد (من غير أي رقم موبايل)
//   POST /api/mech?op=ch-start { بيانات البايك, photo:{size} } → رابط رفع مؤقت للصورة
//   POST /api/mech?op=ch-join  { نفس البيانات, photo_path }    → اشتراك pending + إشعار تليجرام
//   GET/POST /api/admin-mech?sec=challenge → الأدمن (المفتاح بيتراجع هناك)
// صوت جوجل مش بيعدّي من هنا: المتصفح بينده challenge_vote في Supabase بحساب صاحبه.
const crypto = require("crypto");
const supa = require("./supa");
const { notify } = require("./telegram");
const { getLive } = require("./live");
const { cleanModel } = require("./listing");

const SITE = "https://www.yj-motor.space";
const BUCKET = "challenge-photos", MAX_PHOTO = 3 * 1024 * 1024;
const PREVIEW_ORIGIN = /^https:\/\/youssefjoe-rr-[a-z0-9-]+-yyjj2054-6316s-projects\.vercel\.app$/;
const PHOTO_RE = /^entries\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;

const send = (res, code, body, cache) => {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (cache) { res.setHeader("Cache-Control", "public, max-age=0, must-revalidate"); res.setHeader("Vercel-CDN-Cache-Control", "max-age=10, stale-while-revalidate=20"); }
  else res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};
const fail = (res, code, msg, extra) => send(res, code, { ok: false, error: msg || "حصلت مشكلة عندنا. جرّب تاني بعد دقيقة.", ...(extra || {}) });
const missing = (e) => e.status === 404 || !!(e.data && /^(PGRST20|42P01)/.test(e.data.code || "")); // challenge.sql لسه ما اتشغّلش

function originOk(req) {
  const h = req.headers || {};
  let o = h.origin;
  if (!o && h.referer) { try { o = new URL(h.referer).origin; } catch (e) { o = ""; } }
  if (process.env.SELL_ALLOW_ORIGIN && o === process.env.SELL_ALLOW_ORIGIN) return true; // تجربة محلية بس
  return !!o && (o === SITE || PREVIEW_ORIGIN.test(o));
}
const hits = new Map();
function throttled(key, limit, windowMs) {
  const now = Date.now(), a = (hits.get(key) || []).filter((t) => now - t < windowMs);
  a.push(now); hits.set(key, a);
  if (hits.size > 5000) hits.clear();
  return a.length > limit;
}
const ipOf = (req) => String((req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket?.remoteAddress || "?").trim();
function readBody(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b && typeof b === "object" ? b : null;
}

const digits = (s) => String(s == null ? "" : s).replace(/[٠-٩۰-۹]/g, (c) => c.charCodeAt(0) & 15);
// رقم موبايل مصري بأي شكل: 010…، +20 10…، 0020…
function phoneOf(s) {
  let d = digits(s).replace(/\D/g, "").replace(/^00/, "");
  if (d.length === 12 && d.startsWith("20")) d = "0" + d.slice(2);
  if (d.length === 10 && d.startsWith("1")) d = "0" + d;
  return /^01[0125]\d{8}$/.test(d) ? d : "";
}
const line = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
function validate(b) {
  const v = { name: line(b.name, 40), phone: phoneOf(b.phone), model: line(b.model, 60), about: line(b.about, 120) || null, may_sell: b.may_sell === true };
  const y = digits(b.year).trim(), thisYear = new Date().getFullYear();
  v.year = y ? Number(y) : null;
  if (v.model.length < 2) return { error: "اكتب موديل البايك." };
  if (v.year !== null && !(Number.isInteger(v.year) && v.year >= 1950 && v.year <= thisYear + 1)) return { error: "سنة الموديل مش مظبوطة." };
  if (v.name.length < 2) return { error: "اكتب اسمك." };
  if (!v.phone) return { error: "رقم الموبايل مش مظبوط. اكتبه كده: 01012345678" };
  if ([v.model, v.name, v.about || ""].some((x) => /(^|\D)(\+?20|0)?1[0125]\d{8}(\D|$)/.test(digits(x).replace(/[\s.-]/g, "")))) return { error: "متكتبش رقم موبايل في الموديل أو الاسم أو الوصف. ده بيظهر للناس." };
  if (b.consent !== true) return { error: "وافق على ظهور صورة البايك واسمك الأول في التحدي." };
  return { v };
}

const photoUrl = (e) => (e.photo_path ? `${supa.BASE()}/storage/v1/object/public/${BUCKET}/${e.photo_path}` : e.photo_url || "");
const pubEntry = (e) => ({ id: Number(e.id), name: e.code ? "" : e.name, model: e.model, year: e.year || null, about: e.about || "", photo: photoUrl(e), code: e.code || null, ...(e.out ? { out: true } : {}) });
const pubState = (s) => ({
  ok: true, configured: true, now: s.now, next_start: s.next_start, joined: Number(s.joined) || 0,
  pool: (s.pool || []).map(pubEntry), champ: s.champ ? { ...pubEntry(s.champ), since: s.champ.since } : null,
  week: s.week ? { id: Number(s.week.id), starts: s.week.starts, matches: s.week.matches || [], entries: (s.week.entries || []).map(pubEntry) } : null,
});

// الرقم ده عنده بايك مستني أو متوافق عليه ولسه ما لعبش؟
async function hasOpenEntry(phone) {
  const rows = await supa.rest(`challenge_entries?select=id,status&phone=eq.${phone}&status=in.(pending,approved)&order=id.desc&limit=1`);
  const e = rows && rows[0];
  if (!e) return false;
  if (e.status === "pending") return true;
  const m = await supa.rest(`challenge_matches?select=id&or=(a_id.eq.${e.id},b_id.eq.${e.id})&limit=1`);
  return !(m && m.length);
}
const DUP = "بايكك متسجّل عندنا في التحدي الجاي خلاص. لو عايز تغيّر حاجة ابعتلنا على واتساب.";
const OFF = "الاشتراك لسه بيتفعّل. ابعتلنا صورة بايكك على واتساب وإحنا ندخّله.";

async function handle(req, res, op) {
  if (req.method === "GET" && op === "ch-state") {
    if (!supa.ready()) return send(res, 200, { ok: true, configured: false });
    try { return send(res, 200, pubState(await supa.rpc("challenge_state", {})), true); }
    catch (e) {
      if (missing(e)) return send(res, 200, { ok: true, configured: false });
      console.error("[challenge] state", e.status, e.message); return fail(res, 502);
    }
  }
  if (req.method !== "POST" || (op !== "ch-start" && op !== "ch-join")) return fail(res, 405, "Method not allowed");
  if (!originOk(req)) return fail(res, 403, "الطلب لازم يتبعت من صفحة التحدي على الموقع.");
  if (!supa.ready()) return fail(res, 503, OFF, { code: "not_configured" });
  const b = readBody(req);
  if (!b) return fail(res, 400, "البيانات مش واضحة. جرّب تاني.");
  if (b.website) return send(res, 200, { ok: true, id: 0 }); // فخ للبوتات
  if (throttled(op + ipOf(req), 10, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير. استنى شوية وجرّب تاني.");
  const { v, error } = validate(b);
  if (error) return fail(res, 400, error);
  try {
    if (await hasOpenEntry(v.phone)) return fail(res, 409, DUP, { code: "dup" });
    if (op === "ch-start") {
      const size = Number(b.photo && b.photo.size);
      if (!(size > 0) || size > MAX_PHOTO) return fail(res, 400, "الصورة كبيرة. جرّب صورة تانية.");
      const up = await supa.signedUpload(BUCKET, `entries/${crypto.randomUUID()}.jpg`);
      return send(res, 200, { ok: true, bucket: BUCKET, path: up.path, token: up.token });
    }
    const path = String(b.photo_path || "");
    if (!PHOTO_RE.test(path) || !(await supa.objectExists(BUCKET, path))) return fail(res, 400, "الصورة ما اترفعتش. جرّب تاني.");
    const rows = await supa.rest("challenge_entries?select=id", { method: "POST", headers: { Prefer: "return=representation" }, body: { ...v, photo_path: path } });
    const id = Number(rows && rows[0] && rows[0].id);
    if (!id) throw new Error("no row");
    await notify(`🏁 بايك جديد عايز يدخل التحدي #${id}\n${v.model}${v.year ? " " + v.year : ""}\n${v.name} — ${v.phone}${v.may_sell ? "\n💰 ممكن يبيع لو جاله عرض كويس" : ""}\n\nراجع ووافق: ${SITE}/admin/challenge`);
    return send(res, 200, { ok: true, id });
  } catch (e) {
    if (missing(e)) return fail(res, 503, OFF, { code: "not_configured" });
    console.error("[challenge]", op, e.status, e.message); return fail(res, 502);
  }
}

// ---------- الأدمن (المفتاح اتراجع في api/admin-mech.js) ----------
const ERR = {
  need_eight: "لازم 8 بايكات متوافق عليهم ولسه مالعبوش.", start_in_past: "الميعاد ده فات. اختار ميعاد جاي.",
  week_overlap: "فيه أسبوع تاني في نفس الأيام.", week_started: "الأسبوع بدأ خلاص، مينفعش يتلغي.",
  bad_match: "البايك ده مش في الماتش ده.", not_started: "الماتش لسه ما بدأش.", match_over: "الماتش خلص.",
};
const posInt = (x) => { const n = Number(x); return Number.isInteger(n) && n > 0 ? n : 0; };

async function bikeByCode(code) {
  let list = null;
  try { list = require("../../bikes.js").BIKES; } catch (e) { list = null; }
  if (!list) { const src = await (await fetch(`${SITE}/bikes.js`)).text(); list = new Function(`${src}\n;return BIKES;`)(); }
  const b = list.find((x) => x.code === code && x.status === "available");
  if (b) return { model: `${b.brand} ${cleanModel(b)}`, year: b.year, photo: `/images/bikes/${code}-1.webp` };
  const l = (await getLive()).find((x) => x.code === code);
  return l ? { model: `${l.brand} ${cleanModel(l)}`, year: l.year, photo: l.photos[0] } : null;
}

async function admin(req, res) {
  try {
    if (req.method === "GET") {
      const s = pubState(await supa.rpc("challenge_state", {}));
      const [rows, votes] = await Promise.all([
        supa.rest("challenge_entries?select=*&order=created_at.desc&limit=300"),
        s.week ? supa.rest(`challenge_votes?select=match_id,via&match_id=in.(${s.week.matches.map((m) => m.id).join(",")})&via=eq.whatsapp&limit=10000`) : [],
      ]);
      const waiting = new Set(s.pool.map((e) => e.id)), wa = {};
      (votes || []).forEach((v) => { wa[v.match_id] = (wa[v.match_id] || 0) + 1; });
      return send(res, 200, { ...s, wa, all: (rows || []).map((e) => ({ id: Number(e.id), name: e.name, phone: e.phone || "", model: e.model, year: e.year, about: e.about || "", photo: photoUrl(e), code: e.bike_code, may_sell: e.may_sell, status: e.status, waiting: waiting.has(Number(e.id)), created_at: e.created_at })) });
    }
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");
    const b = readBody(req) || {}, id = posInt(b.id);
    const patch = (q, body) => supa.rest(`challenge_entries?${q}&select=id,photo_path`, { method: "PATCH", headers: { Prefer: "return=representation" }, body });
    if (b.action === "approve" || b.action === "reject" || b.action === "remove") {
      if (!id) return fail(res, 400, "رقم البايك غلط.");
      const from = b.action === "remove" ? "status=eq.approved" : "status=eq.pending", to = { approve: "approved", reject: "rejected", remove: "removed" }[b.action];
      const rows = await patch(`id=eq.${id}&${from}`, { status: to });
      if (!rows || !rows.length) return fail(res, 409, "البايك ده اتراجع قبل كده.");
      // المرفوض: صورته بتتمسح من التخزين
      if (b.action === "reject" && rows[0].photo_path) { try { await supa.call(`/storage/v1/object/${BUCKET}`, { method: "DELETE", body: { prefixes: [rows[0].photo_path] } }); } catch (e) { console.warn("[challenge] photo remove", e.message); } }
      return send(res, 200, { ok: true });
    }
    if (b.action === "add") {
      const code = posInt(b.code), bike = code ? await bikeByCode(code) : null;
      if (!bike) return fail(res, 404, "مفيش بايك متاح بالكود ده على الموقع.");
      const s = pubState(await supa.rpc("challenge_state", {}));
      if (s.pool.some((e) => e.code === code) || (s.week && s.week.entries.some((e) => e.code === code))) return fail(res, 409, "البايك ده موجود في التحدي خلاص.");
      await supa.rest("challenge_entries", { method: "POST", headers: { Prefer: "return=minimal" }, body: { name: "YJ", model: line(bike.model, 60), year: Number(bike.year) || null, photo_url: bike.photo, bike_code: code, status: "approved" } });
      return send(res, 200, { ok: true, model: bike.model });
    }
    if (b.action === "draw") {
      const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(posInt).filter(Boolean))] : [], t = Date.parse(b.start);
      if (ids.length !== 8) return fail(res, 400, ERR.need_eight);
      if (!Number.isFinite(t)) return fail(res, 400, "اختار ميعاد أول ماتش.");
      return send(res, 200, { ok: true, week: Number(await supa.rpc("challenge_draw", { p_start: new Date(t).toISOString(), p_entries: ids })) });
    }
    if (b.action === "undraw") { await supa.rpc("challenge_undraw", { p_week: posInt(b.week) }); return send(res, 200, { ok: true }); }
    if (b.action === "wa") {
      const out = { added: 0, dup: 0, bad: [] }, m = posInt(b.match), e = posInt(b.entry);
      const lines = String(b.phones || "").split(/[\n,،;]+/).map((x) => x.trim()).filter(Boolean).slice(0, 100);
      if (!m || !e || !lines.length) return fail(res, 400, "اكتب رقم واحد على الأقل.");
      for (const x of lines) {
        const p = phoneOf(x);
        if (!p) { out.bad.push(x.slice(0, 30)); continue; }
        if (Number(await supa.rpc("challenge_wa_vote", { p_match: m, p_entry: e, p_phone: p })) === 1) out.added++; else out.dup++;
      }
      return send(res, 200, { ok: true, ...out });
    }
    return fail(res, 400, "إجراء مش معروف.");
  } catch (e) {
    if (missing(e)) return fail(res, 503, "شغّل ملف supabase/challenge.sql في Supabase الأول.", { code: "no_tables" });
    const k = Object.keys(ERR).find((x) => String(e.message || "").includes(x));
    if (k) return fail(res, 409, ERR[k]);
    console.error("[challenge] admin", e.status, e.message);
    return fail(res, 502, "حصلت مشكلة مع قاعدة البيانات. جرّب تاني.");
  }
}

module.exports = { handle, admin, phoneOf, validate };
