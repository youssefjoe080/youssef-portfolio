// «تحدي YJ» اليومي (/challenge). بيتنادى من api/mech.js و api/admin-mech.js (Vercel المجاني بيسمح بـ12 فنكشن بس، وكلهم مستخدمين).
//   كل يوم 9 بالليل 8 بايكات، 7 بالليل أعلى اتنين، 9 بالليل البطل. المواعيد والعدّ في supabase/challenge-daily.sql، مش هنا.
//   GET  /api/mech?op=ch-state  → الجولة الشغالة والجاية والأصوات وأبطال آخر يومين (من غير أي اسم أو رقم)
//   GET  /api/mech?op=ch-champs → كل الأبطال بالتاريخ (صفحة /champions وشارة «بطل YJ» على صفحة البايك)
//   POST /api/mech?op=ch-vote { day, stage: 1|2, entry, k } → صوت من غير تسجيل: كوكي للجهاز + حد أقصى من نفس النت
//   POST /api/mech?op=ch-join { name, phone, model, year, about, may_sell, consent, photo:"<id من /api/sell?step=photo>" }
//        → التسجيل، وقت ما يكون مفتوح بس (JOIN_UNTIL): صف «مراجعة» في نوشن + إشعار ليوسف. «منشور» = دخل الدور
//   GET/POST /api/admin-mech?sec=challenge → يوسف بيختار الـ8 بتوع كل يوم (المفتاح بيتراجع هناك)
// آخر نهائي بالنظام القديم (31 ديسمبر ← 1 يناير 2027 الساعة 9 بالليل) بيرجع في week لحد ما يخلص، وصوته من المتصفح (challenge_vote).
const crypto = require("crypto");
const supa = require("./supa");
const { notion, dataSourceId, getUpload, notifyOwner, plain, richText, P, SITE, KIND } = require("./notion");
const { getLive, pageKey, photosVer } = require("./live");
const { cleanModel } = require("./listing");

const HOME = "https://www.yj-motor.space";
const SECTION = "تحدي YJ"; // عمود «القسم»: بيه بنعرف صفوف التحدي
const PREVIEW_ORIGIN = /^https:\/\/youssefjoe-rr-[a-z0-9-]+-yyjj2054-6316s-projects\.vercel\.app$/;

const send = (res, code, body, cache) => {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (cache) { res.setHeader("Cache-Control", "public, max-age=0, must-revalidate"); res.setHeader("Vercel-CDN-Cache-Control", "max-age=10, stale-while-revalidate=20"); }
  else res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};
const fail = (res, code, msg, extra) => send(res, code, { ok: false, error: msg || "حصلت مشكلة عندنا. جرّب تاني بعد دقيقة.", ...(extra || {}) });
const missing = (e) => e.status === 404 || !!(e.data && /^(PGRST20|42P01)/.test(e.data.code || "")); // ملفات supabase/challenge*.sql لسه ما اتشغّلتش

function originOk(req) {
  const h = req.headers || {};
  let o = h.origin;
  if (!o && h.referer) { try { o = new URL(h.referer).origin; } catch (e) { o = ""; } }
  if (process.env.SELL_ALLOW_ORIGIN && o === process.env.SELL_ALLOW_ORIGIN) return true; // تجربة محلية بس
  return !!o && (o === HOME || PREVIEW_ORIGIN.test(o));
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

const posInt = (x) => { const n = Number(x); return Number.isInteger(n) && n > 0 ? n : 0; };
const digits = (s) => String(s == null ? "" : s).replace(/[٠-٩۰-۹]/g, (c) => c.charCodeAt(0) & 15);
// رقم موبايل مصري بأي شكل: 010…، +20 10…، 0020…
function phoneOf(s) {
  let d = digits(s).replace(/\D/g, "").replace(/^00/, "");
  if (d.length === 12 && d.startsWith("20")) d = "0" + d.slice(2);
  if (d.length === 10 && d.startsWith("1")) d = "0" + d;
  return /^01[0125]\d{8}$/.test(d) ? d : "";
}
const line = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const yearOf = (y) => { const n = Number(digits(y).trim()); return Number.isInteger(n) && n >= 1950 && n <= new Date().getFullYear() + 1 ? n : null; };
function validate(b) {
  const v = { name: line(b.name, 40), phone: phoneOf(b.phone), model: line(b.model, 60), about: line(b.about, 120), may_sell: b.may_sell === true, year: yearOf(b.year) };
  if (v.model.length < 2) return { error: "اكتب موديل البايك." };
  if (digits(b.year).trim() && !v.year) return { error: "سنة الموديل مش مظبوطة." };
  if (v.name.length < 2) return { error: "اكتب اسمك." };
  if (!v.phone) return { error: "رقم الموبايل مش مظبوط. اكتبه كده: 01012345678" };
  if ([v.model, v.name, v.about].some((x) => /(^|\D)(\+?20|0)?1[0125]\d{8}(\D|$)/.test(digits(x).replace(/[\s.-]/g, "")))) return { error: "متكتبش رقم موبايل في الموديل أو الاسم أو الوصف." };
  if (b.consent !== true) return { error: "وافق على ظهور صورة البايك في التحدي." };
  v.photo = typeof b.photo === "string" && /^[0-9a-f-]{32,36}$/i.test(b.photo) ? b.photo : "";
  if (!v.photo) return { error: "الصورة ما اترفعتش. جرّب تاني.", code: "photo" };
  return { v };
}
const nameYear = (e) => `${e.model}${e.year && !e.model.includes(e.year) ? " " + e.year : ""}`;

// ---------- المشتركين من نوشن ----------
let cache = { at: 0, rows: null, wait: null };
function toRow(pg) {
  const pr = pg.properties || {}, sel = (k) => (pr[k] && pr[k].select && pr[k].select.name) || "";
  let d = {};
  try { d = JSON.parse(plain(pr[P.siteData] && pr[P.siteData].rich_text)) || {}; } catch (e) { d = {}; }
  const files = ((pr[P.photos] && pr[P.photos].files) || []).filter((f) => f && (f.file || f.external)), key = pageKey(pg.id);
  // الاسم اللي بيظهر = عنوان الصف بعد «تحدي YJ:»، علشان لو الموديل مكتوب غلط يوسف يصلّحه من العنوان
  const year = yearOf(d.year), title = line(plain(pr[P.title] && pr[P.title].title), 90).replace(/^تحدي YJ\s*:?\s*/, "").replace(new RegExp(`\\s+${year}$`), "");
  return {
    key, ref: Number(pr[P.code] && pr[P.code].unique_id && pr[P.code].unique_id.number) || 0, site: sel(P.site), url: pg.url || "",
    name: line(line(d.name, 40).split(" ")[0], 40), model: line(title || d.model, 60), year, about: line(d.about, 120), may_sell: d.may_sell === true,
    phone: phoneOf(pr[P.phone] && pr[P.phone].phone_number), photo: files.length ? `/api/photo?p=${key}&n=1&v=${photosVer(files)}` : "",
  };
}
async function rows(fresh) {
  if (!fresh && cache.rows && Date.now() - cache.at < 15000) return cache.rows;
  if (!fresh && cache.wait) return cache.wait;
  const run = (async () => {
    const ds = await dataSourceId(), out = [];
    let cursor = null;
    do {
      const r = await notion(`/data_sources/${ds}/query`, "POST", {
        filter: { and: [{ property: P.section, rich_text: { equals: SECTION } }, { property: P.archived, checkbox: { equals: false } }] },
        sorts: [{ timestamp: "created_time", direction: "ascending" }], page_size: 100, ...(cursor ? { start_cursor: cursor } : {}),
      }, { timeout: 6000, retries: 1 });
      out.push(...(r.results || [])); cursor = r.has_more ? r.next_cursor : null;
    } while (cursor && out.length < 2000);
    const list = out.map(toRow).filter((e) => e.ref && e.name.length >= 2 && e.model.length >= 2);
    cache = { at: Date.now(), rows: list, wait: null };
    return list;
  })();
  cache.wait = run.catch((e) => { cache.wait = null; throw e; });
  return cache.wait;
}

// من غير اسم صاحب البايك ولا رقمه: الرد ده مفتوح لأي حد
const pubEntry = (e) => ({ id: Number(e.id), ref: Number(e.ref), model: e.model, year: e.year || null, about: e.about || "", photo: e.photo, code: e.code || null, ...(e.out ? { out: true } : {}) });
const pubDay = (d) => (d ? { id: Number(d.id), starts: d.starts, cut: d.cut, ends: d.ends, a: d.a, b: d.b, winner: d.winner, bikes: (d.bikes || []).map((e) => ({ ...pubEntry(e), v1: Number(e.v1), v2: Number(e.v2) })) } : null);
const pubChamp = (e) => ({ ...pubEntry(e), since: e.since, v: Number(e.v), vs: Number(e.vs) });

// ---------- التسجيل: مفتوح ولا مقفول ----------
// آخر ليلة التسجيل مفتوح لها، مثلًا "2027-01-10". فاضي = مقفول، والصفحة بتقول «تسجيل البايكات مقفول دلوقتي».
// العدد = 8 لكل ليلة لسه من غير بايكات لحد الليلة دي، ناقص اللي مستنيين دورهم. لما يكمل بيقفل لوحده، ولو حد خرج مكانه بيفتح.
const JOIN_UNTIL = "CH_JOIN_UNTIL" in process.env ? process.env.CH_JOIN_UNTIL : "";
const cairoDate = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Africa/Cairo" });
function freeNights(now, next) {
  const t = Date.parse(now), today = Date.parse(cairoDate(t) + "T12:00:00Z"), late = Number(new Date(t).toLocaleString("en-US", { timeZone: "Africa/Cairo", hour: "numeric", hourCycle: "h23" })) >= 21, set = new Set(next.map((d) => cairoDate(d.starts)));
  let n = 0;
  for (let i = late ? 1 : 0; i < 60; i++) { const x = cairoDate(today + i * 864e5); if (x > JOIN_UNTIL) break; if (!set.has(x)) n++; }
  return n;
}

// نوشن (البايك اللي اتخفى بيخرج) + Supabase (الجولات والأصوات)
async function state(fresh) {
  let list = null, ok = true;
  try { list = await rows(fresh); } catch (e) { console.error("[challenge] notion", e.message); list = cache.rows; ok = false; } // قايمة قديمة: للعرض بس، مانخرّجش بيها حد
  const live = (list || []).filter((e) => e.site === SITE.live && e.photo);
  const s = ok ? await supa.rpc("challenge_sync", { p_rows: live.map((e) => ({ notion_id: e.key, ref: e.ref, name: e.name, model: e.model, year: e.year, about: e.about || null, photo: e.photo })) })
    : await supa.rpc("challenge_state", {});
  let d = null;
  try { d = await supa.rpc("challenge_day_state", {}); } catch (e) { if (!missing(e)) throw e; } // challenge-daily.sql لسه ما اتشغّلش: النظام القديم بيكمّل عادي
  let room, line = [];
  if (d && JOIN_UNTIL) {
    try { line = (await supa.rpc("challenge_day_admin", {})).line; room = ok ? Math.max(0, freeNights(s.now, d.next) * 8 - line.length - list.filter((e) => e.site === SITE.review).length) : 0; }
    catch (e) { console.warn("[challenge] room", e.message); room = 0; } // مش عارفين العدد؟ مقفول لحد ما نعرف
  }
  const w = s.week, t = Date.parse(s.now), on = w && w.matches.some((m) => Date.parse(m.starts) <= t && t < Date.parse(m.ends));
  return {
    list: list || [], line,
    pub: {
      ok: true, configured: true, daily: !!d, now: s.now, day: d ? pubDay(d.day) : null, last: d ? pubDay(d.last) : null, next: d ? d.next.map(pubDay) : [], champs: d ? d.champs.map(pubChamp) : [], ...(room === undefined ? {} : { room }),
      week: w && (on || !d) ? { id: Number(w.id), starts: w.starts, matches: w.matches || [], entries: (w.entries || []).map(pubEntry) } : null,
    },
  };
}

const DUP = "بايكك متسجّل عندنا في التحدي خلاص. لو عايز تغيّر حاجة ابعتلنا على واتساب.";
const SHUT = "التسجيل مقفول دلوقتي. تابعنا على تيك توك وإنستجرام علشان تعرف أول ما نفتحه.";
async function join(req, res) {
  if (!originOk(req)) return fail(res, 403, "الطلب لازم يتبعت من صفحة التحدي على الموقع.");
  if (!JOIN_UNTIL) return fail(res, 409, SHUT, { code: "shut" });
  const b = readBody(req);
  if (!b) return fail(res, 400, "البيانات مش واضحة. جرّب تاني.");
  if (b.website) return send(res, 200, { ok: true, ref: 0 }); // فخ للبوتات
  const { v, error, code } = validate(b);
  if (error) return fail(res, 400, error, { code });
  if (throttled("j" + ipOf(req), 20, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير. استنى شوية وجرّب تاني.");
  try {
    const { list, line: wait, pub } = await state(true), room = pub.room || 0;
    // الرقم ده عنده بايك مستني موافقة، أو في الدور، أو في جولة شغالة أو جاية؟
    const busy = new Set([...wait, ...[pub.day, ...pub.next].filter(Boolean).flatMap((d) => d.bikes)].map((e) => Number(e.ref)));
    if (list.some((e) => e.phone === v.phone && (e.site === SITE.review || (e.site === SITE.live && busy.has(e.ref))))) return fail(res, 409, DUP, { code: "dup" });
    if (!room) return fail(res, 409, SHUT, { code: "shut" });
    const up = await getUpload(v.photo).catch(() => null);
    if (!up || up.status !== "uploaded" || !/^image\/jpe?g$/.test(String(up.content_type || ""))) return fail(res, 422, "الصورة محتاجة تترفع تاني.", { code: "photo" });
    const what = nameYear(v), first = v.name.split(" ")[0];
    const props = {
      [P.title]: { title: [{ type: "text", text: { content: `${SECTION}: ${what}`.slice(0, 120) } }] },
      [P.phone]: { phone_number: v.phone },
      [P.section]: richText(SECTION), [P.source]: richText("صفحة تحدي YJ"),
      [P.status]: { select: { name: "جديد" } }, [P.site]: { select: { name: SITE.review } }, [P.kind]: { select: { name: KIND.challenge } },
      [P.siteData]: richText(JSON.stringify({ challenge: true, name: first, model: v.model, year: v.year, about: v.about, may_sell: v.may_sell })),
      [P.photos]: { files: [{ type: "file_upload", file_upload: { id: v.photo }, name: "photo-1.jpg" }] },
      [P.notes]: richText([`- الاسم: ${v.name}`, `- البايك: ${what}`, v.about && `- كلمته: ${v.about}`, `- ممكن يبيع لو جاله عرض كويس: ${v.may_sell ? "أيوه" : "لأ"}`, "- مشترك في تحدي YJ (تصويت)، مش معروض للبيع"].filter(Boolean).join("\n")),
      [P.next]: richText("افتح الصورة واتأكد إن النمرة مش باينة. لو تمام غيّر «الموقع» لـ منشور، وبعدها حطّه في يومه من صفحة الأدمن (التحدي). مش عايزه؟ غيّره لـ مخفي."),
    };
    const ds = await dataSourceId();
    const page = await notion("/pages", "POST", { parent: { type: "data_source_id", data_source_id: ds }, properties: props }, { timeout: 15000, retries: 0 }); // من غير إعادة: علشان مفيش صف مكرر
    const ref = Number(page.properties && page.properties[P.code] && page.properties[P.code].unique_id && page.properties[P.code].unique_id.number) || 0;
    cache.at = 0;
    const sent = await notifyOwner(page.id, `🏁 بايك جديد للتحدي #${ref}: ${what}، ${v.name}${v.may_sell ? " (ممكن يبيع لو جاله عرض كويس)" : ""}. افتح الصورة، ولو تمام غيّر «الموقع» لـ منشور. ${room === 1 ? "🔒 ده كان آخر مكان، والتسجيل قفل لوحده" : `فاضل ${room - 1} مكان`}`);
    console.log(`[challenge] JOIN ref=${ref} notify=${sent || "none"}`);
    return send(res, 200, { ok: true, ref, name: first, room: room - 1 });
  } catch (e) {
    console.error("[challenge] join", e.status, e.message, (e.detail && e.detail.message) || "");
    if (e.detail && /file_upload/i.test(String(e.detail.message || ""))) return fail(res, 422, "الصورة محتاجة تترفع تاني.", { code: "photo" });
    return fail(res, 502);
  }
}

// ---------- الصوت ----------
// من غير تسجيل، فالحماية: كوكي (صوت واحد لكل جهاز في كل جولة)، وحد أقصى من نفس النت علشان اللي بيمسح الكوكي ويعيد.
// شبكات الموبايل بتدّي نفس الـIP لناس كتير، فالحد مش صوت واحد، وبيكبر لوحده مع زحمة التصويت (challenge-daily.sql). بنخزّن بصمات (HMAC) بتتغيّر كل يوم، مش أرقام IP.
const NET_MAX = 20, DEV_MAX = 6; // 6: بيت فيه كذا موبايل من نفس النوع يصوّت عادي
const hash = (x) => crypto.createHmac("sha256", String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "")).update(x).digest("hex");
// IPv6: كل بيت بياخد /64 كامل، فبناخد أول 4 أجزاء بس
function netOf(ip) {
  if (!ip.includes(":") || /^::ffff:\d+\./i.test(ip)) return ip.replace(/^::ffff:/i, "");
  const [a, b] = ip.split("::"), h = a ? a.split(":") : [], r = b ? b.split(":") : [];
  return [...h, ...(b === undefined ? [] : Array(Math.max(0, 8 - h.length - r.length)).fill("0")), ...r].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "").toLowerCase()).join(":");
}
const VERR = {
  not_started: [409, "الجولة لسه ما بدأتش."], round_over: [409, "الجولة دي خلصت."], bad_round: [409, "الجولة دي مش موجودة. حدّث الصفحة."], bad_bike: [409, "البايك ده مش في الجولة دي."],
  net_limit: [429, "جه أصوات كتير من نفس النت. لو إنت على واي فاي جرّب نت الموبايل، أو العكس."],
};
async function vote(req, res) {
  if (!originOk(req)) return fail(res, 403, "صوّت من صفحة التحدي على الموقع.");
  const b = readBody(req) || {}, day = posInt(b.day), entry = posInt(b.entry), stage = b.stage === 2 ? 2 : b.stage === 1 ? 1 : 0;
  if (!day || !entry || !stage) return fail(res, 400, "البيانات مش واضحة. حدّث الصفحة وجرّب تاني.");
  const ip = ipOf(req), net = netOf(ip), had = /(?:^|;\s*)yj_v=([0-9a-f]{32})(?:;|$)/.exec(String(req.headers.cookie || "")), id = had ? had[1] : /^[0-9a-f]{32}$/.test(String(b.k || "")) ? b.k : crypto.randomBytes(16).toString("hex"); // k: مفتاح من الصفحة، علشان الطلب المتعاد مايتحسبش صوتين
  if (throttled("v" + ip, 200, 10 * 60 * 1000)) return fail(res, 429, "محاولات كتير. استنى شوية وجرّب تاني.");
  res.setHeader("Set-Cookie", `yj_v=${id}; Path=/api/mech; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax`);
  try {
    const r = await supa.rpc("challenge_day_vote", { p_day: day, p_stage: stage, p_entry: entry, p_voter: hash("v:" + id), p_net: hash(`n:${day}:${net}`), p_dev: hash(`d:${day}:${net}:${req.headers["user-agent"] || ""}`), p_net_max: NET_MAX, p_dev_max: DEV_MAX });
    return send(res, 200, { ok: true, ...r });
  } catch (e) {
    const k = Object.keys(VERR).find((x) => String(e.message || "").includes(x));
    if (k) { if (k === "net_limit") console.warn(`[challenge] NET LIMIT day=${day} stage=${stage} entry=${entry}`); return fail(res, VERR[k][0], VERR[k][1], { code: k }); }
    console.error("[challenge] vote", e.status, e.message);
    return fail(res, 502);
  }
}

async function handle(req, res, op) {
  if (!supa.ready() || !process.env.NOTION_TOKEN) return op === "ch-vote" ? fail(res, 503) : send(res, 200, { ok: true, configured: false, items: [] });
  if (req.method === "GET" && op === "ch-state") { try { return send(res, 200, (await state()).pub, true); } catch (e) { console.error("[challenge] state", e.status, e.message); return fail(res, 502); } }
  if (req.method === "GET" && op === "ch-champs") {
    try { return send(res, 200, { ok: true, items: (await supa.rpc("challenge_champs", {})).map(pubChamp) }, true); }
    catch (e) { if (missing(e)) return send(res, 200, { ok: true, items: [] }); console.error("[challenge] champs", e.status, e.message); return fail(res, 502); }
  }
  if (req.method === "POST" && op === "ch-vote") return vote(req, res);
  if (req.method === "POST" && op === "ch-join") return join(req, res);
  return fail(res, 405, "Method not allowed");
}

// ---------- الأدمن (المفتاح اتراجع في api/admin-mech.js) ----------
const ERR = {
  need_eight: "اختار 8 بايكات مختلفين.", day_started: "الجولة دي بدأت خلاص أو ميعادها فات.", cup_running: "فيه ماتش من النظام القديم لسه شغال في اليوم ده.",
};
const NO_SQL = "شغّل ملف supabase/challenge-daily.sql في Supabase الأول.";

async function bikeByCode(code) {
  let list = null;
  try { list = require("../../bikes.js").BIKES; } catch (e) { list = null; }
  if (!list) { const src = await (await fetch(`${HOME}/bikes.js`)).text(); list = new Function(`${src}\n;return BIKES;`)(); }
  const b = list.find((x) => x.code === code && x.status === "available");
  if (b) return { model: `${b.brand} ${cleanModel(b)}`, year: b.year, photo: `/images/bikes/${code}-1.webp` };
  const l = (await getLive()).find((x) => x.code === code);
  return l ? { model: `${l.brand} ${cleanModel(l)}`, year: l.year, photo: l.photos[0] } : null;
}

// بايك من الموقع ← صف في جدول التحدي (بيتحدّث لو كان لعب قبل كده)
async function entryOf(code) {
  const bike = await bikeByCode(code);
  if (!bike) throw Object.assign(new Error("no_bike"), { code });
  const body = { model: line(bike.model, 60), year: Number(bike.year) || null, photo_url: bike.photo, status: "approved" }, back = { Prefer: "return=representation" };
  const [had] = await supa.rest(`challenge_entries?select=id&bike_code=eq.${code}&limit=1`);
  const [r] = had ? await supa.rest(`challenge_entries?id=eq.${posInt(had.id)}&select=id`, { method: "PATCH", headers: back, body }) : await supa.rest("challenge_entries?select=id", { method: "POST", headers: back, body: { ref: code, bike_code: code, name: "YJ", ...body } });
  return Number(r.id);
}

async function admin(req, res) {
  try {
    if (req.method === "GET") {
      const { list, pub } = await state(true), a = pub.daily ? await supa.rpc("challenge_day_admin", {}) : { played: {}, line: [], nets: {} };
      return send(res, 200, { ...pub, played: a.played, line: a.line.map(pubEntry), nets: a.nets, people: list.map((e) => ({ ref: e.ref, name: e.name, phone: e.phone, model: nameYear(e), may_sell: e.may_sell, site: e.site, url: /^https:\/\/([a-z]+\.)*notion\.(so|com)\//.test(e.url) ? e.url : "" })).reverse() });
    }
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");
    const b = readBody(req) || {};
    // picks: ["c762" بايك من الموقع بالكود، "e15" بايك من الدور]. فاضية = اليوم من غير جولة
    if (b.action === "day") {
      const picks = Array.isArray(b.picks) ? [...new Set(b.picks.map(String))] : null;
      if (!/^20\d\d-\d\d-\d\d$/.test(String(b.date)) || !picks || picks.some((x) => !/^[ce]\d{1,9}$/.test(x))) return fail(res, 400, "البيانات مش واضحة. حدّث الصفحة وجرّب تاني.");
      if (picks.length && picks.length !== 8) return fail(res, 400, ERR.need_eight);
      const ids = await Promise.all(picks.map((x) => (x[0] === "c" ? entryOf(Number(x.slice(1))) : Number(x.slice(1)))));
      return send(res, 200, { ok: true, day: Number(await supa.rpc("challenge_day_set", { p_date: b.date, p_entries: ids })) || 0 });
    }
    // بايك يخرج من الجولة وهي شغالة (صاحبه طلب مثلًا). بايكات الدور بتخرج من نوشن
    if (b.action === "out") {
      const r = await supa.rest(`challenge_entries?id=eq.${posInt(b.id)}&bike_code=not.is.null&status=eq.approved&select=id`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: { status: "removed" } });
      return r && r.length ? send(res, 200, { ok: true }) : fail(res, 409, "البايك ده مسجّل في التحدي. خليه «مخفي» في نوشن وهيخرج لوحده.");
    }
    return fail(res, 400, "إجراء مش معروف.");
  } catch (e) {
    if (e.message === "no_bike") return fail(res, 404, `البايك كود ${e.code} مابقاش متاح على الموقع. شيله واختار غيره.`);
    if (missing(e)) return fail(res, 503, NO_SQL, { code: "no_tables" });
    const k = Object.keys(ERR).find((x) => String(e.message || "").includes(x));
    if (k) return fail(res, 409, ERR[k]);
    console.error("[challenge] admin", e.status, e.message);
    return fail(res, 502, "حصلت مشكلة مع قاعدة البيانات. جرّب تاني.");
  }
}

module.exports = { handle, admin, netOf };
