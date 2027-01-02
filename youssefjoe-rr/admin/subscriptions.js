// /admin/subscriptions — مراجعة طلبات الاشتراك: فعّل (+30 يوم) أو ارفض.
// المفتاح بيتبعت في هيدر x-admin-key لـ /api/admin-subs ومش محفوظ في الكود.
(function () {
  const KEY_NAME = "yj_admin_key";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (iso) => { if (!iso) return "—"; try { return new Date(iso).toLocaleString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); } catch (e) { return iso; } };
  const fmtDay = (d) => { if (!d) return "—"; try { return new Date(d + "T12:00:00Z").toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return d; } };
  const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });

  let key = "";
  try { key = localStorage.getItem(KEY_NAME) || sessionStorage.getItem(KEY_NAME) || ""; } catch (e) { key = ""; }

  let msgT;
  function msg(t, bad) { const m = $("#msg"); m.textContent = t; m.className = "adm-msg" + (bad ? " err" : ""); m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => (m.hidden = true), 3500); }

  async function api(method, body) {
    const r = await fetch("/api/admin-subs", { method, cache: "no-store", headers: { "x-admin-key": key, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    let d = null; try { d = await r.json(); } catch (e) { d = null; }
    return { status: r.status, d: d || { ok: false, error: "حصلت مشكلة — جرّب تاني." } };
  }

  function showLogin(err) {
    $("#dash").hidden = true; $("#login").hidden = false;
    const e = $("#loginErr"); if (err) { e.textContent = err; e.hidden = false; } else e.hidden = true;
  }
  function saveKey(k, remember) {
    key = k;
    try { localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME); (remember ? localStorage : sessionStorage).setItem(KEY_NAME, k); } catch (e) { /* ignore */ }
  }
  function forget() { key = ""; try { localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME); } catch (e) { /* ignore */ } }

  function proof(r, cls) {
    if (!r.proof_url) return `<span class="${cls || ""}">—</span>`;
    return r.proof_kind === "pdf"
      ? `<a class="${cls || ""}" href="${esc(r.proof_url)}" target="_blank" rel="noopener">PDF</a>`
      : `<a class="${cls || ""}" href="${esc(r.proof_url)}" target="_blank" rel="noopener">${cls ? `<img src="${esc(r.proof_url)}" alt="صورة التحويل #${esc(r.id)}" loading="lazy" />` : "افتح"}</a>`;
  }
  function accountTag(r) {
    if (!r.has_account) return `<span class="tag bad">مالوش حساب</span>`;
    if (r.active_until && r.active_until >= today()) return `<span class="tag ok">مفعّل لحد ${esc(fmtDay(r.active_until))}</span>`;
    return `<span class="tag warn">مش مفعّل</span>`;
  }
  const STATUS = { approved: `<span class="tag ok">اتفعّل</span>`, rejected: `<span class="tag bad">اترفض</span>`, pending: `<span class="tag warn">مستني</span>` };

  function render(data) {
    $("#login").hidden = true; $("#dash").hidden = false;
    $("#lastSync").textContent = "آخر تحديث: " + fmt(new Date().toISOString());
    const P = data.pending || [], H = data.history || [];
    $("#pendN").textContent = P.length;
    $("#pending").innerHTML = P.length ? P.map((r) => `
      <article class="req" data-id="${esc(r.id)}">
        ${proof(r, "req-proof")}
        <div class="req-main">
          <small style="color:var(--muted)">طلب #${esc(r.id)} · ${esc(fmt(r.created_at))}</small>
          <b>${esc(r.email)}</b>
          <div class="req-meta"><span>رقم العملية: <b class="ltr" style="font-size:.95rem">${esc(r.txn_ref)}</b></span>${r.txn_seen ? `<span class="tag warn">الرقم ده اتكرر في ${esc(r.txn_seen)} طلب تاني</span>` : ""}</div>
          <div class="req-meta">${accountTag(r)}</div>
        </div>
        <div class="req-actions">
          <button class="btn btn-ok" type="button" data-act="approve"${r.has_account ? "" : " disabled"}>فعّل 30 يوم</button>
          <button class="btn btn-no" type="button" data-act="reject">ارفض</button>
          ${r.proof_url ? `<a class="btn btn-ghost" href="${esc(r.proof_url)}" target="_blank" rel="noopener">التحويل</a>` : ""}
        </div>
      </article>`).join("") : `<div class="empty">مفيش طلبات مستنية ✓</div>`;
    $("#history").innerHTML = H.length ? H.map((r) => `<tr>
        <td>${esc(r.id)}</td><td class="e">${esc(r.email)}</td><td class="e">${esc(r.txn_ref)}</td><td>${STATUS[r.status] || esc(r.status)}</td>
        <td class="opt">${esc(fmt(r.created_at))}</td><td class="opt">${esc(fmt(r.reviewed_at))}</td><td>${esc(r.note || "—")}</td><td>${proof(r)}</td></tr>`).join("")
      : `<tr><td colspan="8" style="text-align:center;color:var(--muted)">مفيش طلبات قديمة لسه</td></tr>`;
    document.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => act(b));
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

  async function act(b) {
    const card = b.closest(".req"), id = Number(card.dataset.id);
    const email = card.querySelector(".req-main b").textContent;
    let note = null;
    if (b.dataset.act === "approve") {
      if (!confirm(`تفعّل اشتراك ${email} لمدة 30 يوم؟`)) return;
    } else {
      note = prompt(`سبب الرفض لطلب #${id} (اختياري):`, "");
      if (note === null) return;
    }
    card.querySelectorAll("button").forEach((x) => (x.disabled = true));
    const { status, d } = await api("POST", { action: b.dataset.act, id, note });
    if (status === 401) { forget(); return showLogin("المفتاح غلط."); }
    if (!d.ok) { msg(d.error, true); return load(); }
    msg(b.dataset.act === "approve" ? `اتفعّل ✓ لحد ${fmtDay(d.active_until)}` : "اترفض ✓");
    load();
  }

  $("#loginForm").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    saveKey(f.key.value.trim(), f.remember.checked);
    f.key.value = "";
    load();
  };
  $("#reload").onclick = load;
  $("#logout").onclick = () => { forget(); showLogin(); };
  load();
})();
