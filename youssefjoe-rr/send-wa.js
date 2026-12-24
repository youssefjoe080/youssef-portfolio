// فتح واتساب برسالة جاهزة — شغال جوه متصفحات فيسبوك/إنستجرام/تيك توك
// (window.open بيتمنع جوه التطبيقات دي، فبنفتح في نفس الصفحة + نظهر بديل لو ما فتحش)
window.sendWA = function (phone, text) {
  const clean = String(text).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/[ \t]+\n/g, "\n").trim();
  const url = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(clean)}`;
  let box = document.getElementById("waFallback");
  if (!box) {
    box = document.createElement("div");
    box.id = "waFallback"; box.className = "wa-fallback";
    document.body.appendChild(box);
  }
  const local = "0" + String(phone).replace(/^20/, "");
  box.innerHTML = `<div class="wf-card"><button class="wf-x" aria-label="قفل">×</button>
    <b>لو واتساب ما فتحش لوحده</b>
    <a class="btn btn-wa" href="${url}" target="_top" rel="noopener">افتح واتساب وابعت الرسالة</a>
    <button class="btn btn-ghost wf-copy" type="button">انسخ الرسالة</button>
    <small>أو ابعتها على الرقم <span dir="ltr">${local.replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3")}</span></small></div>`;
  box.querySelector(".wf-x").onclick = () => box.classList.remove("show");
  box.querySelector(".wf-copy").onclick = async () => {
    try { await navigator.clipboard.writeText(clean); box.querySelector(".wf-copy").textContent = "اتنسخت ✓"; }
    catch (e) { prompt("انسخ الرسالة:", clean); }
  };
  box.classList.add("show");
  location.href = url;
};
