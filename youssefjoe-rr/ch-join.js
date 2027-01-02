// ====== «سجّل بايكك في تحدي YJ» ======
// challenge.js بيحمّل الملف ده بس لما التسجيل يبقى مفتوح (JOIN_UNTIL في api/_lib/challenge.js). مقفول = «تسجيل البايكات مقفول دلوقتي» اللي في challenge.html.
window.YJJoin = function (sec, loadPic) {
  const shut = sec.innerHTML;
  sec.innerHTML = `<div class="sec-h"><h2>سجّل بايكك في التحدي</h2></div>
    <p class="ch-lead" id="chJoinLead"></p>
    <form class="form ch-form" id="chForm" novalidate>
      <div class="cw-top"><span id="cwN">خطوة 1 من 5</span><div class="cw-bar" aria-hidden="true"><i id="cwBar"></i></div></div>

      <section class="cw-step" data-step="photo">
        <h3 tabindex="-1">صورة بايكك</h3>
        <p class="cw-sub">صورة واحدة بالنهار، والبايك كله باين من الجنب.</p>
        <label class="ph-add" id="chPhotoAdd"><input type="file" accept="image/*" class="vh" aria-describedby="chErr" /><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><b>اختار صورة</b><small>من غير ناس أو وشوش في الصورة</small></label>
        <div class="ch-prev" id="chPrev" hidden><img alt="صورة بايكك" /><label class="btn btn-ghost">غيّر الصورة<input type="file" accept="image/*" class="vh" /></label></div>
      </section>

      <section class="cw-step" data-step="plate" hidden>
        <h3 tabindex="-1">النمرة باينة في الصورة؟</h3>
        <p class="cw-sub">اسحب بصباعك على مكانها وهتتطمس قبل ما الصورة تترفع.</p>
        <div class="cw-canvas"><canvas id="cwCanvas" aria-label="الصورة. اسحب على مكان النمرة"></canvas></div>
        <button type="button" class="ch-link" id="cwUndo" hidden>رجّع آخر مربع</button>
      </section>

      <section class="cw-step" data-step="bike" hidden>
        <h3 tabindex="-1">بايكك إيه؟</h3>
        <label>الموديل<input name="model" maxlength="60" autocomplete="off" placeholder="CBR 600RR" /></label>
        <label>السنة <small>(اختياري)</small><input name="year" inputmode="numeric" maxlength="4" dir="ltr" placeholder="2006" /></label>
        <label>كلمة عن بايكك <small>(اختياري)</small><input name="about" maxlength="120" autocomplete="off" placeholder="مثال: معايا من 5 سنين" /></label>
      </section>

      <section class="cw-step" data-step="sell" hidden>
        <h3 tabindex="-1">لو جالك عرض كويس، تبيعه؟</h3>
        <p class="cw-sub">إجابتك لينا بس، مش هتظهر في الصفحة.</p>
        <div class="cw-opts">
          <label><input type="radio" name="may_sell" value="yes" /><span><b>أيوه، كلموني</b><small>لو جه مشتري بسعر كويس</small></span></label>
          <label><input type="radio" name="may_sell" value="no" /><span><b>لأ</b><small>مشترك للتحدي بس</small></span></label>
        </div>
      </section>

      <section class="cw-step" data-step="you" hidden>
        <h3 tabindex="-1">نكلمك إزاي؟</h3>
        <label>اسمك <small>(لينا إحنا بس، مش هيظهر)</small><input name="name" maxlength="40" autocomplete="name" /></label>
        <label>رقم الموبايل <small>(مش هيظهر لحد)</small><input name="phone" type="tel" inputmode="tel" maxlength="20" dir="ltr" autocomplete="tel" placeholder="01012345678" /></label>
        <label class="ch-check"><input type="checkbox" name="consent" /><span>البايك بتاعي، وموافق إن صورته تظهر في التحدي وعلى صفحات YJ. اسمي ورقمي مش هيظهروا. <a href="/privacy" target="_blank" rel="noopener">الخصوصية</a></span></label>
      </section>

      <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp" />
      <p class="form-err" id="chErr" role="alert" hidden></p>
      <div class="cw-nav"><button class="btn btn-ghost" type="button" id="cwBack" hidden>رجوع</button><button class="btn btn-primary sp-send" type="submit" id="cwNext">التالي</button></div>
    </form>
    <div class="ch-done" id="chDone" tabindex="-1" hidden></div>`;
  const lead = $("#chJoinLead");
  const form = $("#chForm"), err = $("#chErr"), next = $("#cwNext"), prevB = $("#cwBack"), cv = $("#cwCanvas"), cx = cv.getContext("2d");
  const steps = [...form.querySelectorAll(".cw-step")], F = form.elements, IDX = (n) => steps.findIndex((x) => x.dataset.step === n);
  let at = 0, busy = false, sent = false, pic0 = null, boxes = [], drag = null, shotUrl = "", up = null; // pic0: الصورة على canvas. up: { p: وعد الرفع, at }
  const showErr = (t, el) => { err.textContent = t; err.hidden = false; if (el && el.focus) el.focus(); err.scrollIntoView({ block: "nearest" }); };
  function go(i, focus = true) {
    at = i; err.hidden = true; steps.forEach((x, k) => { x.hidden = k !== i; });
    $("#cwN").textContent = `خطوة ${i + 1} من ${steps.length}`; $("#cwBar").style.width = `${((i + 1) / steps.length) * 100}%`;
    prevB.hidden = !i; label();
    if (steps[i].dataset.step === "plate") paint();
    if (!focus) return;
    steps[i].querySelector("h3").focus({ preventScroll: true });
    const r = form.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 70) scrollTo({ top: r.top + scrollY - 78, behavior: "smooth" });
  }
  const label = () => { const n = steps[at].dataset.step; next.textContent = n === "you" ? "ابعت بايكي" : n === "plate" ? (boxes.length ? "تمام، كمّل" : "النمرة مش باينة") : "التالي"; };

  // الصورة: بتتصغّر على الموبايل، ومن غير بيانات المكان
  async function choose(input) {
    const f = input.files && input.files[0]; input.value = ""; if (!f) return; err.hidden = true;
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) return showErr("اختار صورة، مش ملف تاني.");
    let src; try { src = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch (e) { const u = URL.createObjectURL(f); src = await loadPic(u).catch(() => null); URL.revokeObjectURL(u); }
    if (!src) return showErr("مقدرناش نقرا الصورة. جرّب صورة تانية.");
    const w = src.width, h = src.height, k = Math.min(1, 1600 / Math.max(w, h));
    if (Math.min(w, h) < 500) return showErr("الصورة صغيرة ومش هتبان حلو. ارفع الصورة الأصلية.");
    pic0 = document.createElement("canvas"); pic0.width = Math.round(w * k); pic0.height = Math.round(h * k);
    const g = pic0.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, pic0.width, pic0.height); g.drawImage(src, 0, 0, pic0.width, pic0.height); if (src.close) src.close();
    boxes = []; up = null; await preview(); go(IDX("plate"));
  }
  const jpg = (c, q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", q));
  async function preview() {
    if (shotUrl) URL.revokeObjectURL(shotUrl);
    const b = await jpg(covered(), .86); shotUrl = URL.createObjectURL(b);
    $("#chPrev img").src = shotUrl; $("#chPrev").hidden = false; $("#chPhotoAdd").hidden = true; return b;
  }
  form.querySelectorAll('[type="file"]').forEach((x) => { x.onchange = () => choose(x); });

  // طمس النمرة: تصغير جامد وتكبير تاني، فمش بتتقري
  function smudge(g, b) {
    const W = g.canvas.width, H = g.canvas.height, pad = Math.min(b.w * W, b.h * H) * .12, x = Math.max(0, b.x * W - pad), y = Math.max(0, b.y * H - pad), w = Math.min(W - x, b.w * W + 2 * pad), h = Math.min(H - y, b.h * H + 2 * pad);
    const t = document.createElement("canvas"); t.width = Math.max(2, Math.round(w / 22)); t.height = Math.max(2, Math.round(h / 22));
    t.getContext("2d").drawImage(g.canvas, x, y, w, h, 0, 0, t.width, t.height); g.drawImage(t, 0, 0, t.width, t.height, x, y, w, h);
  }
  function covered() { if (!boxes.length) return pic0; const c = document.createElement("canvas"); c.width = pic0.width; c.height = pic0.height; const g = c.getContext("2d"); g.drawImage(pic0, 0, 0); boxes.forEach((b) => smudge(g, b)); return c; }
  function paint() {
    if (!pic0) return;
    const k = Math.min(cv.parentElement.clientWidth / pic0.width, Math.max(190, innerHeight - 470) / pic0.height), r = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(pic0.width * k * r); cv.height = Math.round(pic0.height * k * r); cv.style.width = cv.width / r + "px";
    cx.drawImage(pic0, 0, 0, cv.width, cv.height); boxes.forEach((b) => smudge(cx, b));
    cx.strokeStyle = "#fff"; cx.lineWidth = 2 * r;
    [...boxes, ...(drag && drag.b ? [drag.b] : [])].forEach((b, i) => { cx.setLineDash(i < boxes.length ? [] : [6 * r, 4 * r]); cx.strokeRect(b.x * cv.width, b.y * cv.height, b.w * cv.width, b.h * cv.height); });
    $("#cwUndo").hidden = !boxes.length; label();
  }
  const spot = (e) => { const r = cv.getBoundingClientRect(), z = (v) => Math.min(1, Math.max(0, v)); return { x: z((e.clientX - r.left) / r.width), y: z((e.clientY - r.top) / r.height) }; };
  cv.onpointerdown = (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); drag = { a: spot(e) }; };
  cv.onpointermove = (e) => { if (!drag) return; const a = drag.a, b = spot(e); drag.b = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }; paint(); };
  cv.onpointerup = cv.onpointercancel = () => { if (!drag) return; const b = drag.b; drag = null; if (b && b.w * cv.clientWidth > 10 && b.h * cv.clientHeight > 6) { boxes.push(b); up = null; } paint(); };
  $("#cwUndo").onclick = () => { boxes.pop(); up = null; paint(); };
  addEventListener("resize", () => { if (steps[at].dataset.step === "plate") paint(); });

  // الرفع بيبدأ في الخلفية وهو بيكمّل باقي الخطوات. رفع نوشن بينتهي بعد ساعة
  const post = async (url, body) => { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); try { return await r.json(); } catch (e) { return { ok: false, error: "حصلت مشكلة عندنا. جرّب تاني بعد دقيقة." }; } };
  function upload() {
    if (up && Date.now() - up.at < 45 * 60e3) return up.p;
    const job = { at: Date.now() };
    job.p = (async () => {
      let b = await preview(); if (b.size > 2.4 * 1024 * 1024) b = await jpg(covered(), .7);
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(b); });
      const j = await post("/api/sell?step=photo", { data }); if (!j.ok) throw new Error(j.error || "upload"); return j.id;
    })();
    job.p.catch(() => { if (up === job) up = null; }); // فشل؟ بيتجرّب تاني عند الإرسال
    up = job; return job.p;
  }

  const CHECK = {
    photo: () => (pic0 ? "" : ["اختار صورة بايكك الأول."]),
    bike: () => (F.model.value.trim().length < 2 ? ["اكتب موديل البايك.", F.model] : ""),
    sell: () => (F.may_sell.value ? "" : ["اختار إجابة."]),
    you: () => (F.name.value.trim().length < 2 ? ["اكتب اسمك.", F.name] : !F.phone.value.trim() ? ["اكتب رقم موبايلك.", F.phone] : !F.consent.checked ? ["علّم على الموافقة الأول.", F.consent] : ""),
  };
  prevB.onclick = () => { if (!busy) go(at - 1); };
  form.addEventListener("input", () => { err.hidden = true; });
  form.addEventListener("change", (e) => { if (e.target.name === "may_sell") setTimeout(() => { if (steps[at].dataset.step === "sell") go(at + 1); }, 220); });
  form.onsubmit = async (e) => {
    e.preventDefault(); if (busy) return; err.hidden = true;
    const n = steps[at].dataset.step, bad = CHECK[n] && CHECK[n](); if (bad) return showErr(...bad);
    if (n === "plate") upload().catch(() => {});
    if (n !== "you") return go(at + 1);
    busy = true; next.disabled = true;
    const v = (k) => F[k].value.trim(), body = { model: v("model"), year: v("year").replace(/[٠-٩۰-۹]/g, (c) => c.charCodeAt(0) & 15), about: v("about"), name: v("name"), phone: v("phone"), may_sell: F.may_sell.value === "yes", consent: true, website: F.website.value };
    try {
      let j;
      for (let i = 0; i < 2; i++) {
        next.textContent = "بنرفع الصورة…";
        try { body.photo = await upload(); } catch (x) { if (i) return showErr("الصورة ما اترفعتش. اتأكد من النت وجرّب تاني."); continue; }
        next.textContent = "بنبعت بايكك…"; j = await post("/api/mech?op=ch-join", body);
        if (j.code !== "photo") break; up = null; // الصورة محتاجة تترفع تاني
      }
      if (!j || !j.ok) return showErr((j && j.error) || "حصلت مشكلة. جرّب تاني.");
      sent = true; form.hidden = true; lead.hidden = true;
      const done = $("#chDone"), what = `${body.model}${body.year && !body.model.includes(body.year) ? " " + body.year : ""}`;
      done.innerHTML = `<img src="${shotUrl}" alt="صورة بايكك" /><div><h3>بايكك وصل يا ${esc(j.name || body.name.split(" ")[0])}</h3><p><bdi dir="ltr">${esc(what)}</bdi>${j.ref ? ` · كود <b dir="ltr">#${Number(j.ref)}</b>` : ""}</p></div>
        <ol><li>هنراجع الصورة ونوافق على البايك.</li><li>هنحدد يوم جولته، وهيبان في الصفحة دي قبلها.</li><li>أول ما يبان دوس عليه، ونزّل الكارت بتاعه استوري علشان صحابك يصوّتوا.</li></ol>`;
      done.hidden = false; scrollTo({ top: $("#join").getBoundingClientRect().top + scrollY - 84, behavior: "smooth" }); done.focus({ preventScroll: true });
    } catch (x) { console.warn("[challenge] join", x); showErr("حصلت مشكلة. اتأكد من النت وجرّب تاني."); }
    finally { busy = false; next.disabled = false; label(); }
  };
  go(0, false);

  // بيتنادى مع كل تحديث: فاضل كام مكان. اتملت وهو بيكتب؟ الفورم مابيختفيش من قدامه، والسيرفر بيقوله
  return (room) => { // false = قفل ورجعت «التسجيل مقفول»
    if (sent) return true;
    if (room > 0) lead.textContent = `التسجيل مجاني، ومش لازم بايكك يكون للبيع. ${room === 1 ? "فاضل مكان واحد." : room === 2 ? "فاضل مكانين." : room <= 10 ? `فاضل ${room} أماكن.` : `فاضل ${room} مكان.`}`;
    if (room > 0 || pic0) return true;
    sec.innerHTML = shut; return false;
  };
};
