// ====== آخر نهائي بالنظام القديم (31 ديسمبر ← 1 يناير 2027 الساعة 9 بالليل) ======
// ملف مؤقت: ماتش قديم بحساب جوجل، بيكمّل بقواعده لحد ما يخلص. challenge.js بينادي عليه طول ما S.week موجودة.
// بعد ما يخلص: امسح الملف ده، وسطر السكريبت و/login.js من challenge.html، وكل سطر فيه cup في challenge.js.
window.YJCup = function (X) {
  const { state, now, full, short, open, say, store, refresh, render, duel, pic, put, dlg, sale, dayTxt, tiny } = X, board = $("#chBoard"), L = window.YJLogin;
  const LINK = "https://www.yj-motor.space/challenge";
  let mine = {}, results = {}; // results: العدد اللي رجع مع صوتي (أحدث من كاش الصفحة)
  const W = () => state().week, entry = (id) => W().entries.find((e) => e.id === id) || null;
  const ROUND = (slot) => (slot <= 4 ? "ربع النهائي" : slot <= 6 ? "نص النهائي" : "النهائي");
  const live = () => (W() ? W().matches.filter((m) => !m.winner && Date.parse(m.starts) <= now() && now() < Date.parse(m.ends)) : []);
  const counts = (m) => { const r = results[m.id]; if (r && r.va + r.vb > m.va + m.vb) return r; return mine[m.id] && !(mine[m.id] === m.a ? m.va : m.vb) ? { va: m.va + (mine[m.id] === m.a), vb: m.vb + (mine[m.id] === m.b) } : m; };

  const match = (m, many) => { const c = counts(m); return `<div class="ch-box ch-match">${many ? `<h3 class="ch-mn">ماتش ${m.slot <= 4 ? m.slot : m.slot - 4}</h3>` : ""}${duel(entry(m.a), entry(m.b), c.va, c.vb, mine[m.id])}
      <p class="ch-note">${mine[m.id] ? "صوتك اتسجّل. ابعت الماتش لصحابك قبل ما الوقت يخلص." : "الماتش ده بحساب جوجل. من الجمعة 9 بالليل التصويت من غير تسجيل."}</p>
      <button type="button" class="btn ${mine[m.id] ? "btn-light" : "btn-ghost"} ch-go" data-share>ابعت الماتش لصحابك</button></div>`; };
  function html() {
    const ms = live(); if (!ms.length) return "";
    return `<div class="ch-now"><div class="ch-line"><h2>${ROUND(ms[0].slot)}</h2><span class="ch-clock">باقي <bdi dir="ltr" data-to="${ms[0].ends}"></bdi></span></div><p class="ch-lead">${ms.length === 1 ? "آخر ماتش بالنظام القديم. اللي يكسب هو أول بطل <bdi translate=\"no\">YJ</bdi>." : "ليك صوت في كل ماتش."}</p></div><div class="ch-ms${ms.length > 1 ? " many" : ""}">${ms.map((m) => match(m, ms.length > 1)).join("")}</div>`;
  }
  function table(sec) {
    const done = W().matches.filter((m) => m.winner); sec.hidden = !done.length;
    put(sec, `<div class="sec-h"><h2>وصلوا للنهائي إزاي</h2></div><ol class="ch-table">${done.map((m) => { const row = (id, v) => tiny(entry(id), v, m.winner === id); return `<li class="ch-row"><small>${ROUND(m.slot)}، ${dayTxt(m.starts)}</small><div>${row(m.a, m.va)}<em>ضد</em>${row(m.b, m.vb)}</div></li>`; }).join("")}</ol>`);
  }

  // ---------- التصويت بجوجل ----------
  const VERR = { not_started: "الماتش لسه ما بدأش.", match_over: "الماتش ده خلص.", google_required: "لازم تدخل بحساب جوجل علشان تصوّت.", bad_match: "الماتش اتغيّر. حدّثنا الصفحة، جرّب تاني." }, FAIL = "الدخول بجوجل ما كملش. جرّب تاني.";
  // null = لازم يدخل بجوجل. مشكلة النت بترمي خطأ بعد 3 محاولات (الصوت بيتسجّل مرة واحدة مهما اتكرر الطلب)
  const send = (match, id) => L.again(async () => {
    const c = await L.client(), { data: { session } } = await c.auth.getSession();
    if (!session) return null;
    const { data, error } = await c.rpc("challenge_vote", { p_match: match, p_entry: id });
    if (!error) return { data };
    if (/login_required|JWT/i.test(error.message)) return null;
    const k = Object.keys(VERR).find((x) => String(error.message).includes(x));
    if (k) return { no: VERR[k] };
    throw error;
  });
  let casting = false;
  async function cast(m, id, back) { // back: راجع من جوجل، فالشباك بيظهر على طول
    if (casting) return; casting = true;
    const wait = () => open(`<h2 id="chDlgH">بنسجّل صوتك لـ <bdi dir="ltr">${esc(full(entry(id)))}</bdi></h2><p class="ch-lead">ثواني وهيظهر في النتيجة.</p><div class="ch-load" aria-hidden="true"></div>`);
    const t = setTimeout(wait, back ? 0 : 500); let r;
    try { r = await L.late(send(m.id, id), 40000); }
    catch (e) {
      console.warn("[challenge] vote", e);
      open(`<h2 id="chDlgH">صوتك لسه ما اتسجّلش</h2><p class="ch-lead">النت ضعيف. دوس «كمّل صوتي» وهنجرّب تاني من مكان ما وقفت.</p><button type="button" class="btn btn-light" id="chRetry">كمّل صوتي</button>`);
      $("#chRetry").onclick = () => cast(m, id, true); return;
    } finally { clearTimeout(t); casting = false; }
    if (!r) return ask(m, id, back ? FAIL : "");
    store.set("ch_vote", null);
    if (dlg.open) dlg.close();
    if (r.no) { say(r.no); return refresh(); }
    mine[m.id] = Number(r.data.mine); results[m.id] = { va: Number(r.data.va), vb: Number(r.data.vb) };
    render(); sale(entry(mine[m.id]));
    X.thanks(entry(mine[m.id]), mine[m.id] === m.a ? results[m.id].va : results[m.id].vb, mine[m.id] !== id);
  }
  function vote(id) { const m = live().find((x) => x.a === id || x.b === id); if (!m) return refresh(); return L.saved() ? cast(m, id) : ask(m, id); }
  function ask(m, id, note) {
    open(`<h2 id="chDlgH">صوتك لـ <bdi dir="ltr">${esc(full(entry(id)))}</bdi></h2>
      <p class="ch-lead">الماتش ده بدأ بحساب جوجل وبيكمّل كده، علشان النتيجة تبقى عادلة للاتنين.</p>
      ${L.inApp ? `<p class="ch-lead">جوجل مش بيفتح من جوه التطبيق ده. دوس <b>•••</b> فوق واختار «افتح في المتصفح»، أو انسخ اللينك وافتحه في كروم أو سفاري.</p><p class="ch-url" dir="ltr">${LINK.slice(12)}</p><button type="button" class="btn btn-light" id="chCopy">انسخ لينك الصفحة</button>`
        : `<a class="btn btn-light" id="chGoogle">${G}<span>صوّت بحساب جوجل</span></a>`}`);
    const g = $("#chGoogle"), cp = $("#chCopy");
    if (note) say(note);
    if (g) L.button(g, "/challenge", say, () => store.set("ch_vote", { m: m.id, e: id, at: Date.now() }));
    if (cp) cp.onclick = () => X.copy(LINK, cp);
  }
  const G = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.6z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9a7 7 0 0 1-10.4-3.7H1.7v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.5 14.1a6.9 6.9 0 0 1 0-4.4v-3H1.7a11.5 11.5 0 0 0 0 10.4z"/><path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.7 6.7l3.8 3A6.9 6.9 0 0 1 12 5.1z"/></svg>`;

  // راجع من جوجل؟ صوته بيتسجّل لوحده
  async function start() {
    const w = store.get("ch_vote"), m = w && Date.now() - w.at < 15 * 60e3 && live().find((x) => x.id === w.m && [x.a, x.b].includes(w.e));
    if (L.failed) { L.clean(); m ? ask(m, w.e, FAIL) : say(FAIL); }
    if (!L.back && !L.saved()) return;
    if (m && !L.failed) await cast(m, w.e, L.back);
    const c = await L.client(), { data: { session } } = await L.late(c.auth.getSession(), 20000);
    if (!session) { if (L.back && !m) say(FAIL); return; }
    const { data } = await c.rpc("challenge_my_votes"); if (data) Object.keys(data).forEach((k) => { mine[k] = Number(data[k]); });
    render(); if (L.back && !m) say(board.querySelector("[data-vote]") ? "دخلت بجوجل. دوس «صوّت له» على البايك اللي يعجبك." : "دخلت بجوجل");
  }
  const shareText = () => { const m = live()[0]; return m ? `${full(entry(m.a))} ضد ${full(entry(m.b))} في تحدي YJ. صوّت للأحسن:` : ""; };
  return { html, table, vote, start, shareText, bikes: () => (W() ? W().entries : []) };
};
