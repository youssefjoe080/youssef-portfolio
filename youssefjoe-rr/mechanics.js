// «عايز مكانيكي» (/mechanics): الميكانيكية النشطين من /api/mech?op=list
// الترتيب: الموثّق الأول، وبعده الأقرب للمنطقة اللي اختارها (نفس الحي ← نفس المحافظة)، وبعده التقييم.
(function () {
  const list = document.getElementById("mxList");
  if (!list) return;
  const SPECS = { japanese: "ياباني", chinese: "صيني", racing: "ريس", scooter: "سكوتر", general: "عام" };
  const TYPES = { shop: "🏠 ورشة", mobile: "🛵 بيجي للبيت" };
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\u064B-\u0652]/g, "").replace(/\s+/g, " ").trim();
  const stars = (r) => { const n = Math.round(Number(r) || 0); return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n); };
  const wa = (p) => (/^01\d{9}$/.test(p) ? "20" + p.slice(1) : "");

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
    if (d && norm(m.district + " " + m.area).includes(d)) return 2;
    if (state.gov && m.governorate === state.gov) return 1;
    return 0;
  };

  function card(m) {
    const n = near(m), w = wa(m.phone);
    return `<article class="mc">
      <a class="mc-main" href="/m/${m.id}">
        <span class="mc-photo">${m.photo_url ? `<img src="${esc(m.photo_url)}" alt="" loading="lazy" decoding="async" />` : `<span aria-hidden="true">🔧</span>`}</span>
        <span class="mc-info">
          <b class="mc-name">${esc(m.name)}${m.is_verified ? ` <span class="mc-ver" title="YJ اتأكد من الورشة">✓ موثّق</span>` : ""}</b>
          <small class="mc-loc">📍 ${esc(m.district)}، ${esc(m.governorate)}${n === 2 && state.dist ? ` <i class="mc-near">قريب منك</i>` : ""}</small>
          ${m.reviews ? `<small class="mc-rate"><span class="stars">${stars(m.rating)}</span> <b>${m.rating}</b> (${m.reviews})</small>` : ""}
          <span class="mc-tags"><span class="mc-tag type">${TYPES[m.type] || ""}</span>${m.specialty.map((s) => `<span class="mc-tag">${esc(SPECS[s] || "")}</span>`).join("")}</span>
        </span>
      </a>
      <div class="mc-actions">
        <a class="btn btn-primary" href="tel:${esc(m.phone)}">📞 كلّمه</a>
        ${m.maps_url ? `<a class="btn btn-ghost" href="${esc(m.maps_url)}" target="_blank" rel="noopener">📍 اللوكيشن</a>` : w ? `<a class="btn btn-ghost" href="https://wa.me/${w}?text=${encodeURIComponent("السلام عليكم، لقيتك على موقع YJ — عايز أسأل على صيانة موتوسيكل.")}" target="_blank" rel="noopener">واتساب</a>` : ""}
      </div>
    </article>`;
  }

  function render() {
    sync();
    if (!items.length) {
      count.textContent = "";
      list.innerHTML = `<div class="mx-empty"><span aria-hidden="true">🔧</span><b>بنضيف الميكانيكية دلوقتي</b><p>لو إنت ميكانيكي، كن أول واحد في منطقتك.</p><a class="btn btn-primary" href="/mechanic-join">ضيف ورشتك</a></div>`;
      return;
    }
    const res = items
      .filter((m) => !state.gov || m.governorate === state.gov)
      .filter((m) => !state.type || m.type === state.type)
      .filter((m) => !state.spec.length || state.spec.some((s) => m.specialty.includes(s)))
      .sort((a, b) => (b.is_verified - a.is_verified) || (near(b) - near(a)) || ((b.rating || 0) - (a.rating || 0)) || (b.reviews - a.reviews) || (b.id - a.id));
    count.innerHTML = res.length ? `<b>${res.length}</b> ميكانيكي${state.gov ? ` في ${esc(state.gov)}` : ""}` : "";
    list.innerHTML = res.length ? res.map(card).join("") : `<div class="mx-empty"><span aria-hidden="true">🔍</span><b>مفيش ميكانيكي بالمواصفات دي هنا لسه</b><p>جرّب تشيل فلتر، أو قولّنا منطقتك ونرشّحلك.</p>
      <div class="mx-empty-actions"><button type="button" class="btn btn-ghost" id="mxClear">شيل الفلاتر</button><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/201041322971?text=${encodeURIComponent(`السلام عليكم، عايز ميكانيكي موتوسيكلات في ${state.dist ? state.dist + "، " : ""}${state.gov || "منطقتي"}`)}">اسألنا على واتساب</a></div></div>`;
    const c = document.getElementById("mxClear");
    if (c) c.onclick = () => { state.type = ""; state.spec = []; state.gov = ""; gov.value = ""; render(); };
  }

  gov.onchange = () => { state.gov = gov.value; render(); };
  let t; dist.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { state.dist = dist.value.trim().slice(0, 40); render(); }, 200); });
  typeBox.addEventListener("click", (e) => { const b = e.target.closest(".mx-chip"); if (!b) return; state.type = b.dataset.v; render(); });
  specBox.addEventListener("click", (e) => { const b = e.target.closest(".mx-chip"); if (!b) return; const v = b.dataset.v; state.spec = state.spec.includes(v) ? state.spec.filter((x) => x !== v) : [...state.spec, v]; render(); });

  fetch("/api/mech?op=list").then((r) => r.json()).then((d) => { items = (d && d.items) || []; render(); })
    .catch(() => { list.innerHTML = `<div class="mx-empty"><b>مقدرناش نحمّل القايمة</b><p>اتأكد من النت وجرّب تاني.</p><button type="button" class="btn btn-ghost" onclick="location.reload()">جرّب تاني</button></div>`; });
})();
