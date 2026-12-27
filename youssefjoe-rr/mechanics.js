// «عايز مكانيكي» (/mechanics): الميكانيكية النشطين من /api/mech?op=list
// الترتيب: الموثّق الأول، وبعده الأقرب للمنطقة اللي اختارها (نفس الحي ← نفس المحافظة)، وبعده التقييم.
(function () {
  const list = document.getElementById("mxList");
  if (!list) return;
  const SPECS = { japanese: "ياباني", chinese: "صيني", racing: "ريس", scooter: "سكوتر", general: "عام" };
  const TYPES = { shop: "ورشة", mobile: "بيجي للبيت" };
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\u064B-\u0652]/g, "").replace(/\s+/g, " ").trim();
  const stars = (r) => { const n = Math.round(Number(r) || 0); return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n); };
  const wa = (p) => (/^01\d{9}$/.test(p) ? "20" + p.slice(1) : "");
  // واتساب الميكانيكي بنفس رقمه (زي ما /mechanic-join بتوعده)
  const waBtn = (w) => (w ? `<a class="btn btn-wa" href="https://wa.me/${w}?text=${encodeURIComponent("السلام عليكم، لقيتك على موقع YJ — عايز أسأل على صيانة موتوسيكل.")}" target="_blank" rel="noopener">واتساب</a>` : "");

  const gov = $("#mxGov"), dist = $("#mxDist"), typeBox = $("#mxType"), specBox = $("#mxSpec"), count = $("#mxCount");
  const params = new URLSearchParams(location.search);
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("yj_mech_area") || "{}"); } catch (e) { saved = {}; }
  const state = {
    gov: params.get("gov") || saved.gov || "",
    dist: params.get("d") || saved.dist || "",
    type: ["shop", "mobile"].includes(params.get("type")) ? params.get("type") : "",
    spec: (params.get("s") || "").split(",").filter((x) => SPECS[x]),
  };
  if (![...gov.options].some((o) => o.value === state.gov)) state.gov = "";
  gov.value = state.gov; dist.value = state.dist;
  let items = [];

  function sync() {
    const u = new URLSearchParams();
    if (state.gov) u.set("gov", state.gov);
    if (state.dist) u.set("d", state.dist);
    if (state.type) u.set("type", state.type);
    if (state.spec.length) u.set("s", state.spec.join(","));
    const q = u.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : ""));
    try { localStorage.setItem("yj_mech_area", JSON.stringify({ gov: state.gov, dist: state.dist })); } catch (e) { /* ignore */ }
    typeBox.querySelectorAll(".mx-chip").forEach((b) => b.classList.toggle("on", b.dataset.v === state.type));
    specBox.querySelectorAll(".mx-chip").forEach((b) => { const on = state.spec.includes(b.dataset.v); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
  }

  const near = (m) => {
    const d = norm(state.dist);
    if (d && (norm(m.district + " " + m.area).includes(d) || samePlace(state.dist, m.district + " " + m.area))) return 2;
    if (state.gov && m.governorate === state.gov) return 1;
    return 0;
  };

  function card(m) {
    const n = near(m), w = wa(m.phone);
    return `<article class="mc">
      <a class="mc-main" href="/m/${m.id}">
        <span class="mc-photo">${m.photo_url ? `<img src="${esc(m.photo_url)}" alt="" loading="lazy" decoding="async" />` : `<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/></svg></span>`}</span>
        <span class="mc-info">
          <b class="mc-name">${esc(m.name)}${m.is_verified ? ` <span class="mc-ver" title="YJ اتأكد من الورشة">✓ موثّق</span>` : ""}</b>
          <small class="mc-loc">${esc(m.district)}، ${esc(m.governorate)}${n === 2 && state.dist ? ` <i class="mc-near">قريب منك</i>` : ""}</small>
          ${m.reviews ? `<small class="mc-rate"><span class="stars">${stars(m.rating)}</span> <b>${m.rating}</b> (${m.reviews})</small>` : ""}
          <span class="mc-tags"><span class="mc-tag type">${TYPES[m.type] || ""}</span>${m.specialty.map((s) => `<span class="mc-tag">${esc(SPECS[s] || "")}</span>`).join("")}</span>
        </span>
      </a>
      <div class="mc-actions">
        <a class="btn btn-primary" href="tel:${esc(m.phone)}">كلّمه</a>
        ${waBtn(w)}
        ${m.maps_url ? `<a class="btn btn-ghost" href="${esc(m.maps_url)}" target="_blank" rel="noopener">اللوكيشن</a>` : ""}
      </div>
    </article>`;
  }

  function render() {
    sync();
    if (!items.length) {
      count.textContent = "";
      list.innerHTML = `<div class="mx-empty"><span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/></svg></span><b>بنضيف الميكانيكية دلوقتي</b><p>لو إنت ميكانيكي، كن أول واحد في منطقتك.</p><a class="btn btn-primary" href="/mechanic-join">سجل ورشتك — أول شهر مجانًا</a></div>`;
      return;
    }
    const res = items
      .filter((m) => !state.gov || m.governorate === state.gov)
      .filter((m) => !state.type || m.type === state.type)
      .filter((m) => !state.spec.length || state.spec.some((s) => m.specialty.includes(s)))
      .sort((a, b) => (b.is_verified - a.is_verified) || (near(b) - near(a)) || ((b.rating || 0) - (a.rating || 0)) || (b.reviews - a.reviews) || (b.id - a.id));
    count.innerHTML = res.length ? `<b>${res.length}</b> ميكانيكي${state.gov ? ` في ${esc(state.gov)}` : ""}` : "";
    list.innerHTML = res.length ? res.map(card).join("") : `<div class="mx-empty"><span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span><b>مفيش ميكانيكي بالمواصفات دي هنا لسه</b><p>جرّب تشيل فلتر، أو قولّنا منطقتك ونرشّحلك.</p>
      <div class="mx-empty-actions"><button type="button" class="btn btn-ghost" id="mxClear">شيل الفلاتر</button><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/201041322971?text=${encodeURIComponent(`السلام عليكم، عايز ميكانيكي موتوسيكلات في ${state.dist ? state.dist + "، " : ""}${state.gov || "منطقتي"}`)}">اسألنا على واتساب</a></div></div>`;
    const c = document.getElementById("mxClear");
    if (c) c.onclick = () => { state.type = ""; state.spec = []; state.gov = ""; gov.value = ""; render(); };
  }

  gov.onchange = () => { state.gov = gov.value; render(); };
  let t; dist.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { state.dist = dist.value.trim().slice(0, 40); render(); }, 200); });
  typeBox.addEventListener("click", (e) => { const b = e.target.closest(".mx-chip"); if (!b) return; state.type = b.dataset.v; render(); });
  specBox.addEventListener("click", (e) => { const b = e.target.closest(".mx-chip"); if (!b) return; const v = b.dataset.v; state.spec = state.spec.includes(v) ? state.spec.filter((x) => x !== v) : [...state.spec, v]; render(); });

  // ---------- «شوف مين الميكانيكي القريب منك»: 3 أسئلة ← الأنسب + اختيارين قريبين ----------
  // الأقرب = نفس الحي اللي كتبه (لو كتب) جوه نفس المحافظة. الأفضل = متخصص في نوع بايكه، والنوع (ورشة/بيجي)، وموثّق، والتقييم.
  let loaded = false, afterLoad = () => {};
  const F = document.getElementById("mxFind"), fBtn = document.getElementById("mxFindBtn");
  if (F && fBtn) {
    const fBody = F.querySelector(".quiz-body"), fBar = F.querySelector(".quiz-bar i");
    const BIKE = [
      { v: "japanese", t: "ياباني", s: "هوندا، ياماها، سوزوكي، كاواساكي" },
      { v: "chinese", t: "صيني", s: "زونتس، كيواي، والماركات الصيني" },
      { v: "racing", t: "ريس / سبور", s: "بايكات الريس والسبور" },
      { v: "scooter", t: "سكوتر", s: "سكوترات أوتوماتيك" },
      { v: "", t: "مش متأكد", s: "هاتلي أشطر واحد قريب مني" },
    ];
    const WAYS = [
      { v: "shop", t: "أروحله الورشة", s: "أقرب ورشة ليك" },
      { v: "mobile", t: "ييجي لحد عندي", s: "ميكانيكي بييجي البيت" },
      { v: "", t: "مش فارقة", s: "الأنسب وخلاص" },
    ];
    const BIKE_TXT = { japanese: "ياباني", chinese: "صيني", racing: "ريس", scooter: "سكوتر" };
    const TOTAL = 3;
    let fStep = 0, fAns = {}, release = null;

    function fOpen() {
      fStep = 0; fAns = { spec: null, gov: state.gov || "", dist: state.dist || "", type: null };
      F.classList.add("open"); F.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden";
      fRender();
      release = typeof window.trapFocus === "function" ? window.trapFocus(F.querySelector(".quiz-box")) : null;
    }
    function fClose() {
      F.classList.remove("open"); F.setAttribute("aria-hidden", "true"); document.body.style.overflow = "";
      if (release) { release(); release = null; }
      if (location.hash === "#find") history.replaceState(null, "", location.pathname + location.search);
    }
    const head = (q, sub) => `<div class="q-count">سؤال ${fStep + 1} من ${TOTAL}</div><h3 class="q-title">${q}</h3>${sub ? `<p class="q-sub">${sub}</p>` : ""}`;
    const opts = (arr, cur) => `<div class="q-opts">${arr.map((o) => `<button type="button" class="q-opt${cur === o.v ? " on" : ""}" data-v="${o.v}"><b>${o.t}</b><small>${o.s}</small></button>`).join("")}</div>`;
    const backBtn = `<button type="button" class="btn btn-ghost q-back">رجوع</button>`;
    // بعد ما الخطوة تتغير الزرار اللي اتداس عليه بيختفي، فنرجّع الفوكس لأول اختيار (علشان الكيبورد)
    const focusFirst = () => setTimeout(() => { if (fBody.contains(document.activeElement)) return; const o = fBody.querySelector(".q-opt.on") || fBody.querySelector(".q-opt"); if (o) o.focus({ preventScroll: true }); }, 40);

    function fRender() {
      fBar.style.width = `${(fStep / TOTAL) * 100}%`;
      fBody.scrollTop = 0;
      if (fStep === 0) {
        fBody.innerHTML = head("بايكك نوعه إيه؟", "علشان نجيبلك ميكانيكي فاهم في نوعه.") + opts(BIKE, fAns.spec);
        fBody.querySelectorAll(".q-opt").forEach((b) => (b.onclick = () => { fAns.spec = b.dataset.v; fStep = 1; fRender(); }));
        focusFirst();
      } else if (fStep === 1) {
        const govs = [...gov.options].filter((o) => o.value).map((o) => `<option${o.value === fAns.gov ? " selected" : ""}>${esc(o.value)}</option>`).join("");
        fBody.innerHTML = head("إنت فين؟", "اختار محافظتك، واكتب الحي لو حابب، علشان نطلعلك الأقرب.") + `
          <div class="mxf-area">
            <label class="mx-field"><span>المحافظة</span><select id="mxfGov"><option value="">اختار المحافظة</option>${govs}</select></label>
            <label class="mx-field"><span>الحي أو المنطقة (اختياري)</span><input id="mxfDist" type="text" maxlength="40" autocomplete="off" placeholder="مثال: فيصل، مدينة نصر" value="${esc(fAns.dist)}" /></label>
          </div>
          <div class="q-nav">${backBtn}<button type="button" class="btn btn-primary" id="mxfNext"${fAns.gov ? "" : " disabled"}>التالي</button></div>`;
        const g = fBody.querySelector("#mxfGov"), d = fBody.querySelector("#mxfDist"), nx = fBody.querySelector("#mxfNext");
        g.onchange = () => { fAns.gov = g.value; nx.disabled = !g.value; };
        d.oninput = () => { fAns.dist = d.value.trim().slice(0, 40); };
        d.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); nx.click(); } };
        nx.onclick = () => { if (!fAns.gov) return g.focus(); fAns.dist = d.value.trim().slice(0, 40); fStep = 2; fRender(); };
        fBody.querySelector(".q-back").onclick = () => { fStep = 0; fRender(); };
      } else {
        fBody.innerHTML = head("تحب تروحله ولا ييجي لحد عندك؟") + opts(WAYS, fAns.type) + `<div class="q-nav">${backBtn}<span></span></div>`;
        fBody.querySelectorAll(".q-opt").forEach((b) => (b.onclick = () => { fAns.type = b.dataset.v; fStep = 3; fResults(); }));
        fBody.querySelector(".q-back").onclick = () => { fStep = 1; fRender(); };
        focusFirst();
      }
    }

    // تقييم مظبوط على عدد التقييمات: 5 نجوم من تقييم واحد ما تغلبش 4.7 من 30
    const bayes = (m) => (m.reviews ? ((Number(m.rating) || 0) * m.reviews + 4 * 3) / (m.reviews + 3) : 4);
    function score(m) {
      const r = { m, s: 0, why: [] };
      if (fAns.spec) {
        if (m.specialty.includes(fAns.spec)) { r.s += 30; r.why.push(`✓ متخصص ${BIKE_TXT[fAns.spec]}`); }
        else if (m.specialty.includes("general")) { r.s += 15; r.why.push("✓ ميكانيكي عام"); }
        else return null;
      } else r.s += 20;
      const d = norm(fAns.dist), md = norm(m.district);
      if (d && (norm(m.district + " " + m.area).includes(d) || (md && d.includes(md)) || samePlace(fAns.dist, m.district + " " + m.area))) { r.s += 30; r.why.push(`في ${m.district} — قريب منك`); }
      else r.why.push(`${m.district}، ${m.governorate}`);
      if (!fAns.type || m.type === fAns.type) { r.s += 15; if (fAns.type) r.why.push(fAns.type === "mobile" ? "✓ بييجي لحد عندك" : "✓ عنده ورشة"); }
      else r.why.push(m.type === "shop" ? "ورشة بس" : "بييجي للبيت بس");
      if (m.is_verified) r.s += 10;
      r.s += Math.max(0, (bayes(m) - 3) * 10);
      if (m.reviews) r.why.push(`★ ${m.rating} من ${m.reviews} تقييم`);
      return r;
    }
    function fcard(r, best) {
      const m = r.m, w = wa(m.phone);
      return `<article class="mc mxf-card${best ? " best" : ""}">
        ${best ? `<span class="mxf-badge">الأنسب ليك</span>` : ""}
        <a class="mc-main" href="/m/${m.id}">
          <span class="mc-photo">${m.photo_url ? `<img src="${esc(m.photo_url)}" alt="" loading="lazy" decoding="async" />` : `<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/></svg></span>`}</span>
          <span class="mc-info">
            <b class="mc-name">${esc(m.name)}${m.is_verified ? ` <span class="mc-ver" title="YJ اتأكد من الورشة">✓ موثّق</span>` : ""}</b>
            <span class="mxf-why">${r.why.map((x) => `<span>${esc(x)}</span>`).join("")}</span>
          </span>
        </a>
        <div class="mc-actions">
          <a class="btn btn-primary" href="tel:${esc(m.phone)}">كلّمه</a>
          ${waBtn(w)}
        ${m.maps_url ? `<a class="btn btn-ghost" href="${esc(m.maps_url)}" target="_blank" rel="noopener">اللوكيشن</a>` : ""}
        </div>
        ${best ? `<a class="mxf-page" href="/m/${m.id}">شوف صفحته وتقييماته ←</a>` : ""}
      </article>`;
    }
    function fResults() {
      fBar.style.width = "100%";
      fBody.scrollTop = 0;
      try { localStorage.setItem("yj_mech_area", JSON.stringify({ gov: fAns.gov, dist: fAns.dist })); } catch (e) { /* ignore */ }
      if (!loaded) { fBody.innerHTML = `<div class="q-count">بندوّرلك…</div><div class="mx-skel mxf-skel"></div>`; return; }
      const res = items.filter((m) => m.governorate === fAns.gov).map(score).filter(Boolean)
        .sort((a, b) => (b.s - a.s) || (b.m.reviews - a.m.reviews) || (b.m.id - a.m.id));
      const where = (fAns.dist ? fAns.dist + "، " : "") + fAns.gov;
      const what = fAns.spec ? `ميكانيكي ${BIKE_TXT[fAns.spec]}` : "ميكانيكي";
      const again = `<button type="button" class="btn btn-ghost" data-f="again">غيّر اختياراتك</button>`;
      if (!res.length) {
        const ask = `السلام عليكم، بدوّر على ${what} موتوسيكلات في ${where}${fAns.type === "mobile" ? "، يكون بييجي لحد عندي" : ""}. ممكن ترشّحولي حد؟`;
        fBody.innerHTML = `<div class="mx-empty mxf-empty"><span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span><b>لسه مفيش ${esc(what)} في ${esc(where)} على YJ</b>
          <p>ابعتلنا طلبك على واتساب، وهنرشّحلك حد في منطقتك.</p>
          <div class="mx-empty-actions"><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/201041322971?text=${encodeURIComponent(ask)}">ابعت طلبك على واتساب</a>${again}</div></div>`;
      } else {
        const [best, ...rest] = res;
        fBody.innerHTML = `<div class="q-count">نتيجتك</div><h3 class="q-title">الأنسب ليك في ${esc(where)}</h3>
          ${fcard(best, true)}
          ${rest.length ? `<p class="mxf-more">اختيارات تانية قريبة منك</p>${rest.slice(0, 2).map((r) => fcard(r)).join("")}` : ""}
          <div class="mxf-foot">${res.length > 3 ? `<button type="button" class="btn btn-ghost" data-f="all">شوف الـ${res.length} كلهم</button>` : ""}${again}</div>`;
      }
      const ag = fBody.querySelector('[data-f="again"]');
      if (ag) ag.onclick = () => { fStep = 0; fRender(); };
      const all = fBody.querySelector('[data-f="all"]');
      if (all) all.onclick = () => {
        state.gov = fAns.gov; state.dist = fAns.dist; state.type = ""; state.spec = fAns.spec ? [fAns.spec, "general"] : [];
        gov.value = state.gov; dist.value = state.dist; render(); fClose();
        list.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    }

    fBtn.addEventListener("click", fOpen);
    F.querySelector(".quiz-close").onclick = fClose;
    F.addEventListener("click", (e) => { if (e.target === F) fClose(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && F.classList.contains("open")) fClose(); });
    if (location.hash === "#find") fOpen();
    window.addEventListener("hashchange", () => { if (location.hash === "#find" && !F.classList.contains("open")) fOpen(); });
    afterLoad = () => { if (F.classList.contains("open") && fStep === 3) fResults(); };
  }

  fetch("/api/mech?op=list").then((r) => r.json()).then((d) => { items = (d && d.items) || []; loaded = true; render(); afterLoad(); })
    .catch(() => { loaded = true; afterLoad(); list.innerHTML = `<div class="mx-empty"><b>مقدرناش نحمّل القايمة</b><p>اتأكد من النت وجرّب تاني.</p><button type="button" class="btn btn-ghost" onclick="location.reload()">جرّب تاني</button></div>`; });
})();
