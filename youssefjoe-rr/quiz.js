/*
  "اخترلي بايك" — 6 أسئلة وبعدها أنسب 3 بايكات من المعروض على الموقع.
  الفكرة: الأنسب مش الأحسن — الترشيح بيعتمد على الخبرة والاستخدام والميزانية مش على السعر.
*/
(() => {
  const REGIONS = {
    cairo: { label: "القاهرة الكبرى", hint: "القاهرة، الجيزة، القليوبية",
      words: ["القاهرة", "الجيزة", "أكتوبر", "فيصل", "إمبابة", "التجمع", "العبور", "بشتيل", "كرداسة", "المرج", "المعتمدية", "الخانكة", "حلوان", "الزاوية", "الشيخ زايد", "بنها", "شبين القناطر", "مدينة نصر", "الشروق", "مدينتي", "الرحاب", "المهندسين", "الدقي", "العجوزة", "الزمالك"] },
    delta: { label: "الدلتا", hint: "الدقهلية، الشرقية، المنوفية، الغربية",
      words: ["المنصورة", "الدقهلية", "الشرقية", "المنوفية", "طنطا", "الغربية", "الزقازيق", "كفر الشيخ", "دمياط", "البحيرة"] },
    canal: { label: "القناة والسويس", hint: "السويس، الإسماعيلية، بورسعيد",
      words: ["السويس", "الإسماعيلية", "بورسعيد"] },
    alex: { label: "إسكندرية والساحل", hint: "إسكندرية، مطروح",
      words: ["الإسكندرية", "اسكندرية", "مطروح", "الساحل"] },
    upper: { label: "الصعيد والفيوم", hint: "الفيوم، المنيا، أسيوط، سوهاج",
      words: ["الفيوم", "المنيا", "ملوي", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان", "بني سويف"] },
  };
  const regionOf = (loc) => Object.keys(REGIONS).find((k) => REGIONS[k].words.some((w) => String(loc).includes(w))) || null;

  const STEPS = [
    { key: "budget", bg: "budget", type: "range", q: "ميزانيتك قد إيه؟", sub: "اسحب وحدد أقصى مبلغ تقدر تدفعه — الأسعار قابلة للتفاوض",
      min: 50, max: 800, step: 5, def: 250, quick: [150, 200, 250, 300, 400, 600] },
    { key: "exp", bg: "exp", q: "خبرتك في السواقة؟", sub: "بصراحة — دي أهم إجابة علشان أمانك", opts: [
      { v: "new", t: "أول بايك ليا", d: "لسه هبدأ أو سايق قليل" }, { v: "mid", t: "سايق قبل كده", d: "سنة أو اتنين على بايك" },
      { v: "pro", t: "سواق متمرس", d: "سقت 600 أو أكبر كتير" } ] },
    { key: "use", bg: "use", q: "هتستخدمه في إيه؟", sub: "اختار كل اللي ينطبق عليك", multi: true, required: true, opts: [
      { v: "city", t: "مشاوير يومية", d: "شغل وجامعة وزحمة" }, { v: "fun", t: "خروجات وتقفيل", d: "آخر الأسبوع مع الصحاب" },
      { v: "travel", t: "سفر ومسافات طويلة", d: "طرق سريعة وراحة" }, { v: "track", t: "سرعة وتراك", d: "أداء عالي" } ] },
    { key: "cat", bg: "shape", q: "شكل البايك اللي بتحبه؟", opts: [
      { v: "naked", t: "نيكد", d: "قاعدة مريحة — زي الهورنت" }, { v: "sport", t: "سبورت", d: "فيرنج وشكل سباق — زي 600RR" },
      { v: "scooter", t: "سكوتر", d: "أوتوماتيك ومريح" }, { v: "any", t: "مش فارق معايا", d: "رشحلي انت" } ] },
    { key: "region", bg: "region", q: "انت منين؟", sub: "علشان أقرّبلك مكان المعاينة", opts: [
      ...Object.entries(REGIONS).map(([v, r]) => ({ v, t: r.label, d: r.hint })), { v: "any", t: "مش فارق", d: "أروح أعاين في أي مكان" } ] },
    { key: "needs", bg: "needs", q: "إيه اللي لازم يكون في البايك؟", sub: "اختار اللي يهمك — أو كمّل على طول", multi: true, opts: [
      { v: "license", t: "رخصة سارية" }, { v: "engine", t: "موتور ما اتحلش" }, { v: "noexp", t: "مش محتاج مصاريف" },
      { v: "fabrika", t: "فابريكا / مش راشة" }, { v: "abs", t: "فرامل ABS" }, { v: "lowkm", t: "عداد قليل" } ] },
  ];

  // ---------- facts about each bike ----------
  const txt = (b) => [b.model, b.license, ...(b.features || [])].join(" | ");
  const kmNum = (b) => { const n = parseInt(String(b.km).replace(/[^\d]/g, ""), 10); return isNaN(n) ? null : (String(b.km).includes("ميل") ? n * 1.6 : n); };
  const facts = (b) => {
    const t = txt(b);
    const needsWork = (b.features || []).filter((f) => /محتاج|تحتاج|محتاجين/.test(f) && !/^مش محتاج|مش محتاجة|لا يحتاج/.test(f));
    const km = kmNum(b);
    return {
      license: !!b.license && b.license !== "—" && !/منتهية|لم يرخص/.test(b.license),
      engine: /ما اتحلش|محلش|ما اتحلتش/.test(t),
      noexp: /مش محتاج|مش محتاجة|دوّر وامشي|لا يحتاج/.test(t) && needsWork.length === 0,
      fabrika: /فابريكا|مش راشة|ستوك بالكامل|ستاندر/.test(t) && !/راشة كلها|راشة بالكامل|راشة تغيير/.test(t),
      abs: /ABS/i.test(t),
      lowkm: km !== null && km < 30000,
      needsWork, km,
    };
  };
  const NEED_LABEL = { license: "رخصة سارية", engine: "الموتور ما اتحلش", noexp: "مش محتاج مصاريف", fabrika: "فابريكا", abs: "ABS", lowkm: "عداد قليل" };

  // ---------- scoring ----------
  function score(b, a) {
    const hi = a.budget >= 800 ? 2000 : a.budget, lo = Math.round(hi * 0.7);
    if (b.status === "sold") return null;
    if (b.price > hi * 1.1) return null;                       // خارج الميزانية
    if (a.exp === "new" && b.cc >= 1000 && b.type === "sport") return null; // مش هنرشح سوبر سبورت لمبتدئ

    let s = 50; const why = []; const warn = [];
    if (b.price > hi) { s -= 6; warn.push(`أعلى من ميزانيتك بـ ${b.price - hi} ألف — بس السعر قابل للتفاوض`); }
    else if (b.price >= lo) { s += 12; why.push("في حدود ميزانيتك بالظبط"); }
    else if (b.price >= hi * 0.45 || a.exp === "new") { s += 6; why.push(`أقل من ميزانيتك — هيفضلك ${hi - b.price} ألف للصيانة والعدة`); }
    else s -= 4;

    // موديل أحدث وعداد أقل = نقطة زيادة بسيطة (بتفرّق بين البايكات المتشابهة)
    if ((b.year || 0) >= 2012) s += 5; else if ((b.year || 0) >= 2007) s += 3;

    const big = b.cc >= 900, mid = b.cc >= 600 && b.cc < 900;
    if (a.exp === "new") {
      if (b.cc <= 400 || b.type === "scooter") { s += 18; why.push("سهل وآمن كأول بايك"); }
      else if (mid && b.type === "naked") { s += 12; why.push("نيكد 600 — قاعدة مريحة وسهل تتعلم عليه"); }
      else if (mid && b.type === "sport") { s -= 4; warn.push("سبورت 600 قوي على أول بايك — محتاج هدوء في السواقة"); }
      else if (big) { s -= 30; warn.push(`${b.cc}cc كتير جدًا على أول بايك — بنصحك تبدأ بأصغر`); }
    } else if (a.exp === "mid") {
      if (mid) { s += 14; why.push("الفئة المثالية لخبرتك"); }
      else if (big && b.type === "naked") { s += 2; }
      else if (big) { s -= 12; warn.push(`${b.cc}cc سبورت محتاج خبرة أكبر شوية`); }
      else s += 4;
    } else {
      if (big) { s += 14; why.push("قوة تناسب خبرتك"); }
      else if (mid && b.type === "sport") s += 8;
    }

    const uses = a.use && a.use.length ? a.use : ["fun"];
    let useSum = 0;
    uses.forEach((u) => {
      let d = 0, w = null;
      if (u === "city") {
        if (b.type === "scooter") { d = 14; w = "أوتوماتيك ومريح في الزحمة"; }
        else if (b.type === "naked") { d = 10; w = "نيكد — مريح في المشاوير اليومية والزحمة"; }
        else if (b.type === "sport" && big) d = -12;
        else if (b.type === "sport") d = -4;
      } else if (u === "fun") {
        if (b.type === "naked" || b.type === "sport") { d = 8; w = "ممتع في الخروجات والرايدات"; }
      } else if (u === "travel") {
        if (b.type === "touring" || /Hayabusa|Z1000SX|Burgman|GSX-S1000|CB650R/i.test(b.model)) { d = 16; w = "مريح في السفر والطرق السريعة"; }
        else if (b.cc >= 650) { d = 8; w = "قوة كفاية للطرق السريعة"; }
        else if (b.cc <= 400) d = -14;
      } else if (u === "track") {
        if (b.type === "sport") { d = 16; w = "سبورت — مصمم للأداء والسرعة"; }
        else if (b.type === "scooter" || b.type === "cruiser" || b.type === "touring") d = -30;
        else d = -4;
        if ((b.year || 0) >= 2008) d += 4;
      }
      useSum += d; if (w) why.push(w);
    });
    s += Math.round(useSum / uses.length);

    if (a.cat !== "any") {
      if (b.type === a.cat) { s += 12; }
      else if (!(a.cat === "naked" && b.type === "cruiser")) s -= 18;
    }

    if (a.region !== "any") {
      const r = regionOf(b.location);
      if (r === a.region) { s += 10; why.push(`المعاينة قريبة منك (${b.location})`); }
    }

    const f = facts(b);
    if (f.lowkm) s += 3;
    if (f.engine) s += 2;
    (a.needs || []).forEach((n) => { if (f[n]) { s += 6; } else s -= 5; });
    const met = (a.needs || []).filter((n) => f[n]).map((n) => NEED_LABEL[n]);
    if (f.needsWork.length) warn.push(f.needsWork[0]);
    if (!f.license && b.license && /منتهية/.test(b.license)) warn.push("الرخصة منتهية — محتاج تجديد");
    if (b.status === "reserved") { s -= 10; warn.push("عليه اتفاق مبدئي — ممكن تحجز بعده"); }

    return { b, s, pct: Math.max(35, Math.min(97, Math.round(20 + s * 0.7))), why: why.slice(0, 3), warn: warn.slice(0, 2), met };
  }

  // ---------- UI ----------
  const root = document.getElementById("quiz");
  if (!root) return;
  const body = root.querySelector(".quiz-body");
  const bar = root.querySelector(".quiz-bar i");
  let step = 0, ans = { needs: [], use: [] }, lastResults = [], releaseTrap = null;

  // صورة الخلفية: بتتحمّل لما الكويز يتفتح بس، والسؤال الجاي بيجهز بعد ما الحالي يظهر. لو صورة فشلت، الكويز بيكمل عادي.
  const PIC = "/images/quiz/", BG = {};
  const bgEl = document.createElement("div");
  bgEl.className = "quiz-bg"; bgEl.setAttribute("aria-hidden", "true");
  root.querySelector(".quiz-box").prepend(bgEl);
  const loadBg = (st) => {
    if (!st || !st.bg) return null;
    if (!BG[st.bg]) {
      const im = BG[st.bg] = new Image();
      im.alt = ""; im.decoding = "async";
      im.onload = () => im.classList.add("ready");
      im.onerror = () => im.remove();
      im.src = PIC + st.bg + ".webp"; bgEl.append(im);
    }
    return BG[st.bg];
  };
  function paintBg(st) {
    const cur = loadBg(st), nx = st && STEPS[STEPS.indexOf(st) + 1];
    Object.values(BG).forEach((im) => im.classList.toggle("on", im === cur));
    root.classList.toggle("has-bg", !!cur);
    if (!nx) return;
    const next = () => loadBg(nx);
    if (cur && !cur.complete) { cur.addEventListener("load", next, { once: true }); cur.addEventListener("error", next, { once: true }); } else next();
  }


  function open() {
    window.__afterBike = null;
    step = 0; ans = { needs: [], use: [] };
    root.classList.add("open"); root.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden";
    renderStep();
    releaseTrap = trapFocus(root.querySelector(".quiz-box"));
  }
  function close() {
    root.classList.remove("open"); root.setAttribute("aria-hidden", "true"); document.body.style.overflow = "";
    if (releaseTrap) { releaseTrap(); releaseTrap = null; }
    if (location.hash === "#quiz") history.replaceState(null, "", location.pathname + location.search);
  }

  function renderStep() {
    const st = STEPS[step];
    bar.style.width = `${(step / STEPS.length) * 100}%`;
    const isLast = step === STEPS.length - 1;
    paintBg(st);
    const head = `
      <div class="q-count">سؤال ${step + 1} من ${STEPS.length}</div>
      <h3 class="q-title">${st.q}</h3>
      ${st.sub ? `<p class="q-sub">${st.sub}</p>` : ""}`;
    const back = step > 0 ? `<button class="btn btn-ghost q-back">رجوع</button>` : "<span></span>";

    if (st.type === "range") {
      const v = ans[st.key] || st.def;
      body.innerHTML = head + `
        <div class="q-range">
          <div class="qr-val"><b>${v >= st.max ? st.max + "+" : v}</b> ألف جنيه</div>
          <input type="range" min="${st.min}" max="${st.max}" step="${st.step}" value="${v}" aria-label="الميزانية" />
          <div class="qr-ends"><span>${st.min} ألف</span><span>${st.max}+ ألف</span></div>
          <div class="qr-quick">${st.quick.map((q) => `<button data-q="${q}" class="${q === v ? "on" : ""}">${q}</button>`).join("")}</div>
        </div>
        <div class="q-nav">${back}<button class="btn btn-primary q-next">التالي</button></div>`;
      const input = body.querySelector("input"), out = body.querySelector(".qr-val b");
      const set = (n) => {
        ans[st.key] = +n; input.value = n; out.textContent = n >= st.max ? st.max + "+" : n;
        const pct = ((n - st.min) / (st.max - st.min)) * 100;
        input.style.setProperty("--p", pct + "%");
        body.querySelectorAll(".qr-quick button").forEach((b) => b.classList.toggle("on", +b.dataset.q === +n));
      };
      set(v);
      input.oninput = () => set(input.value);
      body.querySelectorAll(".qr-quick button").forEach((b) => b.onclick = () => set(b.dataset.q));
      body.querySelector(".q-next").onclick = () => { step++; renderStep(); };
    } else {
      const sel = st.multi ? (ans[st.key] = ans[st.key] || []) : null;
      const nextLabel = () => isLast ? (sel.length ? "طلّعلي النتيجة" : "مش فارق — طلّعلي النتيجة") : "التالي";
      body.innerHTML = head + `
        <div class="q-opts ${st.multi ? "multi" : ""}">
          ${st.opts.map((o) => `<button class="q-opt ${(st.multi ? sel.includes(o.v) : ans[st.key] === o.v) ? "on" : ""}" data-v="${o.v}">
            <b>${o.t}</b>${o.d ? `<small>${o.d}</small>` : ""}</button>`).join("")}
        </div>
        <div class="q-nav">${back}${st.multi ? `<button class="btn btn-primary q-next">${nextLabel()}</button>` : ""}</div>`;
      const next = body.querySelector(".q-next");
      const refresh = () => { if (!next) return; next.textContent = nextLabel(); next.dataset.block = st.required && !sel.length ? "1" : ""; };
      refresh();
      body.querySelectorAll(".q-opt").forEach((btn) => btn.onclick = () => {
        const v = btn.dataset.v;
        if (st.multi) {
          const i = sel.indexOf(v); i >= 0 ? sel.splice(i, 1) : sel.push(v);
          btn.classList.toggle("on"); refresh();
        } else {
          ans[st.key] = v;
          body.querySelectorAll(".q-opt").forEach((x) => x.classList.toggle("on", x === btn));
          setTimeout(() => { step++; step < STEPS.length ? renderStep() : showResults(); }, 160);
        }
      });
      if (next) next.onclick = () => { if (next.dataset.block) return toast("اختار حاجة واحدة على الأقل"); isLast ? showResults() : (step++, renderStep()); };
    }
    const bk = body.querySelector(".q-back"); if (bk) bk.onclick = () => { step--; renderStep(); };
    body.scrollTop = 0;
  }

  function answersText() {
    const pick = (k) => { const st = STEPS.find((x) => x.key === k); const o = st.opts.find((x) => x.v === ans[k]); return o ? o.t : "—"; };
    const many = (k) => { const st = STEPS.find((x) => x.key === k); const v = ans[k] || []; return v.length ? v.map((x) => (st.opts.find((o) => o.v === x) || {}).t).join("، ") : "—"; };
    const budget = ans.budget >= 800 ? "فوق 800 ألف" : `لحد ${ans.budget} ألف`;
    return { budget, exp: pick("exp"), use: many("use"), cat: pick("cat"), region: pick("region"), needs: many("needs") };
  }

  function resultCard(r, i) {
    const b = r.b;
    return `<article class="r-card" data-code="${b.code}">
      <div class="r-media"><span class="r-rank">${i === 0 ? "الأنسب ليك" : "#" + (i + 1)}</span></div>
      <div class="r-body">
        <div class="r-top"><h4>${esc(title(b))} <span>${b.year || ""}</span></h4><span class="r-pct">${r.pct}%</span></div>
        <div class="r-price">${fmt(b.price)} <small>ألف ج.م</small> · <small>${esc(b.location)}</small></div>
        ${r.why.length ? `<ul class="r-why">${r.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
        ${r.met.length ? `<div class="r-met">${r.met.map((m) => `<span>✓ ${esc(m)}</span>`).join("")}</div>` : ""}
        ${r.warn.length ? `<ul class="r-warn">${r.warn.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
        <div class="r-actions">
          <button class="btn btn-ghost r-view">التفاصيل والصور</button>
          ${b.ad ? `<button type="button" class="btn btn-wa r-ad">كلّم صاحبه</button>` : `<a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`السلام عليكم، عملت "اخترلي بايك" وطلعلي بايك كود ${b.code} — ${title(b)} ${b.year || ""}. عايز أعرف تفاصيل أكتر`)}">عايزه</a>`}
        </div>
      </div></article>`;
  }

  // «التفاصيل والصور»: نقفل النتيجة مؤقتًا ونفتح البايك، ولما البايك يتقفل (× أو رجوع أو زرار الرجوع في الموبايل)
  // نرجع لنفس النتيجة ونفس مكان السكرول — من غير ما يعيد الـ6 أسئلة
  function viewBike(code) {
    const st = body.scrollTop;
    close();
    window.__afterBike = () => {
      root.classList.add("open"); root.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden";
      releaseTrap = trapFocus(root.querySelector(".quiz-box"));
      body.scrollTop = st;
    };
    openBike(code);
  }

  function showResults() {
    paintBg(null);
    bar.style.width = "100%";
    const all = bikes.map((b) => score(b, ans)).filter(Boolean).sort((x, y) => y.s - x.s || x.b.price - y.b.price);
    lastResults = all;
    const top = all.slice(0, 3);
    const a = answersText();
    const newbieBig = ans.exp === "new" && ans.budget >= 400;

    body.innerHTML = top.length ? `
      <div class="q-count">النتيجة</div>
      <h3 class="q-title">دول أنسب ${top.length === 1 ? "بايك" : top.length + " بايكات"} ليك</h3>
      <p class="q-sub">مش الأغلى — الأنسب لخبرتك واستخدامك وميزانيتك.</p>
      ${newbieBig ? `<div class="r-note">نصيحة بصراحة: ميزانيتك كبيرة، بس كأول بايك الأحسن تبدأ بـ 600 نيكد وتحوّش الباقي للعدة (خوذة، جاكيت، جوانتي) والصيانة.</div>` : ""}
      <div class="r-list">${top.map(resultCard).join("")}</div>
      ${all.length > 3 ? `<button class="btn btn-ghost r-more">اعرض كمان ${Math.min(3, all.length - 3)} مناسبين</button><div class="r-list r-extra" hidden>${all.slice(3, 6).map((r, i) => resultCard(r, i + 3)).join("")}</div>` : ""}
      <form class="r-lead" novalidate>
        <h4>عايز أكلمك وأساعدك تختار؟</h4>
        <p>اكتب اسمك ورقمك، وواتساب هيفتح برسالة جاهزة فيها إجاباتك. <b>دوس إرسال</b> وهرد عليك بنفسي بالتفاصيل ومعاد المعاينة.</p>
        <div class="row">
          <input name="name" required maxlength="60" autocomplete="name" placeholder="اسمك" aria-label="اسمك" />
          <input name="phone" required type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="01xxxxxxxxx" dir="ltr" style="text-align:right" aria-label="رقم موبايلك" />
        </div>
        <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;border:0;padding:0" />
        <label class="consent"><input type="checkbox" name="marketing_consent" value="1" /><span>موافق تستلم مننا عروض على واتساب — اختياري</span></label>
        <button class="btn btn-wa" type="submit">كلّمني على واتساب</button>
      </form>
      <div class="q-nav"><button class="btn btn-ghost q-restart">جاوب تاني</button><span></span></div>`
    : `
      <div class="q-count">النتيجة</div>
      <h3 class="q-title">مفيش بايك على الموقع مطابق دلوقتي</h3>
      <p class="q-sub">بس بيجيلي بايكات كل يوم ومش كلها بتتنزل. اكتب اسمك ورقمك، وواتساب هيفتح برسالة جاهزة. <b>دوس إرسال</b> وأنا أدوّرلك على الأنسب ليك.</p>
      <form class="r-lead" novalidate>
        <div class="row">
          <input name="name" required maxlength="60" autocomplete="name" placeholder="اسمك" aria-label="اسمك" />
          <input name="phone" required type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="01xxxxxxxxx" dir="ltr" style="text-align:right" aria-label="رقم موبايلك" />
        </div>
        <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;border:0;padding:0" />
        <label class="consent"><input type="checkbox" name="marketing_consent" value="1" /><span>موافق تستلم مننا عروض على واتساب — اختياري</span></label>
        <button class="btn btn-wa" type="submit">دوّرلي على واتساب</button>
      </form>
      <div class="q-nav"><button class="btn btn-ghost q-restart">جاوب تاني</button><span></span></div>`;

    body.querySelectorAll(".r-card").forEach((c) => {
      const b = bikes.find((x) => x.code === +c.dataset.code);
      const media = c.querySelector(".r-media");
      media.prepend(imgWithFallback(b, 1, (img) => img.replaceWith(Object.assign(document.createElement("div"), { innerHTML: placeholder(b) }).firstElementChild)));
      c.querySelector(".r-view").onclick = () => viewBike(b.code); const ra = c.querySelector(".r-ad"); if (ra) ra.onclick = () => viewBike(b.code);
    });
    const more = body.querySelector(".r-more");
    if (more) more.onclick = () => { body.querySelector(".r-extra").hidden = false; more.remove(); body.querySelectorAll(".r-extra .r-card").forEach((c) => {
      const b = bikes.find((x) => x.code === +c.dataset.code);
      c.querySelector(".r-media").prepend(imgWithFallback(b, 1, (img) => img.replaceWith(Object.assign(document.createElement("div"), { innerHTML: placeholder(b) }).firstElementChild)));
      c.querySelector(".r-view").onclick = () => viewBike(b.code); const ra = c.querySelector(".r-ad"); if (ra) ra.onclick = () => viewBike(b.code);
    }); };
    body.querySelector(".q-restart").onclick = () => { step = 0; ans = { needs: [], use: [] }; renderStep(); };
    body.querySelector(".r-lead").onsubmit = (e) => submitLead(e, top, a);
    body.scrollTop = 0;
  }

  function submitLead(e, top, a) {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get("name") || "").trim();
    const phone = String(f.get("phone") || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d+]/g, "");
    if (!name) return fieldError(e.target.name, "اكتب اسمك");
    if (!/^(\+?20)?0?1[0125]\d{8}$/.test(phone)) return fieldError(e.target.phone, "اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01)");
    const picks = top.map((r) => `كود ${r.b.code} (${title(r.b)} ${r.b.year || ""})`).join("، ");
    const lead = {
      source: "اخترلي بايك", name, phone, website: f.get("website") || "",
      model: picks ? `اخترلي بايك: ${picks}` : `اخترلي بايك — ${a.cat} ${a.budget}`,
      budget: a.budget, experience: a.exp, use: a.use, type: a.cat, city: a.region, needs: a.needs, picks,
      marketing_consent: f.get("marketing_consent") === "1",
    };
    lead.consent_at = lead.marketing_consent ? new Date().toISOString() : null;
    // السيرفر بيفحص الطلب ويعدّه، وبيكتبه في Notion ويبعت إشعار (إلا لو QUIZ_TO_NOTION = off، شوف api/lead.js). واتساب مش بيستنى الرد
    try { fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead), keepalive: true }).catch(() => {}); } catch (err) { /* ignore */ }
    const local = "0" + phone.replace(/^(\+?20)?0?/, "");
    const msg = [
      `السلام عليكم، أنا ${name}. عملت "اخترلي بايك" على الموقع.`, "",
      `الاسم: ${name}`, `الموبايل: ${local}`, "",
      `الميزانية: ${a.budget}`, `الخبرة: ${a.exp}`, `الاستخدام: ${a.use}`, `الشكل: ${a.cat}`, `المكان: ${a.region}`, `محتاج: ${a.needs}`, "",
      ...(top.length ? ["البايكات اللي اترشحتلي:", ...top.map((r) => `- كود ${r.b.code}: ${title(r.b)} ${r.b.year || ""} (${fmt(r.b.price)} ألف)`)] : ["مفيش بايك مطابق دلوقتي، دوّرلي على واحد."]),
      ...(lead.marketing_consent ? ["", "موافق أستلم عروض على واتساب."] : []),
    ].join("\n");
    sendWA(WHATSAPP, msg, { show: true });
  }

  // ---------- wiring ----------
  document.querySelectorAll("[data-quiz]").forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); open(); }));
  root.querySelector(".quiz-close").onclick = close;
  root.addEventListener("click", (e) => { if (e.target === root) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("open")) close(); });
  if (location.hash === "#quiz") open();
  window.addEventListener("hashchange", () => { if (location.hash === "#quiz") open(); });

  window.__quiz = { score, facts, regionOf, STEPS }; // للتجربة
})();
