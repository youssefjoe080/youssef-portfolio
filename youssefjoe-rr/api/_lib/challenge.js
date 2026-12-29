// «تحدي YJ» (/challenge). بيتنادى من api/mech.js و api/admin-mech.js (Vercel المجاني بيسمح بـ12 فنكشن بس، وكلهم مستخدمين).
//   GET  /api/mech?op=ch-state → الماتشات والبايكات والعدد (من غير أي رقم موبايل)
//   POST /api/mech?op=ch-join { name, phone, model, year, about, may_sell, consent, photo:"<id من /api/sell?step=photo>" }
//        → صف «مراجعة» في نفس جدول نوشن بتاع البايكات + إشعار ليوسف
//   GET/POST /api/admin-mech?sec=challenge → القرعة ومتابعة الأصوات (المفتاح بيتراجع هناك)
// الموافقة من نوشن: «الموقع» = منشور ← البايك بيدخل التحدي. مخفي أو مسح ← بيخرج.
// الجدول والأصوات في Supabase (supabase/challenge.sql). من غيره الصفحة بتجمع البايكات عادي، بس مفيش قرعة ولا تصويت.
// صوت جوجل مش بيعدّي من هنا: المتصفح بينده challenge_vote في Supabase بحساب صاحبه.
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
const missing = (e) => e.status === 404 || !!(e.data && /^(PGRST20|42P01)/.test(e.data.code || "")); // challenge.sql لسه ما اتشغّلش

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
  if (b.consent !== true) return { error: "وافق على ظهور صورة البايك واسمك الأول في التحدي." };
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

// المواعيد: تحدي كل جمعة وكل تلات، 9 بالليل بتوقيت القاهرة. التحدي 3 أيام، فالجمعة بيخلص الاتنين والتلات بيخلص الجمعة
const DAY = 864e5, CUP_DAYS = [2, 5];
function cupStarts(t0, n) {
  const wall = (t) => Date.parse(new Date(t).toLocaleString("sv-SE", { timeZone: "Africa/Cairo" }).replace(" ", "T") + "Z"), out = [];
  for (let i = 0; out.length < n; i++) {
    const w = new Date(wall(t0) + i * DAY);
    if (!CUP_DAYS.includes(w.getUTCDay())) continue;
    const want = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), 21);
    let t = want; for (let k = 0; k < 2; k++) t -= wall(t) - want;
    if (t >= t0) out.push(new Date(t).toISOString());
  }
  return out;
}
const freeFrom = (s) => Math.max(Date.parse(s.now) + 1, s.busy ? Date.parse(s.busy) : 0);
// التسجيل مفتوح لحد التحدي ده بس. لما الـ8 بتوعه يكملوا بيقفل لوحده، ولو حد خرج مكانه بيفتح. فاضي "" = مفتوح على طول
const LAST_CUP = "CH_LAST_CUP" in process.env ? process.env.CH_LAST_CUP : "2027-01-08";
const roomFor = (s, n) => Math.max(0, cupStarts(freeFrom(s), 12).filter((t) => t.slice(0, 10) <= LAST_CUP).length * 8 - n); // فاضل كام مكان قبل ما يقفل
let shut = false; // آخر حالة عرفناها، لو Supabase وقع
const freeStarts = (s) => cupStarts(freeFrom(s), Math.floor(Math.max(s.pool.length, Number(s.joined) || 0) / 8) + 3);

// الدور بترتيب التسجيل (رقم الصف في نوشن)، وبايكات الموقع اللي بيضيفها الأدمن في الآخر
const turn = (e) => (e.code ? 1e7 : 0) + Number(e.ref);
const inLine = (s) => { s.pool = (s.pool || []).sort((a, b) => turn(a) - turn(b)); return s; };

// من غير اسم صاحب البايك ولا رقمه: الرد ده مفتوح لأي حد
const pubEntry = (e) => ({ id: Number(e.id), ref: Number(e.ref), model: e.model, year: e.year || null, about: e.about || "", photo: e.photo, code: e.code || null, ...(e.out ? { out: true } : {}) });
// نتيجة آخر نهائي: التحدي الجديد بيبدأ في نفس اللحظة وبياخد مكانه في week. للتقرير اليومي. وقعت؟ الصفحة شغالة عادي من غيرها
let finalSeen = { id: 0 };
async function lastFinal(champ) {
  const [m] = await supa.rest("challenge_matches?select=id,a_id,b_id,winner_id,starts_at,ends_at&slot=eq.7&winner_id=not.is.null&order=ends_at.desc&limit=1");
  if (!m || Number(m.winner_id) !== Number(champ.id)) return null;
  if (finalSeen.id === m.id) return finalSeen.v;
  const [es, vs] = await Promise.all([supa.rest(`challenge_entries?select=id,ref,model,year,photo_url,bike_code&id=in.(${Number(m.a_id)},${Number(m.b_id)})`), supa.rest(`challenge_votes?select=entry_id&match_id=eq.${Number(m.id)}`)]);
  const n = (id) => vs.filter((v) => Number(v.entry_id) === Number(id)).length;
  finalSeen = { id: m.id, v: { a: Number(m.a_id), b: Number(m.b_id), va: n(m.a_id), vb: n(m.b_id), winner: Number(m.winner_id), starts: m.starts_at, ends: m.ends_at, entries: es.map((e) => pubEntry({ ...e, photo: e.photo_url, code: e.bike_code })) } };
  return finalSeen.v;
}
// كل حاجة سوا: نوشن (مين اشترك واتوافق عليه) + Supabase (الجدول والأصوات). أي واحد منهم يقع، التاني بيكمّل
async function state(fresh) {
  let list = null, s = null, ok = true;
  try { list = await rows(fresh); } catch (e) { console.error("[challenge] notion", e.message); list = cache.rows; ok = false; } // قايمة قديمة: للعرض بس، مانخرّجش بيها حد
  const live = (list || []).filter((e) => e.site === SITE.live && e.photo);
  if (supa.ready()) {
    try {
      s = ok ? await supa.rpc("challenge_sync", { p_rows: live.map((e) => ({ notion_id: e.key, ref: e.ref, name: e.name, model: e.model, year: e.year, about: e.about || null, photo: e.photo })) })
        : await supa.rpc("challenge_state", {});
    } catch (e) { if (!missing(e)) { console.error("[challenge] supabase", e.status, e.message); throw e; } }
  }
  if (!s && !list) throw new Error("no source");
  const voting = !!s;
  if (!s) s = { now: new Date().toISOString(), joined: live.length, champ: null, pool: live.map((e) => ({ ...e, id: e.ref })), week: null };
  inLine(s);
  // القرعة لوحدها: قبل الميعاد بيوم، لأول 8 متوافق عليهم (لو يوسف ما عملهاش بإيده)
  if (voting && s.pool.length >= 8 && Date.parse(freeStarts(s)[0]) - Date.parse(s.now) <= DAY) {
    try { await supa.rpc("challenge_draw", { p_start: freeStarts(s)[0], p_entries: s.pool.slice(0, 8).map((e) => Number(e.id)) }); console.log("[challenge] AUTO DRAW"); } catch (e) { console.warn("[challenge] auto draw", e.message); } // زائرين في نفس اللحظة: واحد بس بينجح
    s = inLine(await supa.rpc("challenge_state", {}));
  }
  const last = voting && s.champ && !(s.week && (s.week.matches || []).some((m) => m.slot === 7 && m.winner)) ? await lastFinal(s.champ).catch((e) => { console.warn("[challenge] last final", e.message); return null; }) : null;
  const wait = (list || []).filter((e) => e.site === SITE.review), pend = wait.length, starts = freeStarts({ ...s, joined: (Number(s.joined) || 0) + pend });
  const room = LAST_CUP ? roomFor(s, s.pool.length + pend) : null; shut = room === 0;
  return {
    list: list || [],
    pub: {
      ok: true, configured: true, voting, now: s.now, next_start: starts[0], starts, joined: (Number(s.joined) || 0) + pend, ...(room === null ? {} : { room }),
      pool: s.pool.map(pubEntry), queue: [...s.pool, ...wait.map((e) => ({ ref: e.ref, wait: true }))].sort((a, b) => turn(a) - turn(b)).map((e) => (e.wait ? { wait: true } : pubEntry(e))), // queue: الدور كله، واللي مستني موافقة مكانه محجوز من غير أي بيانات
      champ: s.champ ? pubEntry(s.champ) : null, ...(last ? { last } : {}),
      week: s.week ? { id: Number(s.week.id), starts: s.week.starts, matches: s.week.matches || [], entries: (s.week.entries || []).map(pubEntry) } : null,
      next: (s.next || []).map((w) => ({ id: Number(w.id), starts: w.starts, entries: (w.entries || []).map(pubEntry) })),
    },
  };
}

const DUP = "بايكك متسجّل عندنا في التحدي الجاي خلاص. لو عايز تغيّر حاجة ابعتلنا على واتساب.";
const SHUT = "التسجيل وقف دلوقتي، الأماكن كلها اتملت. تابعنا على تيك توك علشان تعرف أول ما نفتح تاني.";
async function join(req, res) {
  if (!originOk(req)) return fail(res, 403, "الطلب لازم يتبعت من صفحة التحدي على الموقع.");
  const b = readBody(req);
  if (!b) return fail(res, 400, "البيانات مش واضحة. جرّب تاني.");
  if (b.website) return send(res, 200, { ok: true, ref: 0 }); // فخ للبوتات
  const { v, error, code } = validate(b);
  if (error) return fail(res, 400, error, { code });
  if (throttled("j" + ipOf(req), 20, 60 * 60 * 1000)) return fail(res, 429, "محاولات كتير. استنى شوية وجرّب تاني.");
  try {
    // الرقم ده عنده بايك مستني موافقة، أو متوافق عليه ولسه مالعبش؟
    const st = await state(true).catch(() => null), list = st ? st.list : await rows(), waiting = st && new Set(st.pub.pool.map((e) => e.ref)); // Supabase واقع؟ الاشتراك شغال برضه
    if (list.some((e) => e.phone === v.phone && (e.site === SITE.review || (e.site === SITE.live && (!waiting || waiting.has(e.ref)))))) return fail(res, 409, DUP, { code: "dup" });
    const room = st ? st.pub.room : shut ? 0 : undefined; if (room === 0) return fail(res, 409, SHUT, { code: "shut" });
    const up = await getUpload(v.photo).catch(() => null);
    if (!up || up.status !== "uploaded" || !/^image\/jpe?g$/.test(String(up.content_type || ""))) return fail(res, 422, "الصورة محتاجة تترفع تاني.", { code: "photo" });
    const what = nameYear(v), first = v.name.split(" ")[0];
    const n = st ? st.pub.joined : 0, w = st && st.pub.week, starts = st && st.pub.starts[Math.floor(n / 8)], later = !!st && (n >= 8 || !!(w && Date.parse(w.matches[6].ends) > Date.parse(st.pub.now))); // مكانه مش في أول تحدي جاي؟ بنقوله الميعاد
    const props = {
      [P.title]: { title: [{ type: "text", text: { content: `${SECTION}: ${what}`.slice(0, 120) } }] },
      [P.phone]: { phone_number: v.phone },
      [P.section]: richText(SECTION), [P.source]: richText("صفحة تحدي YJ"),
      [P.status]: { select: { name: "جديد" } }, [P.site]: { select: { name: SITE.review } }, [P.kind]: { select: { name: KIND.challenge } },
      [P.siteData]: richText(JSON.stringify({ challenge: true, name: first, model: v.model, year: v.year, about: v.about, may_sell: v.may_sell })),
      [P.photos]: { files: [{ type: "file_upload", file_upload: { id: v.photo }, name: "photo-1.jpg" }] },
      [P.notes]: richText([`- الاسم: ${v.name}`, `- البايك: ${what}`, v.about && `- كلمته: ${v.about}`, `- ممكن يبيع لو جاله عرض كويس: ${v.may_sell ? "أيوه" : "لأ"}`, "- مشترك في تحدي YJ (تصويت)، مش معروض للبيع"].filter(Boolean).join("\n")),
      [P.next]: richText("افتح الصورة واتأكد إن النمرة مش باينة. لو تمام غيّر «الموقع» لـ منشور، والبايك هيظهر في صفحة التحدي. مش عايزه؟ غيّره لـ مخفي."),
    };
    const ds = await dataSourceId();
    const page = await notion("/pages", "POST", { parent: { type: "data_source_id", data_source_id: ds }, properties: props }, { timeout: 15000, retries: 0 }); // من غير إعادة: علشان مفيش صف مكرر
    const ref = Number(page.properties && page.properties[P.code] && page.properties[P.code].unique_id && page.properties[P.code].unique_id.number) || 0;
    cache.at = 0;
    const sent = await notifyOwner(page.id, `🏁 بايك جديد للتحدي #${ref}: ${what}، ${v.name}${v.may_sell ? " (ممكن يبيع لو جاله عرض كويس)" : ""}. افتح الصورة، ولو تمام غيّر «الموقع» لـ منشور. ${later ? `مكانه في تحدي ${new Date(starts).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long" }).replace("،", "")}. ` : ""}شاركوا لحد دلوقتي: ${(st ? st.pub.joined : list.length) + 1}${room === 1 ? ". 🔒 ده كان آخر مكان، والتسجيل قفل لوحده" : ""}`);
    console.log(`[challenge] JOIN ref=${ref} notify=${sent || "none"}`);
    return send(res, 200, { ok: true, ref, name: first, ...(later ? { starts } : {}), ...(room === undefined ? {} : { room: room - 1 }) });
  } catch (e) {
    console.error("[challenge] join", e.status, e.message, (e.detail && e.detail.message) || "");
    if (e.detail && /file_upload/i.test(String(e.detail.message || ""))) return fail(res, 422, "الصورة محتاجة تترفع تاني.", { code: "photo" });
    return fail(res, 502);
  }
}

async function handle(req, res, op) {
  if (req.method === "GET" && op === "ch-state") {
    if (!process.env.NOTION_TOKEN) return send(res, 200, { ok: true, configured: false });
    try { return send(res, 200, (await state()).pub, true); } catch (e) { return fail(res, 502); }
  }
  if (req.method !== "POST" || op !== "ch-join") return fail(res, 405, "Method not allowed");
  if (!process.env.NOTION_TOKEN) return fail(res, 503);
  return join(req, res);
}

// ---------- الأدمن (المفتاح اتراجع في api/admin-mech.js) ----------
const ERR = {
  need_eight: "لازم 8 بايكات متوافق عليهم ولسه مالعبوش.", start_in_past: "الميعاد ده فات. اختار ميعاد جاي.",
  week_overlap: "فيه تحدي تاني في نفس الأيام.", week_started: "التحدي بدأ خلاص، مينفعش يتلغي.",
  bad_match: "البايك ده مش في الماتش ده.", not_started: "الماتش لسه ما بدأش.", match_over: "الماتش خلص.",
};
const posInt = (x) => { const n = Number(x); return Number.isInteger(n) && n > 0 ? n : 0; };

async function bikeByCode(code) {
  let list = null;
  try { list = require("../../bikes.js").BIKES; } catch (e) { list = null; }
  if (!list) { const src = await (await fetch(`${HOME}/bikes.js`)).text(); list = new Function(`${src}\n;return BIKES;`)(); }
  const b = list.find((x) => x.code === code && x.status === "available");
  if (b) return { model: `${b.brand} ${cleanModel(b)}`, year: b.year, photo: `/images/bikes/${code}-1.webp` };
  const l = (await getLive()).find((x) => x.code === code);
  return l ? { model: `${l.brand} ${cleanModel(l)}`, year: l.year, photo: l.photos[0] } : null;
}

async function admin(req, res) {
  try {
    if (req.method === "GET") {
      const { list, pub } = await state(true), wa = {};
      const votes = pub.week ? await supa.rest(`challenge_votes?select=match_id,via&match_id=in.(${pub.week.matches.map((m) => m.id).join(",")})&via=eq.whatsapp&limit=10000`) : [];
      (votes || []).forEach((x) => { wa[x.match_id] = (wa[x.match_id] || 0) + 1; });
      return send(res, 200, { ...pub, wa, people: list.map((e) => ({ ref: e.ref, name: e.name, phone: e.phone, model: nameYear(e), may_sell: e.may_sell, site: e.site, url: /^https:\/\/([a-z]+\.)*notion\.(so|com)\//.test(e.url) ? e.url : "" })).reverse() });
    }
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");
    const b = readBody(req) || {};
    if (b.action === "remove") { // بايك من الموقع بس. اللي من نوشن بيخرج من نوشن
      const r = await supa.rest(`challenge_entries?id=eq.${posInt(b.id)}&bike_code=not.is.null&status=eq.approved&select=id`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: { status: "removed" } });
      return r && r.length ? send(res, 200, { ok: true }) : fail(res, 409, "البايك ده خرج خلاص.");
    }
    if (b.action === "add") {
      const code = posInt(b.code), bike = code ? await bikeByCode(code) : null;
      if (!bike) return fail(res, 404, "مفيش بايك متاح بالكود ده على الموقع.");
      const { pub } = await state(true);
      if (!pub.voting) return fail(res, 503, "شغّل ملف supabase/challenge.sql في Supabase الأول.", { code: "no_tables" });
      if (pub.pool.some((e) => e.code === code) || (pub.week && pub.week.entries.some((e) => e.code === code))) return fail(res, 409, "البايك ده موجود في التحدي خلاص.");
      await supa.rest("challenge_entries", { method: "POST", headers: { Prefer: "return=minimal" }, body: { ref: code, bike_code: code, name: "YJ", model: line(bike.model, 60), year: Number(bike.year) || null, photo_url: bike.photo } });
      return send(res, 200, { ok: true, model: bike.model });
    }
    if (b.action === "draw") {
      const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(posInt).filter(Boolean))] : [], t = Date.parse(b.start);
      if (ids.length !== 8) return fail(res, 400, ERR.need_eight);
      if (!Number.isFinite(t)) return fail(res, 400, "اختار ميعاد أول ماتش.");
      return send(res, 200, { ok: true, week: Number(await supa.rpc("challenge_draw", { p_start: new Date(t).toISOString(), p_entries: ids })) });
    }
    if (b.action === "undraw") { await supa.rpc("challenge_undraw", { p_week: posInt(b.week) }); return send(res, 200, { ok: true }); }
    if (b.action === "wa" && process.env.CH_WA_VOTES === "1") { // تصويت الواتساب ملغي من 29 ديسمبر. متساب للاختبارات وبس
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

module.exports = { handle, admin, phoneOf, validate, cupStarts };
