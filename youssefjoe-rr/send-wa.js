// فتح واتساب برسالة جاهزة — شغال جوه متصفحات فيسبوك/إنستجرام/تيك توك
// (window.open بيتمنع جوه التطبيقات دي، فبنفتح في نفس الصفحة + نظهر بديل لو ما فتحش)
// تيك توك على الأيفون بيمنع فتح أي تطبيق، وواتساب بيقف على صفحة «Action can’t be completed» بره الموقع.
// فهناك مش بننقل الزبون: بنسيبه مكانه ومعاه الرقم والرسالة وطريقة الفتح في المتصفح.
const WA_BLOCKED = /iPhone|iPad|iPod/.test(navigator.userAgent) && /musical_ly|trill_|BytedanceWebview|TikTok/i.test(navigator.userAgent);

// opts.show: نعرض الرسالة نفسها على الشاشة (الكويز)، علشان لو واتساب ما فتحش التفاصيل قدام العميل وينسخها
window.sendWA = function (phone, text, opts) {
  const clean = String(text).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/[ \t]+\n/g, "\n").trim();
  const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(clean)}`;
  let box = document.getElementById("waFallback");
  if (!box) {
    box = document.createElement("div");
    box.id = "waFallback"; box.className = "wa-fallback";
    document.body.appendChild(box);
  }
  const local = "0" + String(phone).replace(/^20/, "");
  const num = `<button class="wf-num" type="button" aria-label="انسخ الرقم ${local}"><small>${WA_BLOCKED ? "انسخ الرقم وابعت الرسالة على واتساب" : "أو ابعتها على الرقم"}</small><b dir="ltr">${local.replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3")}</b><span>نسخ الرقم</span></button>`;
  const copy = `<button class="btn btn-ghost wf-copy" type="button">انسخ الرسالة</button>`;
  box.innerHTML = `<div class="wf-card"><button class="wf-x" aria-label="قفل">×</button>` + (WA_BLOCKED
    ? `<b>تيك توك مش بيفتح واتساب من هنا</b>${num}${copy}
      <small class="wf-how">أو دوس <strong>•••</strong> فوق واختار <strong dir="ltr">Open in browser</strong>، وبعدها دوس زرار الواتساب تاني.</small></div>`
    : `<b>لو واتساب ما فتحش لوحده</b>
      <a class="btn btn-wa" href="${url}" target="_top" rel="noopener">افتح واتساب وابعت الرسالة</a>
      ${copy}${num}</div>`);
  if (opts && opts.show) {
    const pre = document.createElement("pre");
    pre.className = "wf-msg"; pre.tabIndex = 0; pre.setAttribute("aria-label", "نص الرسالة"); pre.textContent = clean;
    box.querySelector(".wf-copy").before(pre);
  }
  box.querySelector(".wf-x").onclick = () => box.classList.remove("show");
  box.querySelector(".wf-copy").onclick = async () => {
    try { await navigator.clipboard.writeText(clean); box.querySelector(".wf-copy").textContent = "اتنسخت ✓"; }
    catch (e) { prompt("انسخ الرسالة:", clean); }
  };
  box.querySelector(".wf-num").onclick = async () => {
    try { await navigator.clipboard.writeText(local); box.querySelector(".wf-num span").textContent = "اتنسخ ✓"; }
    catch (e) { prompt("انسخ الرقم:", local); }
  };
  box.classList.add("show");
  if (!WA_BLOCKED) location.href = url;
};

// أي لينك wa.me في أي صفحة بيعدّي على sendWA (بدل ما يفتح تاب جديد). لو الملف ده ما اتحملش، اللينك العادي بيشتغل.
document.addEventListener("click", function (e) {
  if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
  if (!a) return;
  const u = new URL(a.href), phone = u.pathname.slice(1);
  if (!/^\d{8,15}$/.test(phone)) return;
  e.preventDefault();
  window.sendWA(phone, u.searchParams.get("text") || "السلام عليكم");
}, true);
