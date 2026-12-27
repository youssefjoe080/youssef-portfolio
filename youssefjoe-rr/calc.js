// ====== «بايكك يساوي كام؟» ======
// المدى بيتحسب من أسعار الإعلانات بس (data/bike-values.json، بيتبني بـ tools/build-values.py). حالة البايك والعداد بيحرّكوا مكانك جوه المدى، ومش بيطلّعوك براه.
// موديل إعلاناته أقل من 3؟ مش بنخمّن رقم، بنقول «منعرفش». بيتحمّل بعد app.js (بيستخدم bikes و norm و esc و waLink و BRAND_AR).
(function () {
  const VALUES_URL = "/data/bike-values.json";
  const AD_PRICE = Date.now() < Date.parse("2027-01-02T00:00:00+02:00") ? 100 : 200; // زي sell.js و api/_lib/ad-price.js
  const digits = (v) => String(v || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, "");
  let DATA = null, wait = null;
  const load = () => wait || (wait = fetch(VALUES_URL).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => (DATA = j && j.models ? j : { models: {} })).catch(() => { wait = null; return null; }));
  const ready = () => Object.keys((DATA && DATA.models) || {}).filter((m) => Object.keys(DATA.models[m].years).length);
  const squash = (s) => norm(s).replace(/\s/g, "");
  const few = () => (DATA && DATA.few) || []; // موديلات معروفة، بس إعلاناتها مش كفاية لسعر
  const brandOf = (n) => Object.keys(BRAND_AR).find((b) => n.toLowerCase().startsWith(b.toLowerCase() + " ")) || "";
  const aka = (n) => ((DATA && DATA.models[n]) || {}).aka || [];
  // كل الكلام اللي ممكن يتكتب للموديل: بالإنجليزي وبالعربي وبالأسماء التانية
  const HAY = new Map();
  const hay = (n) => {
    if (HAY.has(n)) return HAY.get(n);
    const h = [n, BRAND_AR[brandOf(n)] || "", ...aka(n)].map(squash).join(" ");
    if (DATA) HAY.set(n, h); // قبل ما الأسعار تحمّل الأسماء التانية بتبقى ناقصة، فمانحفظهاش
    return h;
  };

  // القايمة: الموديلات اللي ليها سعر الأول، وبعدها باقي موديلات الموقع
  let NAMES = null;
  function names() {
    if (NAMES) return NAMES;
    const known = ready(), rest = new Map();
    bikes.forEach((b) => {
      const n = `${b.brand} ${b.fam}`.replace(/\s+/g, " ").trim();
      if (b.fam && /[a-z]/i.test(n) && !find(n) && !rest.has(squash(n))) rest.set(squash(n), n);
    });
    few().forEach((n) => { if (!rest.has(squash(n))) rest.set(squash(n), n); });
    const list = [...known, ...[...rest.values()].sort((a, b) => a.localeCompare(b))];
    if (DATA) NAMES = list;
    return list;
  }
  // «هورنت 600» / «hornet 600» / «Honda Hornet 600 ABS» → نفس الموديل
  function find(v) {
    const q = squash(v); if (!q) return "";
    const known = ready(), exact = known.find((k) => squash(k) === q); if (exact) return exact;
    const same = known.filter((k) => aka(k).some((a) => squash(a) === q)); if (same.length === 1) return same[0];
    const b = bikes.find((x) => squash(`${x.brand} ${x.model}`) === q || squash(x.model) === q);
    const fam = squash(b ? `${b.brand} ${b.fam}` : `${familyOf(v)}`);
    return known.find((k) => squash(k) === fam || squash(k.replace(/^\S+\s/, "")) === fam || (/fireblade/.test(fam) && /cbr1000rr/.test(squash(k)))) || "";
  }

  // كتب «هورنت» بس؟ دي ممكن تكون 600 أو 919، فبنطلب منه يختار من القايمة
  const vague = (v) => { const q = parseQuery(v).tokens; return q.length && !find(v) ? ready().filter((k) => q.every((t) => hay(k).includes(t))) : []; };

  function compute(c) {
    const m = find(c.model), y = Number(c.year);
    if (!m) return { miss: "model" };
    const yrs = DATA.models[m].years, d = yrs[y];
    if (!d) return { miss: "year", model: m, years: Object.keys(yrs).map(Number).sort((a, b) => a - b) };
    const km = Number(c.km) || 0, up = [], dn = []; let s = 0;
    if (c.lic === "ok") { s += .3; up.push("الرخصة سارية"); } else if (c.lic === "bad") { s -= .4; dn.push("الرخصة منتهية"); }
    if (c.paint === "fab") { s += .25; up.push("الدهان فابريكا"); } else { s -= .25; dn.push("البايك مرشوش"); }
    if (c.fix === "no") { s += .2; up.push("مش محتاج مصاريف"); } else if (c.fix === "yes") { s -= .35; dn.push("محتاج مصاريف"); } else { s -= .05; dn.push("محتاج حاجات بسيطة"); }
    if (km && d.km) { if (km < d.km * .75) { s += .25; up.push("العداد أقل من المعتاد"); } else if (km > d.km * 1.3) { s -= .25; dn.push("العداد عالي"); } }
    s = Math.max(-1, Math.min(1, s));
    const span = d.hi - d.lo, w = span * .55, a = d.lo + ((s + 1) / 2) * (span - w), step = d.hi < 100 ? 1 : 5, rnd = (n) => Math.round(n / step) * step; // تحت الـ100 ألف: لأقرب ألف
    let lo = rnd(a), hi = rnd(a + w); if (hi <= lo) hi = lo + step;
    return { lo, hi, min: Math.min(lo, rnd(d.lo)), max: Math.max(hi, rnd(d.hi)), d, year: y, model: m, at: span ? ((a - d.lo) / span) * 100 : 0, w: 55, up, dn };
  }

  // ---------- خانة الموديل: اقتراحات وإنت بتكتب ----------
  function picker(input, onPick) {
    const box = document.createElement("div"); box.className = "pm-list"; box.id = input.id + "List"; box.hidden = true; box.setAttribute("role", "listbox");
    input.closest(".pickm").appendChild(box);
    input.setAttribute("role", "combobox"); input.setAttribute("aria-autocomplete", "list"); input.setAttribute("aria-controls", box.id); input.setAttribute("aria-expanded", "false");
    const show = (on) => { box.hidden = !on; input.setAttribute("aria-expanded", String(on)); };
    let cur = -1;
    const draw = () => {
      const q = parseQuery(input.value).tokens, known = new Set(ready());
      const list = names().filter((n) => q.every((t) => hay(n).includes(t.replace(/\s/g, "")))).slice(0, 24);
      cur = -1;
      box.innerHTML = list.map((n) => `<button type="button" role="option" tabindex="-1" data-m="${esc(n)}"><bdi dir="ltr">${esc(n)}</bdi>${known.has(n) ? "<small>ليه سعر</small>" : ""}</button>`).join("");
      show(list.length > 0 && !(list.length === 1 && list[0] === input.value));
    };
    const choose = (v) => { input.value = v; show(false); input.dispatchEvent(new Event("change", { bubbles: true })); if (onPick) onPick(v); };
    input.addEventListener("focus", () => load().then(() => { if (document.activeElement === input) draw(); }));
    input.addEventListener("input", draw);
    input.addEventListener("keydown", (e) => {
      const o = [...box.children];
      if (e.key === "Escape") return show(false);
      if (box.hidden || !o.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); cur = (cur + (e.key === "ArrowDown" ? 1 : -1) + o.length) % o.length; o.forEach((x, i) => x.classList.toggle("on", i === cur)); o[cur].scrollIntoView({ block: "nearest" }); }
      else if (e.key === "Enter" && cur > -1) { e.preventDefault(); choose(o[cur].dataset.m); }
    });
    // mousedown قبل ما الخانة تفقد الفوكس
    box.addEventListener("mousedown", (e) => e.preventDefault());
    box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) choose(b.dataset.m); });
    input.addEventListener("blur", () => setTimeout(() => show(false), 120));
  }
  const numeric = (form) => ["year", "km"].forEach((n) => { const el = form.elements[n]; if (el) el.addEventListener("input", () => { const v = digits(el.value); if (v !== el.value) el.value = v; }); });

  // ---------- الرئيسية: «عايز أبيع» بيودّي على /sell بالبيانات ----------
  const hm = document.getElementById("hmSell");
  if (hm) { picker(hm.elements.model, () => { if (!hm.elements.year.value) hm.elements.year.focus(); }); numeric(hm); }

  // ---------- صفحة بيع ----------
  const form = document.getElementById("calcForm");
  if (!form) return;
  const out = document.getElementById("calcOut"), missBox = document.getElementById("calcMiss"), tabs = document.getElementById("sellTabs");
  const read = () => ({ model: form.elements.model.value.trim(), year: digits(form.elements.year.value), km: digits(form.elements.km.value), lic: form.elements.lic.value, paint: form.elements.paint.value, fix: form.elements.fix.value });

  function tab(t, keepScroll) {
    document.body.classList.toggle("tab-calc", t === "calc");
    tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === t)));
    if (!keepScroll) window.scrollTo({ top: 0 });
  }
  tabs.querySelectorAll("button").forEach((b) => (b.onclick = () => tab(b.dataset.tab)));

  // بيانات الحاسبة بتتنقل للفورم الحقيقي
  function toForm() {
    const c = read(), b = bikes.find((x) => squash(`${x.brand} ${x.model}`) === squash(c.model)) || bikes.find((x) => squash(`${x.brand} ${x.fam}`) === squash(c.model)) || bikes.find((x) => c.model && squash(x.model) === squash(c.model));
    const m = find(c.model) || c.model, known = DATA && DATA.models[m], brand = b ? b.brand : known || few().includes(m) ? brandOf(m) : "";
    const d = {};
    if (c.model) { if (brand) { const opts = [...document.getElementById("f-brand").options].map((o) => o.value); if (opts.includes(brand)) d.brand = brand; else { d.brand = "other"; d.brand_other = brand; } } d.model = brand && m.toLowerCase().startsWith(brand.toLowerCase() + " ") ? m.slice(brand.length + 1) : m; }
    if (b) { d.type = b.type; if (b.cc) d.cc = String(b.cc); } else if (known && known.cc) d.cc = String(known.cc);
    if (c.year) d.year = c.year; if (c.km) d.km = c.km;
    if (c.lic === "bad") d.license = "منتهية"; else if (c.lic === "rel") d.license = "إفراج";
    if (c.paint === "fab") d.painted = "none";
    d.needs = c.fix === "no" ? "no" : "yes";
    tab("post", true);
    if (window.YJSell) window.YJSell.open(c.model ? d : null);
  }
  document.querySelectorAll("[data-post]").forEach((b) => (b.onclick = () => (form.elements.model.value.trim() ? toForm() : tab("post"))));

  const when = () => { try { return new Date(DATA.updated).toLocaleDateString("ar-EG-u-nu-latn", { month: "long", year: "numeric" }); } catch (e) { return DATA.updated; } };
  const ask = (c) => waLink(`السلام عليكم، عايز أعرف سعر بايكي: ${c.model || ""} ${c.year || ""}`.trim(), SELL_WHATSAPP);
  const bdi = (v) => `<bdi>${esc(v)}</bdi>`;
  const yearsText = (r, y) => {
    const a = r.years, lo = a[0], hi = a[a.length - 1];
    if (a.length === 1) return `عندنا سعر ${bdi(r.model)} موديل ${lo} بس.`;
    if (y > lo && y < hi) return `أقرب سنين ليها سعر عندنا: ${Math.max(...a.filter((x) => x < y))} و${Math.min(...a.filter((x) => x > y))}.`;
    return `أسعار ${bdi(r.model)} عندنا من ${lo} لـ ${hi}.`;
  };
  // «منعرفش»: بنقولها بصراحة بدل ما نخمّن رقم
  const missHTML = (r, c) => `<div class="cm-top"><span class="cm-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 9a3 3 0 1 1 4.3 2.7c-.9.45-1.3 1-1.3 2.05"/><path d="M12 17.2h.01"/><circle cx="12" cy="12" r="9.5"/></svg></span>
      <div><b>${r.miss === "year" ? `بصراحة، منعرفش سعر موديل ${esc(c.year)}` : "بصراحة، منعرفش سعره لسه"}</b>
      <p>${r.miss === "year" ? `${yearsText(r, Number(c.year))} غير كده إعلاناته قليلة، ومش هنقولك رقم من دماغنا.` : `إعلانات ${bdi(c.model)} اللي شفناها مش كفاية، ومش هنقولك رقم من دماغنا.`}</p></div></div>
    <p class="cm-tip">إنت أدرى ببايكك: اعرضه بالسعر اللي يناسبك، أو ابعتلنا ونشوفه معاك.</p>
    <div class="cm-act"><button type="button" class="btn btn-primary" data-go>اعرضه بـ${AD_PRICE} جنيه</button><a class="btn btn-ghost" target="_blank" rel="noopener" href="${esc(ask(c))}">اسألني على واتساب</a></div>`;
  const wireGo = (el) => { const g = el.querySelector("[data-go]"); if (g) g.onclick = toForm; };

  function showMiss(r, c) { missBox.innerHTML = missHTML(r, c); missBox.hidden = false; wireGo(missBox); out.innerHTML = ""; }
  // أول ما يختار موديل مالوش سعر بنقوله على طول، قبل ما يملا الباقي
  const early = () => load().then((d) => { const c = read(); if (!d || !c.model || vague(c.model).length) { missBox.hidden = true; return; } if (!find(c.model)) showMiss({ miss: "model" }, c); else missBox.hidden = true; });

  function show(scroll) {
    const c = read(), v = vague(c.model);
    if (v.length === 1) { form.elements.model.value = c.model = v[0]; }
    else if (v.length) { missBox.hidden = true; out.innerHTML = ""; fieldError(form.elements.model, "اختار الموديل بالظبط من القايمة"); return; }
    const r = compute(c);
    if (r.miss) { showMiss(r, c); if (scroll) missBox.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    missBox.hidden = true;
    const why = [r.up.length ? `${r.up.join("، و")}: ده رفع السعر.` : "", r.dn.length ? `${r.dn.join("، و")}: ده نزّله.` : ""].filter(Boolean).join(" ");
    out.innerHTML = `<div class="cres">
      <p class="cr-name"><bdi dir="ltr">${esc(r.model)}</bdi> موديل ${r.year}</p>
      <p class="cr-big">من <b>${fmt(r.lo)}</b> لـ <b>${fmt(r.hi)}</b> ألف جنيه</p>
      <div class="cr-track" aria-hidden="true"><i style="inset-inline-start:${r.at.toFixed(1)}%;width:${r.w}%"></i></div>
      <div class="cr-ends"><span>المعتاد من ${fmt(r.min)}</span><span>لـ ${fmt(r.max)}</span></div>
      <p class="cr-why">${why}</p>
      ${r.d.n < 5 ? `<p class="cr-few">إعلانات السنة دي قليلة (${r.d.n} بس)، فخد الرقم ده على إنه تقريبي.</p>` : ""}
      <button type="button" class="btn btn-primary" data-go>اعرضه للبيع بـ${AD_PRICE} جنيه</button>
      <p class="cr-src">مبني على ${r.d.n} ${r.d.n > 10 ? "إعلان" : "إعلانات"} بيع في مصر لنفس الموديل وسنين قريبة (${when()}). دي أسعار معروضة، مش أسعار اتباع بيها، ومش عرض سعر من YJ.</p>
    </div>`;
    wireGo(out);
    if (scroll) out.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const c = read();
    if (!c.model) return fieldError(form.elements.model, "اكتب الموديل");
    if ((await load()) && !find(c.model) && !vague(c.model).length) return show(true); // منعرفش الموديل؟ مانطلبش منه السنة
    if (!/^(19|20)\d{2}$/.test(c.year)) return fieldError(form.elements.year, "اكتب السنة (4 أرقام)");
    if (document.activeElement) document.activeElement.blur();
    if (!(await load())) { out.innerHTML = `<div class="cres"><p class="cr-why">النت ضعيف والأسعار ما اتحمّلتش. جرّب تاني.</p></div>`; return; }
    show(true);
  });
  form.addEventListener("change", (e) => {
    if (e.target.name === "model") { out.innerHTML = ""; return void early(); }
    if (out.querySelector(".cres [data-go]")) show(false); // النتيجة بتتغير معاك
  });
  picker(form.elements.model, () => { if (!form.elements.year.value) form.elements.year.focus({ preventScroll: true }); });
  numeric(form);

  // جاي من الرئيسية ببيانات؟ نحسب على طول. جاي بـ ?mode=ad أو بدأ الإعلان قبل كده؟ يفتح الإعلان
  const p = new URLSearchParams(location.search);
  const draft = () => { try { const d = JSON.parse(localStorage.getItem("yj_sell_draft_v1") || "{}"); return !!(d.name || d.phone || d.price); } catch (e) { return false; } };
  const posting = !!p.get("mode") || location.hash === "#post" || (!p.get("model") && draft()); // بدأ يملا الإعلان قبل كده؟ نرجّعه له
  if (!posting) ["model", "year", "km"].forEach((k) => { const v = (p.get(k) || "").slice(0, 40); if (v) form.elements[k].value = k === "model" ? v : digits(v); });
  tab(posting ? "post" : "calc", true);
  if (!posting && form.elements.model.value) load().then((d) => { if (!d) return; const c = read(); if (!find(c.model) || c.year) show(true); });
})();
