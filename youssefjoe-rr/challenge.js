// ====== «تحدي YJ» (/challenge) ======
// الحالة من /api/mech?op=ch-state. صوت جوجل: challenge_vote في Supabase بحساب صاحبه (الحماية هناك مش هنا).
(function () {
  const root = document.getElementById("ch");
  if (!root) return;
  const board = $("#chBoard"), dlg = $("#chDlg");
  const SB_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js";
  const MAX_PHOTO = 3 * 1024 * 1024, WA_CLOSE = 3600e3; // صوت الواتساب بيقفل قبل النهاية بساعة
  const LINK = "https://www.yj-motor.space/challenge";
  // جوجل بيرفض تسجيل الدخول من المتصفح اللي جوه انستجرام وفيسبوك وتيك توك
  const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|trill_|BytedanceWebview|TikTok/i.test(navigator.userAgent);
  const say = (t) => { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove("show"), 2600); };
  const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* وضع التصفح الخاص */ } } };

  let S = null, skew = 0, mine = {}, results = {}; // results: العدد اللي رجع مع صوتي (أحدث من كاش الصفحة)
  const now = () => Date.now() + skew;
  const cairo = (iso, o) => new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", ...o });
  const dayTxt = (iso) => cairo(iso, { weekday: "long", day: "numeric", month: "long" }).replace("،", "");
  const hourTxt = (iso) => { const h = +new Date(iso).toLocaleString("en-US", { timeZone: "Africa/Cairo", hour: "numeric", hourCycle: "h23" }), m = +new Date(iso).toLocaleString("en-US", { timeZone: "Africa/Cairo", minute: "numeric" }); return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 5 || h >= 19 ? "بالليل" : h < 12 ? "الصبح" : h < 17 ? "الضهر" : "المغرب"}`; };
  const full = (e) => `${e.model}${e.year && !e.model.includes(e.year) ? " " + e.year : ""}`;
  // اسم قصير للأماكن الضيقة: من غير الماركة والأقواس
  const short = (e) => e.model.replace(/\s*\([^)]*\)/g, "").replace(/^(honda|yamaha|suzuki|kawasaki|bmw|ktm|benelli|ducati|triumph|harley[- ]davidson|aprilia|sym|bajaj|tvs)\s+(?=\S)/i, "") || e.model;
  const by = (e) => (e.code ? `<a href="/b/${e.code}">معروض للبيع، شوفه</a>` : `بايك ${esc(e.name)}`);
  const ROUND = (slot) => (slot <= 4 ? "ربع النهائي" : slot <= 6 ? "نص النهائي" : "النهائي");
  const votesN = (n) => (n === 1 ? "صوت واحد" : n === 2 ? "صوتين" : n >= 3 && n <= 10 ? `${n} أصوات` : `${n.toLocaleString("en-US")} صوت`);
  const bikesN = (n) => (n === 1 ? "بايك واحد" : n === 2 ? "بايكين" : n <= 10 ? `${n} بايكات` : `${n} بايك`);

  // ---------- الحالة ----------
  async function load() {
    const r = await fetch("/api/mech?op=ch-state"); const d = await r.json();
    if (!d.ok) throw new Error(d.error || "state");
    if (d.configured) { S = d; const at = Date.parse(d.now); if (Math.abs(at - Date.now()) > 90e3) skew = at - Date.now(); }
    return d;
  }
  const entry = (id) => (S.week && S.week.entries.find((e) => e.id === id)) || null;
  const liveMatch = () => (S.week ? S.week.matches.find((m) => !m.winner && Date.parse(m.starts) <= now() && now() < Date.parse(m.ends)) : null);
  // الكاش متأخر ثواني عن صوتي؟ منعرضش صفر لحد لسه مصوّت
  const counts = (m) => { const r = results[m.id]; if (r && r.va + r.vb > m.va + m.vb) return r; return mine[m.id] && !(mine[m.id] === m.a ? m.va : m.vb) ? { va: m.va + (mine[m.id] === m.a), vb: m.vb + (mine[m.id] === m.b) } : m; };
  const pct = (m) => { const c = counts(m), t = c.va + c.vb; const a = t ? Math.round((c.va / t) * 100) : 50; return { a, b: 100 - a, va: c.va, vb: c.vb, t }; };
  const waSent = (id) => (store.get("ch_wa") || {})[id];

  const pic = (e, eager) => `<img src="${esc(e.photo)}" alt="${esc(full(e))}"${eager ? "" : ' loading="lazy"'} decoding="async" />`;
  const cardBtn = (e) => `<button type="button" class="ch-link" data-card="${e.id}">كارت البايك للاستوري</button>`;

  // ---------- 1) لسه بنجمع ----------
  function collecting() {
    const got = S.pool.slice(0, 8), left = 8 - got.length;
    const slots = Array.from({ length: 8 }, (_, i) => got[i]
      ? `<li class="on"><button type="button" data-card="${got[i].id}" aria-label="كارت ${esc(full(got[i]))}">${pic(got[i], true)}<b dir="ltr">${esc(short(got[i]))}</b></button></li>`
      : `<li><a href="#join" aria-label="مكان ${i + 1} فاضي، دخّل بايكك"><span aria-hidden="true">${i + 1}</span></a></li>`).join("");
    return `<div class="ch-box">
      <h2>${left ? "لسه بنجمع الـ8 موتوسيكلات" : "الـ8 موتوسيكلات كملوا"}</h2>
      <p class="ch-lead">${left ? (left === 8 ? "الأماكن الـ8 لسه فاضية. ابعت بايكك وخد مكانك." : `فاضل ${left === 1 ? "مكان واحد" : left === 2 ? "مكانين" : left + " أماكن"}.`) : "بنجهّز القرعة. لسه تقدر تشترك، وبايكك يدخل الأسبوع اللي بعده."}</p>
      <dl class="ch-facts">
        <div><dt>شاركوا لحد دلوقتي</dt><dd>${S.joined ? bikesN(S.joined) : "لسه محدش"}</dd></div>
        <div><dt>أول ماتش</dt><dd>${dayTxt(S.next_start)}<small>الساعة ${hourTxt(S.next_start)}</small></dd></div>
      </dl>
      <ol class="ch-slots">${slots}</ol>
      <a class="btn btn-primary ch-go" href="#join">دخّل بايكك التحدي</a>
    </div>`;
  }

  // ---------- 2) القرعة اتعملت ولسه ما بدأش ----------
  function upcoming() {
    const m = S.week.matches[0];
    return `<div class="ch-box">
      <div class="ch-line"><b>أول ماتش ${dayTxt(m.starts)}، الساعة ${hourTxt(m.starts)}</b><span class="ch-clock">يبدأ بعد <bdi dir="ltr" data-to="${m.starts}"></bdi></span></div>
      ${versus(m, false)}
    </div>`;
  }

  // ---------- 3) الماتش الشغال ----------
  function side(m, e, k, mode) {
    if (!e) return `<div class="ch-side"></div>`;
    const p = pct(m), voted = mine[m.id] === e.id, wa = waSent(m.id) === e.id;
    return `<div class="ch-side${voted || wa ? " mine" : ""}">
      <div class="ch-pic">${pic(e, true)}${voted ? `<span class="ch-tag">صوتك</span>` : ""}</div>
      <b class="ch-name" dir="ltr">${esc(full(e))}</b>
      <small class="ch-by">${by(e)}</small>
      ${mode === "vote" ? `<button type="button" class="btn btn-primary" data-vote="${e.id}">صوّت له</button>` : ""}
      ${mode === "res" ? `<span class="ch-num"><b>${p[k]}%</b> <small>${votesN(p["v" + k])}</small></span>` : ""}
      ${cardBtn(e)}
    </div>`;
  }
  function versus(m, live) {
    const a = entry(m.a), b = entry(m.b), seen = !!mine[m.id] || !!waSent(m.id), mode = !live ? "" : seen ? "res" : "vote", p = pct(m);
    return `<div class="ch-vs">${side(m, a, "a", mode)}<span class="ch-x" aria-hidden="true">ضد</span>${side(m, b, "b", mode)}</div>
      ${mode === "res" ? `<div class="ch-bar" role="img" aria-label="${esc(full(a))} ${p.a}%، ${esc(full(b))} ${p.b}%"><i style="width:${p.a}%"></i></div>` : ""}`;
  }
  function live(m) {
    const seen = !!mine[m.id] || !!waSent(m.id), p = pct(m);
    const note = mine[m.id] ? "صوتك اتسجّل. ابعت الماتش لصحابك قبل ما الوقت يخلص."
      : waSent(m.id) ? "صوتك بيتحسب أول ما نستلم رسالتك على الواتساب." : p.t ? `${votesN(p.t)} لحد دلوقتي. صوّت وشوف مين سابق.` : "لسه محدش صوّت. ابدأ إنت.";
    return `<div class="ch-box">
      <div class="ch-line"><b>${ROUND(m.slot)}${m.slot < 7 ? ` · ماتش ${m.slot <= 4 ? m.slot : m.slot - 4}` : ""}</b><span class="ch-clock">باقي <bdi dir="ltr" data-to="${m.ends}"></bdi></span></div>
      ${versus(m, true)}
      <p class="ch-note">${note}${!mine[m.id] && waSent(m.id) ? ` <button type="button" class="ch-link" data-again="${m.id}">ما بعتش الرسالة؟ صوّت تاني</button>` : ""}</p>
      <button type="button" class="btn ${seen ? "btn-light" : "btn-ghost"} ch-go" id="chShare">ابعت الماتش لصحابك</button>
    </div>`;
  }

  // ---------- 4) الأسبوع خلص ----------
  function champion(e) {
    return `<div class="ch-box ch-champ"><div class="ch-pic">${pic(e, true)}</div>
      <div><span class="ch-tag">بايك الأسبوع</span><h2 dir="ltr">${esc(full(e))}</h2><p class="ch-by">${by(e)}</p>${cardBtn(e)}</div></div>`;
  }

  function table() {
    const sec = $("#chTableSec"); sec.hidden = !S.week; if (!S.week) return;
    let round = "";
    $("#chTable").innerHTML = S.week.matches.map((m) => {
      const a = entry(m.a), b = entry(m.b), on = liveMatch() === m, done = !!m.winner, p = pct(m), r = ROUND(m.slot), head = r !== round ? `<li class="ch-round">${r}</li>` : ""; round = r;
      const from = { 5: [1, 2], 6: [3, 4], 7: [1, 2] }[m.slot];
      const who = (e, i) => (e ? `<span class="ch-who${m.winner === e.id ? " win" : ""}${done && m.winner !== e.id ? " lost" : ""}">${pic(e)}<b dir="ltr">${esc(short(e))}</b>${done ? `<small>${e.out ? "خرج" : p.t ? p[i ? "b" : "a"] + "%" : "من غير أصوات"}</small>` : ""}</span>`
        : `<span class="ch-who tbd"><i aria-hidden="true"></i><b>كسبان ${m.slot === 7 ? "نص النهائي" : "ماتش"} ${from[i]}</b></span>`);
      return `${head}<li class="ch-row${on ? " on" : ""}"><small>${dayTxt(m.starts)}${on ? " · شغال دلوقتي" : ""}</small><div>${who(a, 0)}<em>ضد</em>${who(b, 1)}</div></li>`;
    }).join("");
  }

  function render() {
    const m = liveMatch(), soon = S.week && Date.parse(S.week.starts) > now(), over = S.week && !m && !soon;
    let h = "";
    if (m) h = live(m);
    else if (soon) h = upcoming();
    else { if (S.champ && over) h = champion(S.champ); h += collecting(); }
    board.innerHTML = h;
    $("#chJoinH").textContent = S.week && !over ? "دخّل بايكك الأسبوع الجاي" : "دخّل بايكك التحدي";
    table(); tick();
  }

  // العدّ التنازلي. لما يوصل صفر بنجيب الحالة من جديد
  let asked = 0;
  function tick() {
    document.querySelectorAll("#chBoard [data-to]").forEach((el) => {
      const s = Math.max(0, Math.floor((Date.parse(el.dataset.to) - now()) / 1000)), d = Math.floor(s / 86400), z = (n) => String(n).padStart(2, "0");
      el.textContent = `${z(Math.floor(s / 3600) % 24)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`;
      if (d) el.textContent = `${d === 1 ? "يوم" : d === 2 ? "يومين" : d <= 10 ? d + " أيام" : d + " يوم"} و${el.textContent}`;
      el.dir = d ? "rtl" : "ltr";
      if (!s && now() - asked > 8000) { asked = now(); setTimeout(refresh, 1500); }
    });
  }
  setInterval(tick, 1000);
  const refresh = () => load().then((d) => { if (d.configured && !dlg.open) render(); }).catch(() => {});
  setInterval(() => { if (!document.hidden && S && liveMatch()) refresh(); }, 30000);

  // ---------- التصويت ----------
  let sb = null;
  async function client() {
    if (sb) return sb;
    if (!window.supabase) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = SB_LIB; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    const cfg = await (await fetch("/api/config", { cache: "no-store" })).json();
    if (!cfg.url || !cfg.anonKey) throw new Error("config");
    return (sb = window.supabase.createClient(cfg.url, cfg.anonKey));
  }
  const hasSession = () => { try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch (e) { return false; } };
  const VERR = { not_started: "الماتش لسه ما بدأش.", match_over: "الماتش ده خلص. صوّت في اللي بعده.", google_required: "لازم تدخل بحساب جوجل علشان تصوّت.", bad_match: "الماتش اتغيّر. حدّثنا الصفحة، جرّب تاني." };

  async function cast(match, id) {
    const c = await client(), { data: { session } } = await c.auth.getSession();
    if (!session) return false;
    const { data, error } = await c.rpc("challenge_vote", { p_match: match, p_entry: id });
    if (error) {
      const k = Object.keys(VERR).find((x) => String(error.message).includes(x));
      if (/login_required|JWT/i.test(error.message)) return false;
      say(k ? VERR[k] : "صوتك ما اتسجّلش. جرّب تاني."); if (k) refresh();
      return true;
    }
    mine[match] = Number(data.mine); results[match] = { va: Number(data.va), vb: Number(data.vb) };
    if (dlg.open) dlg.close();
    render(); sale(entry(mine[match]));
    say(data.fresh ? "صوتك اتسجّل" : "إنت مصوّت في الماتش ده قبل كده");
    return true;
  }
  async function vote(id) {
    const m = liveMatch(); if (!m) return refresh();
    if (hasSession()) { try { if (await cast(m.id, id)) return; } catch (e) { console.warn("[challenge] vote", e); say("النت ضعيف. جرّب تاني."); return; } }
    ask(m, id);
  }

  const close = `<button type="button" class="ch-close" data-close aria-label="قفل">×</button>`;
  const open = (h) => { dlg.innerHTML = close + h; if (!dlg.open) dlg.showModal(); };
  function ask(m, id) {
    const e = entry(id), waOpen = Date.parse(m.ends) - now() > WA_CLOSE;
    const msg = `السلام عليكم، صوتي في تحدي YJ\nالماتش: ${full(entry(m.a))} ضد ${full(entry(m.b))}\nصوتي لـ ${full(e)} (بايك رقم ${e.id})`;
    const wa = waOpen ? `<a class="btn btn-wa" id="chWa" target="_blank" rel="noopener" href="${waLink(msg)}">${WA_SVG}<span>${IN_APP ? "صوّت على الواتساب" : "معنديش جوجل، أصوّت بالواتساب"}</span></a>` : `<p class="ch-note">تصويت الواتساب قفل للماتش ده. ${IN_APP ? "افتح الصفحة في المتصفح وصوّت بجوجل." : "صوّت بجوجل."}</p>`;
    open(`<h2 id="chDlgH">صوتك لـ <bdi dir="ltr">${esc(full(e))}</bdi></h2>
      <p class="ch-lead">صوت واحد ليك في كل ماتش، علشان محدش يغش.</p>
      ${IN_APP ? `${wa}<p class="ch-note">جوجل مش بيفتح من جوه التطبيق ده. عايز تصوّت بجوجل؟ دوس <b>•••</b> فوق واختار «افتح في المتصفح».</p><button type="button" class="btn btn-ghost" id="chCopy">انسخ لينك الصفحة</button>`
        : `<button type="button" class="btn btn-light" id="chGoogle">${G}<span>صوّت بحساب جوجل</span></button>${wa}`}`);
    const g = $("#chGoogle"), w = $("#chWa"), cp = $("#chCopy");
    if (g) g.onclick = async () => {
      g.disabled = true;
      try {
        store.set("ch_vote", { m: m.id, e: id, at: Date.now() });
        const { error } = await (await client()).auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/challenge" } });
        if (error) throw error;
      } catch (x) { console.warn("[challenge] login", x); store.set("ch_vote", null); g.disabled = false; say("الدخول بجوجل مش شغال دلوقتي. جرّب الواتساب."); }
    };
    if (w) w.addEventListener("click", () => { const s = store.get("ch_wa") || {}; s[m.id] = id; store.set("ch_wa", s); setTimeout(() => { if (dlg.open) dlg.close(); render(); sale(e); }, 400); });
    if (cp) cp.onclick = () => copy(LINK, cp);
  }
  const G = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.6z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9a7 7 0 0 1-10.4-3.7H1.7v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.5 14.1a6.9 6.9 0 0 1 0-4.4v-3H1.7a11.5 11.5 0 0 0 0 10.4z"/><path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.7 6.7l3.8 3A6.9 6.9 0 0 1 12 5.1z"/></svg>`;
  async function copy(t, b) { try { await navigator.clipboard.writeText(t); b.textContent = "اتنسخ"; } catch (e) { prompt("انسخ اللينك:", t); } }

  function share() {
    const m = liveMatch(); if (!m) return;
    const t = `${full(entry(m.a))} ضد ${full(entry(m.b))} في تحدي YJ. صوّت للأحسن:`;
    if (navigator.share) navigator.share({ text: t, url: LINK }).catch(() => {});
    else location.href = `https://wa.me/?text=${encodeURIComponent(t + "\n" + LINK)}`;
  }

  // ---------- كارت الاستوري (1080×1920) ----------
  const loadPic = (url) => new Promise((ok, no) => { const i = new Image(), out = /^https?:/.test(url) && !url.startsWith(location.origin); if (out) i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => no(new Error("photo")); i.src = out ? url + "?card=1" : url; });
  async function drawCard(e, champ) {
    const W = 1080, H = 1920, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W; c.height = H;
    const F = (w, s) => `${w} ${s}px Alexandria, sans-serif`;
    const [im] = await Promise.all([loadPic(e.photo), document.fonts.load(F(800, 60), "تحدي"), document.fonts.load(F(800, 60), "YJ 600"), document.fonts.load(`900 60px "YJ Logo"`, "YJ")]);
    const cover = (x, y, w, h, fy) => { const k = Math.max(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; g.drawImage(im, x + (w - iw) / 2, y + (h - ih) * fy, iw, ih); };
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
    g.fillStyle = "#0b0b0d"; g.fillRect(0, 0, W, H);
    // خلفية من نفس الصورة، ضبابية وغامقة
    g.save(); if ("filter" in g) { g.filter = "blur(50px) brightness(.32)"; cover(-80, -80, W + 160, H + 160, .5); } g.restore();
    // اللوجو
    g.save(); g.translate(W / 2, 236); g.transform(1, 0, -.12, 1, 0, 0); g.fillStyle = "#e11d2e"; rr(-92, -62, 184, 124, 30); g.fill(); g.restore();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `900 84px "YJ Logo", sans-serif`; g.direction = "ltr";
    { const t = g.measureText("YJ"); g.save(); g.translate(W / 2 + (t.actualBoundingBoxLeft - t.actualBoundingBoxRight) / 2 - .1 * t.actualBoundingBoxAscent, 236 + (t.actualBoundingBoxAscent - t.actualBoundingBoxDescent) / 2); g.transform(1, 0, -.2, 1, 0, 0); g.fillText("YJ", 0, 0); g.restore(); }
    g.textBaseline = "middle";
    // الصورة: البايك العريض بيبان كله
    const x = 60, w = W - 120, h = Math.round(Math.min(900, Math.max(690, (w * im.height) / im.width))), y = 346 + Math.round((900 - h) / 2);
    g.save(); rr(x, y, w, h, 44); g.clip(); cover(x, y, w, h, .5); g.restore();
    // البادج فوق حرف الصورة
    g.direction = "rtl"; g.font = F(700, 42); const tag = champ ? "بايك الأسبوع" : "مشارك في تحدي YJ", tw = g.measureText(tag).width + 76;
    g.fillStyle = champ ? "#f7c65b" : "#e11d2e"; rr(W / 2 - tw / 2, y + h - 44, tw, 88, 44); g.fill(); g.fillStyle = champ ? "#1a1203" : "#fff"; g.fillText(tag, W / 2, y + h + 2);
    // الموديل: بيصغر لحد ما يكفي السطر
    const name = full(e); let fs = 92; g.direction = "ltr"; do { g.font = F(800, fs); fs -= 4; } while (g.measureText(name).width > W - 130 && fs > 40);
    g.fillStyle = "#fff"; g.fillText(name, W / 2, y + h + 128);
    g.direction = "rtl"; g.fillStyle = "#c9c9d2"; g.font = F(500, 44); if (!e.code) g.fillText(`بايك ${e.name}`, W / 2, y + h + 206);
    g.fillStyle = "#fff"; g.font = F(700, 48); g.fillText(champ ? "كسب التحدي بأصواتكم" : "صوّتولي على", W / 2, 1546);
    g.direction = "ltr"; g.fillStyle = "#ff5261"; g.font = F(700, 46); g.fillText("yj-motor.space/challenge", W / 2, 1614);
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", .92));
  }
  let cardUrl = "";
  async function showCard(id) {
    const e = [...((S.week && S.week.entries) || []), ...S.pool, ...(S.champ ? [S.champ] : [])].find((x) => x.id === id); if (!e) return;
    open(`<h2 id="chDlgH">كارت <bdi dir="ltr">${esc(full(e))}</bdi></h2><div class="ch-card"><p>بنجهّز الكارت…</p></div>`);
    try {
      const champ = !!S.champ && S.champ.id === id, file = new File([await drawCard(e, champ)], `yj-challenge-${id}.jpg`, { type: "image/jpeg" });
      if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(file);
      const can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      dlg.querySelector(".ch-card").innerHTML = `<img src="${cardUrl}" width="1080" height="1920" alt="كارت ${esc(full(e))} للاستوري" />
        ${can ? `<button type="button" class="btn btn-primary">نزّله استوري</button>` : ""}<a class="btn btn-ghost" download="yj-challenge-${id}.jpg" href="${cardUrl}">احفظ الصورة</a><p class="ch-note">أو دوس دوسة طويلة على الصورة واحفظها.</p>`;
      const b = dlg.querySelector(".ch-card button"); if (b) b.onclick = () => navigator.share({ files: [file] }).catch(() => {});
    } catch (x) { console.warn("[challenge] card", x); dlg.querySelector(".ch-card").innerHTML = `<p>الكارت ما اتجهّزش. جرّب تاني.</p>`; }
  }

  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-vote], [data-card], [data-close], [data-again], #chShare"); if (!t) return;
    if (t.dataset.vote) vote(Number(t.dataset.vote));
    else if (t.dataset.card) showCard(Number(t.dataset.card));
    else if (t.dataset.again) { const s = store.get("ch_wa") || {}; delete s[t.dataset.again]; store.set("ch_wa", s); render(); }
    else if (t.id === "chShare") share();
    else dlg.close();
  });
  dlg.addEventListener("click", (ev) => { if (ev.target === dlg) dlg.close(); });

  // ---------- بايكات للبيع: شبه اللي صوّت له، وإلا الأحدث ----------
  function sale(like) {
    const live = bikes.filter((b) => b.status === "available"), box = $("#chSale"); if (!live.length) return;
    const words = like ? norm(full(like)).split(" ").filter((w) => w.length > 1 && !/^(19|20)\d\d$/.test(w)) : [];
    const score = (b) => words.reduce((n, w) => n + (b._words.includes(w) ? 2 : b._hay.includes(w) ? 1 : 0), 0);
    const list = live.filter((b) => !like || b.code !== like.code).map((b) => [score(b), b]).sort((x, y) => y[0] - x[0] || y[1].code - x[1].code);
    const near = like && list[0][0] > 0;
    $("#chSaleH").textContent = near ? "عجبك؟ دول شبهه وللبيع" : "بايكات للبيع عندنا";
    box.innerHTML = ""; list.slice(0, 8).forEach(([, b]) => box.appendChild(card(b)));
    $("#chSaleSec").hidden = false;
    if (like) $("#chTableSec").after($("#chSaleSec")); // بعد التصويت: قدامه على طول
  }

  // ---------- الاشتراك ----------
  const form = $("#chForm"), err = $("#chErr"), add = $("#chPhotoAdd"), list = $("#chPhotoList"), btn = form.querySelector(".sp-send");
  let photo = null, prev = "", busy = false;
  const showErr = (t, el) => { err.textContent = t; err.hidden = false; (el || err).scrollIntoView({ block: "center", behavior: "smooth" }); if (el && el.focus) el.focus({ preventScroll: true }); };
  function drawPhoto() {
    if (prev) URL.revokeObjectURL(prev); prev = photo ? URL.createObjectURL(photo) : "";
    list.innerHTML = photo ? `<div class="ch-prev"><img src="${prev}" alt="صورة بايكك" /><button type="button" class="btn btn-ghost">غيّر الصورة</button></div>` : "";
    add.hidden = !!photo;
    if (photo) list.querySelector("button").onclick = () => { photo = null; drawPhoto(); add.querySelector("input").click(); };
  }
  add.querySelector("input").onchange = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) return showErr("اختار صورة، مش ملف تاني.");
    if (f.size > 30 * 1024 * 1024) return showErr("الصورة كبيرة أوي. جرّب صورة تانية.");
    err.hidden = true; photo = f; drawPhoto();
  };
  async function toJpeg(file, max, q) {
    let src; try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { src = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; }); }
    const w = src.width, h = src.height, k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); if (src.close) src.close();
    return { min: Math.min(w, h), blob: await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", q)) };
  }
  const post = async (op, body) => { const r = await fetch("/api/mech?op=" + op, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); try { return await r.json(); } catch (e) { return { ok: false, error: "حصلت مشكلة عندنا. جرّب تاني بعد دقيقة." }; } };
  form.onsubmit = async (e) => {
    e.preventDefault(); if (busy) return; err.hidden = true;
    const f = form.elements, d = { model: f.model.value.trim(), year: f.year.value.trim(), name: f.name.value.trim(), phone: f.phone.value.trim(), about: f.about.value.trim(), consent: f.consent.checked, may_sell: f.may_sell.checked, website: f.website.value };
    if (!photo) return showErr("اختار صورة بايكك الأول.", add);
    if (d.model.length < 2) return showErr("اكتب موديل البايك.", f.model);
    if (d.name.length < 2) return showErr("اكتب اسمك.", f.name);
    if (!d.phone) return showErr("اكتب رقم موبايلك.", f.phone);
    if (!d.consent) return showErr("علّم على الموافقة الأول.", f.consent);
    busy = true; btn.disabled = true; const label = btn.textContent;
    try {
      btn.textContent = "بنجهّز الصورة…";
      let p; try { p = await toJpeg(photo, 1600, .86); if (p.blob.size > MAX_PHOTO) p = await toJpeg(photo, 1200, .78); } catch (x) { return showErr("مقدرناش نقرا الصورة. جرّب صورة تانية."); }
      if (p.min < 500) return showErr("الصورة صغيرة ومش هتبان حلو. ارفع الصورة الأصلية.");
      btn.textContent = "بنرفع الصورة…";
      const s1 = await post("ch-start", { ...d, photo: { size: p.blob.size } }); if (!s1.ok) return showErr(s1.error);
      const up = await (await client()).storage.from(s1.bucket).uploadToSignedUrl(s1.path, s1.token, p.blob, { contentType: "image/jpeg" });
      if (up.error) { console.warn("[challenge] upload", up.error); return showErr("الصورة ما اترفعتش. اتأكد من النت وجرّب تاني."); }
      const s2 = await post("ch-join", { ...d, photo_path: s1.path }); if (!s2.ok) return showErr(s2.error);
      form.hidden = true;
      const done = $("#chDone"); done.innerHTML = `<h3>بايكك وصل</h3><p>هنراجع الصورة، وأول ما نوافق بايكك هيظهر هنا وتقدر تنزّل الكارت بتاعه.</p>`; done.hidden = false; done.scrollIntoView({ block: "center", behavior: "smooth" }); done.focus({ preventScroll: true });
      if (S) { S.joined++; render(); }
    } catch (x) { console.warn("[challenge] join", x); showErr("حصلت مشكلة. اتأكد من النت وجرّب تاني."); }
    finally { busy = false; btn.disabled = false; btn.textContent = label; }
  };

  // ---------- البداية ----------
  (async () => {
    const back = /access_token=|[?&]code=|error=/.test(location.hash + location.search);
    try {
      const d = await load();
      if (!d.configured) { board.innerHTML = `<div class="ch-box"><h2>التحدي بيبدأ قريب</h2><p class="ch-lead">لسه بنجهّزه. ارجعلنا قريب.</p></div>`; $("#join").hidden = true; sale(); return; }
      render(); sale();
      if (!back && !hasSession()) return;
      const c = await client(), { data: { session } } = await c.auth.getSession();
      if (back) history.replaceState(null, "", "/challenge");
      const want = store.get("ch_vote"); store.set("ch_vote", null);
      if (!session) { if (back) say("الدخول ما كملش. جرّب تاني."); return; }
      const { data } = await c.rpc("challenge_my_votes"); if (data) Object.keys(data).forEach((k) => { mine[k] = Number(data[k]); });
      const m = liveMatch();
      if (want && m && want.m === m.id && Date.now() - want.at < 15 * 60e3 && !mine[m.id]) await cast(want.m, want.e); // رجع من جوجل: صوته بيتسجّل لوحده
      else { render(); if (m && mine[m.id]) sale(entry(mine[m.id])); }
    } catch (e) { console.warn("[challenge]", e); if (!S) board.innerHTML = `<div class="ch-box"><h2>التحدي مش راضي يفتح</h2><p class="ch-lead">اتأكد من النت وحدّث الصفحة.</p></div>`; }
  })();
})();
