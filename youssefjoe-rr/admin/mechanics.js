// /admin/mechanics — طلبات «ضيف ورشتك» + الميكانيكية + التقييمات. نفس مفتاح الأدمن بتاع طلبات الاشتراك.
(function () {
  const KEY_NAME = "yj_admin_key";
  const SPECS = { japanese: "ياباني", chinese: "صيني", racing: "ريس", scooter: "سكوتر", general: "عام" };
  const TYPES = { shop: "ورشة", mobile: "بيجي للبيت" };
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (iso) => { if (!iso) return "—"; try { return new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); } catch (e) { return iso; } };
  const fmtDay = (d) => { if (!d) return "—"; try { return new Date(d + "T12:00:00Z").toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return d; } };
  const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
  const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);

  let key = "";
  try { key = localStorage.getItem(KEY_NAME) || sessionStorage.getItem(KEY_NAME) || ""; } catch (e) { key = ""; }
  let msgT, MECHS = [];
  function msg(t, bad) { const m = $("#msg"); m.textContent = t; m.className = "adm-msg" + (bad ? " err" : ""); m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => (m.hidden = true), 3500); }
  async function api(method, body) {
    const r = await fetch("/api/admin-mech", { method, cache: "no-store", headers: { "x-admin-key": key, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    let d = null; try { d = await r.json(); } catch (e) { d = null; }
    return { status: r.status, d: d || { ok: false, error: "حصلت مشكلة — جرّب تاني." } };
  }
  function showLogin(err) { $("#dash").hidden = true; $("#login").hidden = false; const e = $("#loginErr"); if (err) { e.textContent = err; e.hidden = false; } else e.hidden = true; }
  function saveKey(k, remember) { key = k; try { localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME); (remember ? localStorage : sessionStorage).setItem(KEY_NAME, k); } catch (e) { /* ignore */ } }
  function forget() { key = ""; try { localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME); } catch (e) { /* ignore */ } }
  const active = (m) => m.subscription_until && m.subscription_until >= today();
  const specTxt = (a) => (a || []).map((s) => SPECS[s] || s).join("، ");

  function render(d) {
    $("#login").hidden = true; $("#dash").hidden = false;
    $("#lastSync").textContent = "آخر تحديث: " + fmt(new Date().toISOString());
    const P = d.pending || [], H = d.history || [], MS = d.mechanics || [], RV = d.reviews || [];
    MECHS = MS;
    $("#pendN").textContent = P.length;
    $("#pending").innerHTML = P.length ? P.map((r) => `
      <article class="req" data-id="${r.id}">
        ${r.proof_url ? `<a class="req-proof" href="${esc(r.proof_url)}" target="_blank" rel="noopener">${r.proof_kind === "pdf" ? "PDF" : `<img src="${esc(r.proof_url)}" alt="صورة التحويل #${r.id}" loading="lazy" />`}</a>` : `<span class="req-proof">${r.is_free ? "🎁" : "—"}</span>`}
        <div class="req-main">
          <small style="color:var(--muted)">طلب #${r.id} · ${esc(fmt(r.created_at))}</small>
          <b style="direction:rtl;text-align:start">${esc(r.name)}</b>
          <div class="req-data">
            <span>📞 <a class="ltr" href="tel:${esc(r.phone)}">${esc(r.phone)}</a></span>
            <span>📍 ${esc(r.district)}، ${esc(r.governorate)}${r.area ? ` — ${esc(r.area)}` : ""}</span>
            <span>🔧 ${esc(TYPES[r.type] || "")} · ${esc(specTxt(r.specialty))}</span>
            ${r.maps_url ? `<span><a href="${esc(r.maps_url)}" target="_blank" rel="noopener">افتح اللوكيشن</a></span>` : ""}
            ${r.photo_url ? `<span><a href="${esc(r.photo_url)}" target="_blank" rel="noopener">صورة الورشة</a></span>` : `<span style="color:var(--muted)">من غير صورة</span>`}
          </div>
          <div class="req-meta">${r.is_free ? `<span class="tag ok tag-free">🎁 أول شهر مجاني — مفيش تحويل</span>` : `<span>رقم العملية: <b class="ltr" style="font-size:.95rem">${esc(r.txn_ref)}</b></span>`}${r.txn_seen ? `<span class="tag warn">الرقم ده اتكرر في ${r.txn_seen} طلب تاني</span>` : ""}</div>
          <div class="req-meta">${r.existing ? `<span class="tag warn">تجديد: الرقم ده ليه بروفايل ${active(r.existing) ? `شغال لحد ${esc(fmtDay(r.existing.subscription_until))}` : "منتهي"}</span>` : `<span class="tag ok">ورشة جديدة</span>`}</div>
        </div>
        <label class="req-ver"><input type="checkbox" data-ver /> موثّق (اتأكدت من الورشة بنفسك)</label>
        <div class="req-actions">
          <button class="btn btn-ok" type="button" data-act="approve">${r.existing ? "جدّد 30 يوم" : "وافق 30 يوم"}</button>
          <button class="btn btn-no" type="button" data-act="reject">ارفض</button>
          ${r.proof_url ? `<a class="btn btn-ghost" href="${esc(r.proof_url)}" target="_blank" rel="noopener">التحويل</a>` : ""}
        </div>
      </article>`).join("") : `<div class="empty">مفيش طلبات مستنية ✓</div>`;

    $("#mechN").textContent = MS.filter(active).length + " نشط من " + MS.length;
    $("#mechs").innerHTML = MS.length ? MS.map((m) => `
      <div class="mk${active(m) ? "" : " off"}" data-mid="${m.id}">
        <span class="mk-ph">${m.photo_url ? `<img src="${esc(m.photo_url)}" alt="" loading="lazy" />` : "🔧"}</span>
        <div><b>${esc(m.name)}</b>${m.is_verified ? ` <span class="tag ok">موثّق</span>` : ""}<br><small>${esc(m.district)}، ${esc(m.governorate)} · <span class="ltr">${esc(m.phone)}</span>${m.rating != null ? ` · ★ ${esc(m.rating)}` : ""}</small><br>
          ${active(m) ? `<span class="tag ok">شغال لحد ${esc(fmtDay(m.subscription_until))}</span>` : `<span class="tag bad">منتهي${m.subscription_until ? ` من ${esc(fmtDay(m.subscription_until))}` : ""}</span>`}${m.notes ? `<p class="mk-note">📝 ${esc(m.notes)}</p>` : ""}</div>
        <div class="mk-acts">
          <button class="btn btn-ok" type="button" data-m="renew">+30 يوم</button>
          <button class="btn btn-ghost" type="button" data-m="verify" data-v="${m.is_verified ? "0" : "1"}">${m.is_verified ? "شيل «موثّق»" : "خليه موثّق"}</button>
          <button class="btn btn-ghost" type="button" data-m="note">${m.notes ? "عدّل الملاحظة" : "ملاحظة"}</button>
          ${active(m) ? `<button class="btn btn-no" type="button" data-m="stop">إيقاف</button><a class="btn btn-ghost" href="/m/${m.id}" target="_blank" rel="noopener">البروفايل</a>` : ""}
        </div>
      </div>`).join("") : `<div class="empty">لسه مفيش ميكانيكية</div>`;

    $("#reviews").innerHTML = RV.length ? RV.map((r) => `
      <div class="rvw" data-rid="${r.id}"><div class="rvw-top"><span><b>${esc(r.reviewer_name)}</b> ← ${esc(r.mechanic)} · <span class="stars">${stars(r.stars)}</span></span><button class="btn btn-no" type="button" data-r="del">امسح</button></div>
        ${r.comment ? `<p>${esc(r.comment)}</p>` : ""}<small style="color:var(--muted)">${esc(fmt(r.created_at))}</small></div>`).join("") : `<div class="empty">لسه مفيش تقييمات</div>`;

    const ST = { approved: `<span class="tag ok">اتوافق</span>`, rejected: `<span class="tag bad">اترفض</span>` };
    $("#history").innerHTML = H.length ? H.map((r) => `<tr><td>${r.id}</td><td>${esc(r.name)}</td><td class="e">${esc(r.phone)}</td><td class="e">${r.is_free ? "🎁 مجاني" : esc(r.txn_ref)}</td><td>${ST[r.status] || esc(r.status)}</td><td class="opt">${esc(fmt(r.created_at))}</td><td>${esc(r.note || "—")}</td><td>${r.proof_url ? `<a href="${esc(r.proof_url)}" target="_blank" rel="noopener">${r.proof_kind === "pdf" ? "PDF" : "افتح"}</a>` : "—"}</td></tr>`).join("")
      : `<tr><td colspan="8" style="text-align:center;color:var(--muted)">مفيش طلبات قديمة لسه</td></tr>`;

    document.querySelectorAll("[data-act]").forEach((b) => (b.onclick = () => actReq(b)));
    document.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => actMech(b)));
    document.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => actReview(b)));
  }

  async function load() {
    if (!key) return showLogin();
    $("#reload").disabled = true;
    const { status, d } = await api("GET");
    $("#reload").disabled = false;
    if (status === 401) { forget(); return showLogin("المفتاح غلط."); }
    if (!d.ok) { if ($("#dash").hidden) return showLogin(d.error); return msg(d.error, true); }
    render(d);
  }
  async function run(body, ok) {
    const { status, d } = await api("POST", body);
    if (status === 401) { forget(); return showLogin("المفتاح غلط."); }
    if (!d.ok) { msg(d.error, true); return load(); }
    msg(ok(d)); load();
  }
  function actReq(b) {
    const card = b.closest(".req"), id = Number(card.dataset.id), name = card.querySelector(".req-main b").textContent;
    if (b.dataset.act === "approve") {
      const free = !!card.querySelector(".tag-free");
      if (!confirm(free ? `توافق على «${name}» وتنزّل البروفايل 30 يوم مجانًا (أول شهر)؟` : `توافق على «${name}» وتنزّل البروفايل 30 يوم؟ اتأكد إن الـ100 جنيه وصلوا.`)) return;
      card.querySelectorAll("button").forEach((x) => (x.disabled = true));
      return run({ action: "approve", id, verified: card.querySelector("[data-ver]").checked || undefined }, (d) => `${d.renewed ? "اتجدد" : "اتنشر"} ✓ لحد ${fmtDay(d.subscription_until)}`);
    }
    const note = prompt(`سبب رفض طلب #${id} (اختياري):`, "");
    if (note === null) return;
    card.querySelectorAll("button").forEach((x) => (x.disabled = true));
    run({ action: "reject", id, note }, () => "اترفض ✓");
  }
  function actMech(b) {
    const row = b.closest(".mk"), mid = Number(row.dataset.mid), name = row.querySelector("b").textContent, a = b.dataset.m;
    if (a === "renew" && !confirm(`تزوّد «${name}» 30 يوم؟ اتأكد إن التحويل وصل.`)) return;
    if (a === "stop" && !confirm(`توقف بروفايل «${name}»؟ هيختفي من الموقع ومش هيتمسح.`)) return;
    if (a === "note") {
      const cur = (MECHS.find((m) => m.id === mid) || {}).notes || "";
      const v = prompt(`ملاحظة على «${name}» (ليك إنت بس، مش بتظهر للناس — سيبها فاضية تتمسح):`, cur);
      if (v === null || v.trim() === cur.trim()) return;
      b.disabled = true;
      return run({ action: "note", mechanic_id: mid, notes: v }, () => "الملاحظة اتحفظت ✓");
    }
    b.disabled = true;
    if (a === "renew") return run({ action: "renew", mechanic_id: mid }, (d) => `اتجدد ✓ لحد ${fmtDay(d.subscription_until)}`);
    if (a === "stop") return run({ action: "stop", mechanic_id: mid }, () => "اتوقف ✓");
    if (a === "verify") return run({ action: "verify", mechanic_id: mid, value: b.dataset.v === "1" }, () => "اتحفظ ✓");
  }
  function actReview(b) {
    const id = Number(b.closest(".rvw").dataset.rid);
    if (!confirm("تمسح التقييم ده؟")) return;
    b.disabled = true;
    run({ action: "delete_review", id }, () => "اتمسح ✓");
  }

  $("#loginForm").onsubmit = (e) => { e.preventDefault(); const f = e.target; saveKey(f.key.value.trim(), f.remember.checked); f.key.value = ""; load(); };
  $("#reload").onclick = load;
  $("#logout").onclick = () => { forget(); showLogin(); };
  load();
})();
