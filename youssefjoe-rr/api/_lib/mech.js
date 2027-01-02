// «عايز مكانيكي»: ثوابت + تحقق من بيانات الورشة (بيستخدمها /api/mech و /api/admin-mech)
const GOVS = ["القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الشرقية", "الدقهلية", "الغربية", "المنوفية", "البحيرة", "كفر الشيخ",
  "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان",
  "البحر الأحمر", "الوادي الجديد", "مطروح", "شمال سيناء", "جنوب سيناء"];
const SPECS = { japanese: "ياباني", chinese: "صيني", racing: "ريس", scooter: "سكوتر", general: "عام" };
const TYPES = { shop: "ورشة", mobile: "بيجي للبيت" };

const digits = (s) => String(s == null ? "" : s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const clean = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

function phoneOf(s) {
  let p = digits(s).replace(/[\s\-().]/g, "");
  if (p.startsWith("+20")) p = "0" + p.slice(3);
  else if (p.startsWith("0020")) p = "0" + p.slice(4);
  else if (/^20(1|2|3)\d{8,9}$/.test(p)) p = "0" + p.slice(2);
  return /^0\d{9,10}$/.test(p) ? p : "";
}

// لينك جوجل ماب بس (علشان ما نحطش لينكات غريبة قدام الناس)
function mapsOf(s) {
  const raw = String(s || "").trim();
  if (!raw) return "";
  let u;
  try { u = new URL(raw); } catch (e) { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const h = u.hostname.toLowerCase();
  const ok = h === "maps.app.goo.gl" || h === "goo.gl" && u.pathname.startsWith("/maps") || h === "maps.google.com"
    || /^(www\.)?google\.com(\.eg)?$/.test(h) && u.pathname.startsWith("/maps");
  if (!ok) return null;
  u.protocol = "https:";
  return u.toString().slice(0, 500);
}

// بيرجّع {v} أو {error}
function validate(b) {
  const v = {
    name: clean(b.name, 60),
    governorate: clean(b.governorate, 40),
    district: clean(b.district, 60),
    area: clean(b.area, 120) || null,
    phone: phoneOf(b.phone),
    specialty: [...new Set((Array.isArray(b.specialty) ? b.specialty : []).map(String))].filter((x) => SPECS[x]),
    type: TYPES[b.type] ? b.type : "",
    maps_url: mapsOf(b.maps_url),
    free: b.free === true, // أول شهر مجانًا (للرقم الجديد بس — السيرفر بيتأكد)
    txn_ref: b.free === true ? null : digits(b.txn_ref).replace(/[\s\u200e\u200f]/g, "").toUpperCase(),
  };
  if (v.name.length < 2) return { error: "اكتب اسم الورشة أو اسمك." };
  if (!GOVS.includes(v.governorate)) return { error: "اختار المحافظة." };
  if (v.district.length < 2) return { error: "اكتب الحي أو المنطقة." };
  if (!v.phone) return { error: "اكتب رقم موبايل أو أرضي صح (مثال: 01012345678)." };
  if (!v.specialty.length) return { error: "اختار تخصص واحد على الأقل." };
  if (!v.type) return { error: "اختار: ورشة ولا بتروح للزبون." };
  if (v.maps_url === null) return { error: "لينك اللوكيشن لازم يكون من جوجل ماب." };
  if (v.type === "shop" && !v.maps_url) return { error: "حط لينك لوكيشن الورشة من جوجل ماب." };
  if (!v.free && !/^[A-Z0-9-]{4,40}$/.test(v.txn_ref)) return { error: "اكتب رقم العملية أو آخر 4 أرقام منها (أرقام وحروف إنجليزي بس)." };
  v.maps_url = v.maps_url || null;
  return { v };
}

module.exports = { GOVS, SPECS, TYPES, validate, phoneOf, mapsOf, clean };
