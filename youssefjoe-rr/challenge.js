// ====== «تحدي YJ» اليومي (/challenge) ======
// كل يوم 9 بالليل 8 بايكات، 7 بالليل أعلى اتنين، 9 بالليل البطل. الحالة من /api/mech?op=ch-state، والصوت /api/mech?op=ch-vote من غير تسجيل
// (الحماية والمواعيد والعدّ في السيرفر وقاعدة البيانات، مش هنا).
(function () {
  const root = document.getElementById("ch");
  if (!root) return;
  const board = $("#chBoard"), dlg = $("#chDlg");
  const LINK = "https://www.yj-motor.space/challenge";
  const say = (t) => {
    if (dlg.open) { // الشباك بيغطي التوست، فالرسالة بتتكتب جواه
      let n = $("#chNote"); if (!n) { n = document.createElement("p"); n.id = "chNote"; n.className = "ch-msg"; n.setAttribute("role", "alert"); dlg.append(n); }
      n.textContent = t; return;
    }
    const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove("show"), 2600);
  };
  const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* وضع التصفح الخاص */ } } };

  let S = null, skew = 0, results = {}, mine = store.get("ch_day") || {}; // mine: { "<الجولة>-<المرحلة>": رقم البايك }. results: العدد اللي رجع مع صوتي (أحدث من كاش الصفحة)
  const now = () => Date.now() + skew;
  const cairo = (iso, o) => new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", ...o });
  const dayTxt = (iso) => cairo(iso, { weekday: "long", day: "numeric", month: "long" }).replace("،", "");
  const hourTxt = (iso) => { const h = +new Date(iso).toLocaleString("en-US", { timeZone: "Africa/Cairo", hour: "numeric", hourCycle: "h23" }), m = +new Date(iso).toLocaleString("en-US", { timeZone: "Africa/Cairo", minute: "numeric" }); return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 5 || h >= 19 ? "بالليل" : h < 12 ? "الصبح" : h < 17 ? "الضهر" : "المغرب"}`; };
  const full = (e) => `${e.model}${e.year && !e.model.includes(e.year) ? " " + e.year : ""}`;
  // اسم قصير للأماكن الضيقة: من غير الماركة والأقواس
  const short = (e) => e.model.replace(/\s*\([^)]*\)/g, "").replace(/^(honda|yamaha|suzuki|kawasaki|bmw|ktm|benelli|ducati|triumph|harley[- ]davidson|aprilia|sym|bajaj|tvs)\s+(?=\S)/i, "") || e.model;
  const votesN = (n) => (n === 0 ? "لسه من غير أصوات" : n === 1 ? "صوت واحد" : n === 2 ? "صوتين" : n <= 10 ? `${n} أصوات` : `${n.toLocaleString("en-US")} صوت`);
  const isToday = (iso) => cairo(iso, { dateStyle: "short" }) === cairo(now(), { dateStyle: "short" });
  const night = (iso) => (isToday(iso) ? "النهارده" : dayTxt(iso));

  // ---------- الحالة ----------
  async function load() {
    const r = await fetch("/api/mech?op=ch-state"); const d = await r.json();
    if (!d.ok) throw new Error(d.error || "state");
    if (d.configured) { S = d; const at = Date.parse(d.now); if (Math.abs(at - Date.now()) > 90e3) skew = at - Date.now(); }
    return d;
  }
  const stage = () => (S.day ? (now() < Date.parse(S.day.cut) ? 1 : now() < Date.parse(S.day.ends) ? 2 : 3) : 0);
  const mineOf = (st) => mine[`${S.day.id}-${st}`] || 0;
  // الكاش متأخر ثواني عن صوتي؟ منعرضش عدد أقل من اللي شفته
  const count = (e, st) => Math.max(st === 1 ? e.v1 : e.v2, (results[`${S.day.id}-${st}`] || {})[e.id] || 0, mineOf(st) === e.id ? 1 : 0);

  const pic = (e, eager) => `<img src="${esc(e.photo)}" alt="${esc(full(e))}"${eager ? "" : ' loading="lazy"'} decoding="async" />`;
  // مفيش جديد؟ منرسمش تاني. النتيجة اتغيرت؟ الصور اللي اتحمّلت بترجع مكانها، علشان متترمّش مع كل صوت
  const put = (el, h) => {
    if (el.chHtml === h) return;
    const old = {}; el.querySelectorAll("img").forEach((i) => { (old[i.src] = old[i.src] || []).push(i); });
    el.innerHTML = el.chHtml = h;
    el.querySelectorAll("img").forEach((i) => { const o = (old[i.src] || []).pop(); if (o) { o.alt = i.alt; i.replaceWith(o); } });
  };

  // ---------- الجولة الأولى: 8 بايكات، صوت واحد ----------
  const you = () => `<div class="cd-you"><p>بايكك إنت ممكن يكسب هنا</p>${S.room > 0 ? `<a class="btn btn-light" href="#join" data-close>سجّل بايكك في التحدي</a>` : `<a class="btn btn-light" href="/sell">اعرض بايكك للبيع</a>`}</div>`;
  function roundOne() {
    const d = S.day, my = mineOf(1), V = d.bikes.map((e) => [e, count(e, 1)]), all = V.reduce((n, x) => n + x[1], 0);
    const top = (e, n) => n > 0 && !e.out && V.filter(([o, m]) => o !== e && !o.out && m >= n).length < 2;
    return `<div class="ch-now"><div class="ch-line"><h2>${my ? "البايكات" : "اختار الأحسن"}</h2></div>
        <p class="ch-lead">${my ? "صوتك اتسجّل. ارجع الساعة 7 بالليل، ليك صوت تاني في النهائي." : "ليك صوت واحد، ومن غير تسجيل. أعلى اتنين بيدخلوا النهائي الساعة 7."}</p></div>
      ${my ? you() : ""}
      <ol class="cd-grid">${V.map(([e, n], i) => `<li class="cd-bike${my === e.id ? " mine" : ""}${top(e, n) ? " top" : ""}${e.out ? " out" : ""}">
        <button type="button" class="ch-pic" data-bike="${e.id}" aria-label="كبّر صورة ${esc(full(e))}">${pic(e, i < 4)}${e.out ? `<span class="ch-tag">خرج</span>` : my === e.id ? `<span class="ch-tag">صوتك</span>` : ""}${top(e, n) ? `<span class="ch-tag ch-win">في أول اتنين</span>` : ""}</button>
        <b class="ch-name" dir="ltr">${esc(full(e))}</b>
        <div class="cd-v"><b>${n.toLocaleString("en-US")}</b><span>${n >= 3 && n <= 10 ? "أصوات" : "صوت"}</span><i aria-hidden="true"><u style="width:${all ? Math.round((n / all) * 100) : 0}%"></u></i></div>
        ${my || e.out ? "" : `<button type="button" class="btn btn-primary" data-vote="${e.id}" aria-label="صوّت لـ ${esc(full(e))}">صوّت له</button>`}</li>`).join("")}</ol>
      <button type="button" class="btn ${my ? "btn-light" : "btn-ghost"} ch-go" data-share>ابعت التصويت لصحابك</button>`;
  }

  // ---------- ماتش بين اتنين: النتيجة قدام الكل، صوّت أو لسه ----------
  function duel(a, b, va, vb, my, st) {
    const t = va + vb, pa = t ? Math.round((va / t) * 100) : 50, top = va > vb ? a.id : vb > va ? b.id : 0, big = Math.max(va, vb), size = big > 999 ? " n4" : big > 99 ? " n3" : "";
    const cell = (e, n, p) => `<div class="${top === e.id ? "top" : ""}"><b>${n.toLocaleString("en-US")}</b><small>${t ? p : 0}%</small></div>`;
    const side = (e) => `<div class="ch-side${my === e.id ? " mine" : ""}"><button type="button" class="ch-pic" data-bike="${e.id}" aria-label="كبّر صورة ${esc(full(e))}">${pic(e, true)}${top === e.id ? `<span class="ch-tag ch-win">كسبان دلوقتي</span>` : ""}${my === e.id ? `<span class="ch-tag">صوتك</span>` : ""}</button>
      <b class="ch-name" dir="ltr">${esc(full(e))}</b>${my || e.out ? "" : `<button type="button" class="btn btn-primary" data-vote="${e.id}">صوّت له</button>`}</div>`;
    return `<div class="ch-score${size}" role="group" aria-label="النتيجة دلوقتي">${cell(a, va, pa)}<span>${va !== vb ? `فرق ${votesN(Math.abs(va - vb))}` : t ? "تعادل" : "النتيجة"}</span>${cell(b, vb, 100 - pa)}</div>
      <div class="ch-bar" aria-hidden="true">${t ? `<i class="${top === a.id ? "top" : ""}" style="width:${pa}%"></i><i class="${top === b.id ? "top" : ""}" style="width:${100 - pa}%"></i>` : ""}</div>
      <div class="ch-vs">${side(a)}<span class="ch-x" aria-hidden="true">ضد</span>${side(b)}</div>`;
  }
  function roundTwo() {
    const d = S.day, my = mineOf(2), E = (id) => d.bikes.find((e) => e.id === id), a = E(d.a), b = E(d.b);
    return `<div class="ch-now"><div class="ch-line"><h2>صوّت للبطل</h2></div>
        <p class="ch-lead">${my ? "صوتك اتسجّل. البطل بيتعلن الساعة 9 بالليل." : `العدّ بدأ من الصفر. ${mineOf(1) ? "ليك صوت جديد هنا." : "الكسبان هو بطل <bdi translate=\"no\">YJ</bdi>."}`}</p></div>
      ${my ? you() : ""}
      <div class="ch-box ch-match">${duel(a, b, count(a, 2), count(b, 2), my)}
        <button type="button" class="btn ${my ? "btn-light" : "btn-ghost"} ch-go" data-share>ابعت النهائي لصحابك</button></div>
      <div class="cd-gone"><h3>خرجوا الساعة 7</h3>${thumbs(d.bikes.filter((e) => e !== a && e !== b).sort((x, y) => y.v1 - x.v1), (e) => e.v1.toLocaleString("en-US"))}</div>`;
  }

  // صور صغيرة: دوسة بتفتح البايك
  const thumbs = (es, note) => `<ol class="ch-slots">${es.map((e) => `<li class="on"><button type="button" data-bike="${e.id}" aria-label="${esc(full(e))}">${pic(e)}<b dir="ltr">${esc(short(e))}</b>${note ? `<span class="cd-c">${note(e)}</span>` : ""}</button></li>`).join("")}</ol>`;
  const tiny = (e, v, win) => `<span class="ch-who ${win ? "win" : "lost"}">${pic(e)}<b dir="ltr">${esc(short(e))}</b><small>${votesN(v)}</small></span>`;

  // ---------- بين الجولات ----------
  const waiting = (t) => `<div class="ch-box ch-count"><div class="ch-load" aria-hidden="true"></div><h2>${t}</h2><p class="ch-lead">ثواني والصفحة تتحدّث لوحدها.</p></div>`;
  function idle() {
    const n = S.next[0];
    return n ? `<div class="ch-box"><div class="ch-line"><h2>الجولة الجاية ${night(n.starts)} الساعة ${hourTxt(n.starts)}</h2><span class="ch-clock">فاضل <bdi dir="ltr" data-to="${n.starts}"></bdi></span></div><p class="ch-lead">دول الـ8 اللي هيدخلوا.</p>${thumbs(n.bikes)}</div>`
      : `<div class="ch-box"><h2>الجولة الجاية بتتجهّز</h2><p class="ch-lead">التحدي بيبدأ الساعة 9 بالليل. ارجع في الميعاد وصوّت.</p></div>`;
  }
  function nextDays() {
    const sec = $("#chNextSec"), list = S.day || S.week ? S.next : S.next.slice(1); sec.hidden = !list.length;
    put(sec, list.length ? `<div class="sec-h"><h2>${S.week ? `من ${night(S.next[0].starts)} التحدي بقى كل يوم` : "اللي جايين"}</h2></div>${S.week ? `<p class="ch-lead">الساعة 9 بالليل، ومن غير تسجيل. بايكك هنا؟ دوس عليه ونزّل الكارت بتاعه استوري.</p>` : ""}${list.slice(0, 3).map((d) => `<div class="cd-next"><h3>${night(d.starts)}، الساعة ${hourTxt(d.starts)}</h3>${thumbs(d.bikes)}</div>`).join("")}` : "");
  }
  // نتيجة آخر جولة خلصت: النهائي، وأصوات الـ8
  function lastDay() {
    const sec = $("#chLastSec"), d = S.last; sec.hidden = !d || !d.a; if (sec.hidden) return;
    const E = (id) => d.bikes.find((e) => e.id === id), w = d.winner || d.a, l = w === d.a ? d.b : d.a;
    put(sec, `<div class="sec-h"><h2>نتيجة ${dayTxt(d.ends)}</h2></div>${d.winner ? `<ol class="ch-table"><li class="ch-row"><small>النهائي</small><div>${tiny(E(w), E(w).v2, true)}<em>ضد</em>${tiny(E(l), E(l).v2)}</div></li></ol>` : `<p class="ch-lead">محدش صوّت في الجولة دي، فمفيش بطل.</p>`}
      <h3 class="cd-h3">أصوات الجولة الأولى</h3>${thumbs([...d.bikes].sort((x, y) => y.v1 - x.v1), (e) => e.v1.toLocaleString("en-US"))}`);
  }

  // ---------- الرسم ----------
  const cup = window.YJCup && window.YJCup({ state: () => S, now, full, short, open: (h) => open(h), say, store, refresh: () => refresh(), render: () => render(), duel, pic, put, dlg, sale: (e) => sale(e), dayTxt, tiny, thanks: (...a) => thanks(...a), copy: (...a) => copy(...a) });
  const race = window.YJRace && window.YJRace({ el: $("#chRace"), pic, full, short, votesN });
  // السباق فوق الجولة والنهائي بس. بين الجولات وفي النظام القديم بيختفي
  function drawRace(st) {
    const d = S.day, two = st === 2; if (!race) return;
    if (!(st === 1 || (two && d.a))) return race.hide();
    const V = (two ? [d.a, d.b].map((id) => d.bikes.find((e) => e.id === id)) : d.bikes).map((e) => [e, count(e, st)]), my = mineOf(st), me = V.find(([e]) => e.id === my);
    const win = (e, n) => n > 0 && !e.out && V.filter(([o, m]) => o !== e && !o.out && m >= n).length < (two ? 1 : 2);
    race.draw({ key: `${d.id}-${st}`, title: two ? "سباق النهائي" : "سباق النهارده", to: two ? d.ends : d.cut, bikes: V, mine: my, win,
      hint: !me ? "دوس على أي بايك وصوّت له، هيتقدّم قدامك." : two || me[0].out || win(...me) ? "كل صوت من صحابك بيقدّمه أكتر." : "صوتك اتحسب. ابعت اللينك لصحابك علشان يعدّي اللي قدامه." });
  }
  function render() {
    const st = stage(), old = cup && S.week ? cup.html() : "";
    put(board, old || (st === 1 ? roundOne() : st === 2 ? (S.day.a ? roundTwo() : waiting("بنعدّ أصوات الجولة الأولى")) : st === 3 ? waiting("بنعلن البطل") : idle()));
    drawRace(old ? 0 : st);
    YJChamp.strip($("#chChamps"), S.champs);
    nextDays(); if (old) cup.table($("#chLastSec")); else lastDay();
    joinBox(); tick();
  }
  // التسجيل: مقفول = «تسجيل البايكات مقفول دلوقتي» المكتوبة في الصفحة. يوسف فتحه = الفورم بييجي مكانها، ولما يكمل بترجع
  let joinJs = false, joinSet = null;
  function joinBox() {
    const room = S.room || 0, sec = $("#join"); $("#chJoinTop").textContent = room > 0 ? "التسجيل مفتوح. سجّل بايكك" : "تسجيل البايكات مقفول دلوقتي";
    if (joinSet) { if (!joinSet(room)) { joinSet = null; joinJs = false; } return; }
    if (!(room > 0) || joinJs) return;
    joinJs = true; const s = document.createElement("script"); s.src = "/ch-join.js";
    s.onload = () => { joinSet = window.YJJoin(sec, loadPic); joinSet(S.room || 0); if (location.hash === "#join") sec.scrollIntoView(); };
    s.onerror = () => { joinJs = false; }; document.body.append(s);
  }
  // شريط اليوم: إحنا فين دلوقتي بين 9 و7 و9
  function dayBar() {
    const el = $("#cdDay"), st = stage(), d = S.day; el.hidden = !d; if (!d) return;
    const part = (a, b) => Math.min(1, Math.max(0, (now() - Date.parse(a)) / (Date.parse(b) - Date.parse(a))));
    el.dataset.now = st; el.style.setProperty("--p", st === 1 ? part(d.starts, d.cut) / 2 : st === 2 ? .5 + part(d.cut, d.ends) / 2 : 1);
  }

  // العدّ التنازلي. لما يوصل صفر بنرسم المرحلة اللي بعدها ونجيب الحالة من جديد
  let asked = 0;
  function tick() {
    document.querySelectorAll("#chBoard [data-to], #chRace [data-to]").forEach((el) => {
      const s = Math.max(0, Math.floor((Date.parse(el.dataset.to) - now()) / 1000)), d = Math.floor(s / 86400), z = (n) => String(n).padStart(2, "0");
      el.textContent = `${z(Math.floor(s / 3600) % 24)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`;
      if (d) el.textContent = `${d === 1 ? "يوم" : d === 2 ? "يومين" : d <= 10 ? d + " أيام" : d + " يوم"} و${el.textContent}`;
      el.dir = d ? "rtl" : "ltr";
    });
    if (S) dayBar();
  }
  const due = () => { const t = now(), n = S.next[0], m = S.week && S.week.matches.find((x) => !x.winner && Date.parse(x.starts) <= t); return (S.day && (t >= Date.parse(S.day.ends) || (t >= Date.parse(S.day.cut) && !S.day.a))) || (n && t >= Date.parse(n.starts)) || (m && t >= Date.parse(m.ends)); };
  setInterval(() => { if (!S) return; tick(); if (!document.hidden && due() && Date.now() - asked > 5000) { asked = Date.now(); if (!dlg.open) render(); refresh(); } }, 1000);
  const refresh = () => load().then((d) => { if (d.configured && !dlg.open) render(); }).catch(() => {});
  setInterval(() => { if (!document.hidden && S && (S.day || S.week)) refresh(); }, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S) refresh(); });

  // ---------- الصوت ----------
  // مفتاح الجهاز: السيرفر بيحفظه كوكي. بيتبعت من هنا علشان لو النت قطع والطلب اتعاد، الصوت مايتحسبش مرتين
  function key() { let k = store.get("ch_key"); if (!/^[0-9a-f]{32}$/.test(k || "")) { k = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join(""); store.set("ch_key", k); } return k; }
  const again = async (fn) => { for (let i = 0; ; i++) { try { return await fn(); } catch (e) { if (i === 2) throw e; await new Promise((r) => setTimeout(r, 900 * (i + 1))); } } };
  let busy = false;
  async function vote(id) {
    if (S.week && cup && cup.html()) return cup.vote(id);
    const st = stage(), d = S.day, e = d && d.bikes.find((x) => x.id === id); if (!e || st > 2) return refresh();
    if (mineOf(st)) return say("إنت صوّت في الجولة دي قبل كده.");
    if (busy) return; busy = true;
    const t = setTimeout(() => open(`<h2 id="chDlgH">بنسجّل صوتك لـ <bdi dir="ltr">${esc(full(e))}</bdi></h2><div class="ch-load" aria-hidden="true"></div>`), dlg.open ? 0 : 400);
    let r;
    try {
      const k = key();
      r = await again(async () => { const x = await fetch("/api/mech?op=ch-vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day: d.id, stage: st, entry: id, k }), signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }); const j = await x.json(); if (x.status >= 500) throw new Error(j.error); return j; });
    } catch (x) {
      console.warn("[challenge] vote", x);
      open(`<h2 id="chDlgH">صوتك لسه ما اتسجّلش</h2><p class="ch-lead">النت ضعيف. دوس «جرّب تاني».</p><button type="button" class="btn btn-light" data-vote="${id}">جرّب تاني</button>`); return;
    } finally { clearTimeout(t); busy = false; }
    if (!r.ok) {
      if (r.code === "net_limit") return open(`<h2 id="chDlgH">صوتك ما اتسجّلش</h2><p class="ch-lead">${esc(r.error)}</p>`);
      if (dlg.open) dlg.close(); say(r.error); return refresh();
    }
    const at = `${d.id}-${st}`; mine = { ...Object.fromEntries(Object.entries(mine).slice(-9)), [at]: Number(r.mine) }; store.set("ch_day", mine); results[at] = r.votes;
    const got = d.bikes.find((x) => x.id === Number(r.mine)) || e, before = got.id !== id, hey = () => thanks(got, count(got, st), before);
    if (dlg.open) dlg.close();
    const wait = race && !before ? race.watch() : 0; render(); sale(got); // البايك بيتقدّم قدامه الأول، وبعدها رسالة الشكر
    if (wait) setTimeout(() => { if (!dlg.open) hey(); }, wait); else hey();
  }
  // بعد الصوت: بايكك إنت ممكن يكسب هنا
  function thanks(e, n, before) {
    open(`<h2 id="chDlgH">${before ? "إنت مصوّت قبل كده لـ" : "صوتك اتسجّل لـ"} <bdi dir="ltr">${esc(full(e))}</bdi></h2><p class="ch-lead">معاه دلوقتي ${votesN(n)}.</p>${you()}<button type="button" class="btn btn-ghost" data-share>ابعت التصويت لصحابك</button>`);
  }

  const close = `<button type="button" class="ch-close" data-close aria-label="قفل">×</button>`;
  const open = (h) => { dlg.innerHTML = close + h; dlg.scrollTop = 0; if (!dlg.open) dlg.showModal(); };
  async function copy(t, b) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { // متصفحات التطبيقات بتمنع النسخ العادي
      const i = document.createElement("textarea"); i.value = t; i.readOnly = true; b.before(i); i.select(); i.setSelectionRange(0, t.length); let ok = false;
      try { ok = document.execCommand("copy"); } catch (x) { /* ignore */ } i.remove();
      if (!ok) return say("النسخ مقفول هنا. دوس مطوّل على اللينك وانسخه.");
    }
    b.textContent = "اتنسخ. افتحه في كروم أو سفاري";
  }
  function share() {
    const st = stage(), d = S.day, my = d && st < 3 && d.bikes.find((e) => e.id === mineOf(st));
    const t = (S.week && cup && cup.shareText()) || (my ? `أنا صوّت لـ ${full(my)} في تحدي YJ. إنت هتختار مين؟` : st === 2 ? "نهائي تحدي YJ شغال دلوقتي. صوّت للبطل:" : "8 بايكات في تحدي YJ النهارده. صوّت للأحسن:");
    if (navigator.share) navigator.share({ text: t, url: LINK }).catch(() => {});
    else location.href = `https://wa.me/?text=${encodeURIComponent(t + "\n" + LINK)}`;
  }

  // ---------- البايك لما تدوس عليه ----------
  const every = () => [...(S.day ? S.day.bikes : []), ...(cup ? cup.bikes() : []), ...S.next.flatMap((d) => d.bikes), ...(S.last ? S.last.bikes : []), ...S.champs];
  function showBike(id) {
    const e = every().find((x) => x.id === id); if (!e) return;
    const st = stage(), can = S.week && cup && cup.html() ? false : S.day && st < 3 && !mineOf(st) && !e.out && (st === 1 ? S.day.bikes.some((x) => x.id === id) : [S.day.a, S.day.b].includes(id));
    open(`<div class="cd-big">${pic(e, true)}</div><h2 id="chDlgH" class="cd-name"><bdi dir="ltr">${esc(full(e))}</bdi></h2><p class="ch-lead">${e.about ? esc(e.about) : `كود <span dir="ltr">#${e.ref}</span>`}</p>
      ${can ? `<button type="button" class="btn btn-primary" data-vote="${e.id}">صوّت له</button>` : ""}${e.code && bikes.some((b) => b.code === e.code && b.status === "available") ? `<a class="btn btn-light" href="/b/${e.code}">شوف سعره وتفاصيله</a>` : ""}<button type="button" class="btn btn-ghost" data-card="${e.id}">كارت البايك للاستوري</button>`);
  }

  // ---------- كارت الاستوري (1080×1920) ----------
  const loadPic = (url) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("photo")); i.src = url; });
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
    g.direction = "rtl"; g.font = F(700, 42); const tag = champ ? "بطل YJ" : "في تحدي YJ", tw = g.measureText(tag).width + 76;
    g.fillStyle = champ ? "#f7c65b" : "#e11d2e"; rr(W / 2 - tw / 2, y + h - 44, tw, 88, 44); g.fill(); g.fillStyle = champ ? "#1a1203" : "#fff"; g.fillText(tag, W / 2, y + h + 2);
    // الموديل: بيصغر لحد ما يكفي السطر
    const name = full(e); let fs = 92; g.direction = "ltr"; do { g.font = F(800, fs); fs -= 4; } while (g.measureText(name).width > W - 130 && fs > 40);
    g.fillStyle = "#fff"; g.fillText(name, W / 2, y + h + 128);
    g.direction = "rtl"; g.fillStyle = "#c9c9d2"; g.font = F(500, 44); if (!e.code) g.fillText(`كود ${e.ref}`, W / 2, y + h + 206);
    g.fillStyle = "#fff"; g.font = F(700, 48); g.fillText(champ ? "كسب التحدي بأصواتكم" : "صوّتولي على", W / 2, 1546);
    g.direction = "ltr"; g.fillStyle = "#ff5261"; g.font = F(700, 46); g.fillText("yj-motor.space/challenge", W / 2, 1614);
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", .92));
  }
  let cardUrl = "";
  async function showCard(id) {
    const e = every().find((x) => x.id === id); if (!e) return;
    open(`<h2 id="chDlgH">كارت <bdi dir="ltr">${esc(full(e))}</bdi></h2><div class="ch-card"><p>بنجهّز الكارت…</p></div>`);
    try {
      const champ = S.champs.some((x) => x.id === id), file = new File([await drawCard(e, champ)], `yj-challenge-${id}.jpg`, { type: "image/jpeg" });
      if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(file);
      const can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      dlg.querySelector(".ch-card").innerHTML = `<img src="${cardUrl}" width="1080" height="1920" alt="كارت ${esc(full(e))} للاستوري" />
        ${can ? `<button type="button" class="btn btn-primary">نزّله استوري</button>` : ""}<a class="btn btn-ghost" download="yj-challenge-${id}.jpg" href="${cardUrl}">احفظ الصورة</a><p class="ch-note">أو دوس دوسة طويلة على الصورة واحفظها.</p>`;
      const b = dlg.querySelector(".ch-card button"); if (b) b.onclick = () => navigator.share({ files: [file] }).catch(() => {});
    } catch (x) { console.warn("[challenge] card", x); dlg.querySelector(".ch-card").innerHTML = `<p>الكارت ما اتجهّزش. جرّب تاني.</p>`; }
  }

  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-vote], [data-bike], [data-card], [data-close], [data-share]"); if (!t || !S) return;
    if (t.dataset.vote) vote(Number(t.dataset.vote));
    else if (t.dataset.bike) showBike(Number(t.dataset.bike));
    else if (t.dataset.card) showCard(Number(t.dataset.card));
    else if ("share" in t.dataset) share();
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
    if (like) board.after($("#chSaleSec")); // بعد التصويت: قدامه على طول
  }

  // ---------- البداية ----------
  (async () => {
    try {
      const d = await again(load);
      if (!d.configured) { board.innerHTML = `<div class="ch-box"><h2>التحدي بيبدأ قريب</h2><p class="ch-lead">لسه بنجهّزه. ارجعلنا قريب.</p></div>`; sale(); return; }
      render(); const st = stage(), my = st === 1 || st === 2 ? S.day.bikes.find((e) => e.id === mineOf(st)) : null; sale(my);
      if (S.week && cup) await cup.start();
    } catch (e) { console.warn("[challenge]", e); if (!S) board.innerHTML = `<div class="ch-box"><h2>التحدي مش راضي يفتح</h2><p class="ch-lead">اتأكد من النت وحدّث الصفحة.</p></div>`; }
  })();
})();
