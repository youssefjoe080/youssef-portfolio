// ====== قطع الغيار ======
// كل قطعة: code (كود نوشن) · name · fits (متوافق مع) · location (مكان القطعة) · price (سعر البيع بالجنيه) · qty · status: "in" | "out" | "order"
// الصور: images/parts/{code}-1.jpg ... photos = عدد الصور (لو 0 بيظهر شكل افتراضي)
const PARTS = [
  { code: 156, name: "شكمان Baby King أصلي", category: "شكمانات", fits: "Suzuki GSR600 (Baby King)", location: "الإسكندرية", price: 9449, qty: 1, status: "in", photos: 5, notes: "" },
  { code: 204, name: "شكمان شكل Akrapovič — سليب أون", category: "شكمانات", fits: "يونيفرسال — اسأل على مقاس الوصلة", location: "", price: 1749, qty: 1, status: "in", photos: 1, notes: "طرف كاربون + حامل تثبيت" },
  { code: 346, name: "جمب ستارتر MOTOBATT MBJ10000 + منفاخ كاوتش", category: "كهربا", fits: "موتوسيكلات وعربيات 12 فولت", location: "", price: 0, qty: 100, status: "in", photos: 1, notes: "بيدوّر الموتوسيكل لو البطارية نايمة من غير كابلات ولا عربية تانية · منفاخ هوا مدمج للكاوتش · باور بانك لشحن الموبايل · كشاف LED" },
  { code: 345, name: "بطاريات MOTOBATT — جل و AGM", category: "كهربا", fits: "مقاسات لمعظم الموتوسيكلات — اسأل على مقاس بايكك", location: "", price: 1299, priceMax: 4099, qty: 100, status: "in", photos: 5, notes: "موديلات متاحة: MTX7A · MTX9A (جل) · MB7BB · MBTX9U · MBT14B4 (AGM) · جاهزة ومقفولة مش محتاجة مية · السعر حسب الموديل — ابعت موديل بايكك ونقولك المناسب" },
  { code: 344, name: "جوانتي LS2 كاربون — جلد وشبك", category: "سيفتي", fits: "يونيفرسال", location: "", price: 2049, qty: 100, status: "in", photos: 1, notes: "حماية مفاصل كاربون فايبر · جلد مخرّم في الكف والصوابع · قماش شبك مهوّي · خطوط عاكسة للإضاءة بالليل · اسأل على المقاسات" },
  { code: 343, name: "جوانتي LS2 جلد — زيتي × كحلي", category: "سيفتي", fits: "يونيفرسال", location: "", price: 3499, qty: 100, status: "in", photos: 1, notes: "جلد طبيعي مخرّم للتهوية · حماية مفاصل مبطّنة · صوابع قماش جينز وشبك · قفل فيلكرو · اسأل على المقاسات" },
  { code: 342, name: "جوانتي LS2 — حماية مفاصل مخفية", category: "سيفتي", fits: "يونيفرسال", location: "", price: 1749, qty: 100, status: "in", photos: 1, notes: "حماية مفاصل مبطّنة جوه القماش · شكل كاجوال ينفع للشارع · قفل فيلكرو · اسأل على المقاسات" },
  { code: 341, name: "جوانتي LS2 صيفي — بحماية مفاصل", category: "سيفتي", fits: "يونيفرسال", location: "", price: 1849, qty: 100, status: "in", photos: 1, notes: "شهادة CE · حماية صلبة للمفاصل · قماش شبك مهوّي للصيف · المقاس في الصورة XL — اسأل على باقي المقاسات" },
  { code: 340, name: "ماسك خوذة (بالاكلافا)", category: "سيفتي", fits: "تحت أي خوذة — يونيفرسال", location: "", price: 749, qty: 100, status: "in", photos: 1, notes: "قماش خفيف بيتلبس تحت الخوذة · بيحافظ على نضافة بطانة الخوذة · بيحمي من التراب والهوا والشمس" },
  { code: 338, name: "سماعة بلوتوث للخوذة Y20 Max", category: "إكسسوارات", fits: "أي خوذة — يونيفرسال", location: "", price: 2049, qty: 100, status: "in", photos: 1, notes: "بلوتوث · مكالمات وأغاني · ضد المية والتراب · عزل ضوضاء ذكي · بطارية عمر طويل · إضاءة RGB" },
  { code: 337, name: "سماعة إنتركوم للخوذة Y30", category: "إكسسوارات", fits: "أي خوذة — يونيفرسال", location: "", price: 2099, qty: 100, status: "in", photos: 1, notes: "بلوتوث · مكالمات وأغاني وإنتركوم بين راكبين · شاشة ديجيتال · بطارية 1000mAh عمر طويل" },
  { code: 336, name: "خوذة LS2 Advant — رمادي مط، الدقن بتلف 180°", category: "سيفتي", fits: "مودولار (فول فيس + أوبن فيس) — يونيفرسال", location: "", price: 12999, qty: 100, status: "in", photos: 4, notes: "شهادة أمان ECE 22.06 · الدقن بتلف 180° لورا وتبقى أوبن فيس · خامة KPA خفيفة وقوية · جاهزة لإنتركوم LINKIN Ride Pal · مناسبة للنضارة — المقاس في الصور S، اسأل على باقي المقاسات" },
  { code: 335, name: "خوذة LS2 Advant X — الدقن بتلف 180°", category: "سيفتي", fits: "مودولار (فول فيس + أوبن فيس) — يونيفرسال", location: "", price: 17999, qty: 100, status: "in", photos: 4, notes: "شهادة أمان ECE 22.06 للوضعين (P/J) · الدقن بتلف 180° لورا وتبقى أوبن فيس · قشرة فايبر جلاس HPFC · جاهزة لإنتركوم LS2 4X by Cardo · جاهزة لـ Pinlock · رؤية جانبية واسعة · مناسبة للنضارة — اسأل على المقاسات" },
  { code: 334, name: "خوذة LS2 Challenger II — فايبر جلاس", category: "سيفتي", fits: "فول فيس — يونيفرسال", location: "", price: 13199, qty: 100, status: "in", photos: 4, notes: "شهادة أمان ECE 22.06 · قشرة فايبر جلاس HPFC خفيفة وقوية · عدسة Pinlock ضد الشبورة معاها · جاهزة لإنتركوم LS2 · ديزاين إيروديناميك + رؤية جانبية واسعة · مناسبة للنضارة — اسأل على المقاسات" },
  { code: 333, name: "خوذة LS2 Storm III — أسود مط", category: "سيفتي", fits: "فول فيس — يونيفرسال", location: "", price: 7199, qty: 100, status: "in", photos: 4, notes: "شهادة أمان ECE 22.06 · خامة KPA خفيفة وقوية · عدسة Pinlock ضد الشبورة معاها · جاهزة لإنتركوم LS2 · زجاج ضد الخدش وUV · مناسبة للنضارة · تهوية عالية — اسأل على المقاسات" },
  { code: 332, name: "خوذة LS2 Rapid III", category: "سيفتي", fits: "فول فيس — يونيفرسال", location: "", price: 3999, qty: 100, status: "in", photos: 4, notes: "شهادة أمان ECE 22.06 · خامة HPTT خفيفة وقوية · زجاج ضد الخدش وUV · مناسبة للنضارة · بطانة مريحة ضد الحساسية · تهوية عالية · جاهزة لـ Pinlock — اسأل على المقاسات" },
  { code: 274, name: "خوذة LS2 Rapid II", category: "سيفتي", fits: "فول فيس — يونيفرسال", location: "", price: 3599, qty: 100, status: "in", photos: 4, notes: "شهادة أمان ECE 22.06 · زجاج ضد الخدش وUV · جاهزة لإنتركوم Cardo — اسأل على المقاسات" },
  { code: 275, name: "خوذة LS2 Cosmos — زجاج سموكي", category: "سيفتي", fits: "فول فيس — يونيفرسال", location: "", price: 4199, qty: 100, status: "in", photos: 4, notes: "شهادة أمان ECE 22.06 · سبويلر خلفي · المقاس في الصور XL — اسأل على باقي المقاسات" },
  { code: 276, name: "خوذة MRC فليب أب (الدقن بتتفتح)", category: "سيفتي", fits: "فول فيس / مودولار — يونيفرسال", location: "", price: 3199, qty: 100, status: "in", photos: 8, notes: "شهادة أمان ECE 22.06 · لونين: أبيض×موف وأبيض×أحمر×أصفر · زجاج شمس داخلي — اسأل على المقاسات" },
  { code: 277, name: "ركب سيفتي VEMAR (حماية ركبة)", category: "سيفتي", fits: "يونيفرسال — مقاس L", location: "", price: 999, qty: 100, status: "in", photos: 2, notes: "جوز ركب · مقاومة للصدمات · عاكسة للضوء" },
  { code: 278, name: "مرايات موتوسيكل (جوز)", category: "إكسسوارات", fits: "يونيفرسال — اسأل على المقاس والقلاووظ", location: "", price: 1399, qty: 100, status: "in", photos: 1, notes: "موديلات وأشكال مختلفة زي الصور — اسأل على المتاح" },
  { code: 279, name: "مرايات بإشارة LED (جوز)", category: "إكسسوارات", fits: "يونيفرسال سبورت — اسأل على التثبيت", location: "", price: 2049, qty: 100, status: "in", photos: 2, notes: "إشارة LED مدمجة في المراية · موديلات مختلفة زي الصور — اسأل على المتاح" },
  { code: 280, name: "مرايات تعديل (جوز)", category: "إكسسوارات", fits: "يونيفرسال سبورت — اسأل على التثبيت", location: "", price: 1399, qty: 100, status: "in", photos: 1, notes: "أشكال تعديل مختلفة (منها شكل الهيكل العظمي) — اسأل على المتاح" },
  { code: 281, name: "سلايدر معدن (جوز)", category: "إكسسوارات", fits: "يونيفرسال — اسأل على مقاس المسمار", location: "", price: 999, qty: 100, status: "in", photos: 1, notes: "حماية للموتور والفيبر لو البايك وقع · معدن + طرف كاوتش" },
  { code: 282, name: "سلايدرات عادية (جوز)", category: "إكسسوارات", fits: "يونيفرسال — اسأل على مقاس المسمار", location: "", price: 949, qty: 100, status: "in", photos: 2, notes: "حماية للموتور والفيبر · متاح أسود أو شكل كاربون — اسأل على المتاح" },
  { code: 283, name: "تيل فرامل SRS", category: "عجل وفرامل", fits: "مقاسات مختلفة — ابعت موديل بايكك", location: "", price: 799, qty: 100, status: "in", photos: 2, notes: "شهادة E6 · مقاسات كتير (الكود مكتوب على الكرتونة) — ابعتلي موديل بايكك وأقولك المقاس" },
  { code: 284, name: "تيل فرامل LETU", category: "عجل وفرامل", fits: "مقاسات مختلفة — ابعت موديل بايكك", location: "", price: 799, qty: 100, status: "in", photos: 1, notes: "جوز تيل في الكرتونة · ابعتلي موديل بايكك وأقولك المقاس المناسب" },
  { code: 294, name: "ترس خلفي 525 — 43 سنة", category: "عجل وفرامل", fits: "جنزير 525 — اسأل على التوافق مع بايكك", location: "", price: 1199, qty: 100, status: "in", photos: 1, notes: "مقاس 525 · 43 سنة (43T)" },
  { code: 295, name: "ترس أمامي 16 سنة", category: "عجل وفرامل", fits: "جنزير 525 — اسأل على التوافق مع بايكك", location: "", price: 999, qty: 100, status: "in", photos: 1, notes: "16 سنة (16T) · بيكمل مع الترس الخلفي كود 294" },
  { code: 296, name: "جوان وش سلندر Honda CBR1000RR (2008–2013) — أصلي", category: "موتور", fits: "Honda CBR1000RR 2008–2013", location: "", price: 3149, qty: 100, status: "in", photos: 1, notes: "قطعة هوندا أصلية — صنع في اليابان · رقم القطعة 12251-MFL-003" },
  { code: 297, name: "جنزير D.I.D 525 HV3 دهبي (X-Ring)", category: "عجل وفرامل", fits: "بايكات 400cc – 1000cc بجنزير 525", location: "", price: 1749, qty: 100, status: "in", photos: 1, notes: "D.I.D ياباني · X-Ring · بيكمل مع الترسين كود 294 و295" },
  { code: 298, name: "هاند جارد كاربون (حماية مقابض)", category: "إكسسوارات", fits: "يونيفرسال — بيتركب في طرف الجادون", location: "", price: 899, qty: 100, status: "in", photos: 1, notes: "شكل كاربون · متاح أحمر أو فضي — اسأل على المتاح" },
  { code: 299, name: "حامل نمرة تعديل (ألومنيوم)", category: "إكسسوارات", fits: "يونيفرسال — بيتركب تحت الديل", location: "", price: 899, qty: 100, status: "in", photos: 1, notes: "ألومنيوم · زاوية قابلة للتعديل · اسأل على الألوان المتاحة" },
  { code: 300, name: "لمبة LED أمامي للفانوس (طقم)", category: "كهربا", fits: "يونيفرسال — اسأل على نوع الكلوب", location: "", price: 799, qty: 100, status: "in", photos: 2, notes: "إضاءة 3500 لومن · عمر 30,000 ساعة · معاها حلقات تركيب" },
  { code: 301, name: "كوفر رادياتير هورنت 600 (ستانلس)", category: "إكسسوارات", fits: "Honda Hornet 600", location: "", price: 1049, qty: 100, status: "in", photos: 1, notes: "حماية للرادياتير من الطوب والحصى · مكتوب عليه Hornet 600" },
  { code: 302, name: "اسطوانة فرامل أمامي MTX (فلوتنج)", category: "عجل وفرامل", fits: "Honda CBR900RR 919", location: "", price: 7699, qty: 100, status: "in", photos: 2, notes: "MTX · ديسك فلوتنج CNC · اسأل لو السعر للفردة ولا للجوز" },
  { code: 303, name: "جوانتي SUOMY SU-18", category: "سيفتي", fits: "مقاس M في الصورة — اسأل على باقي المقاسات", location: "", price: 1299, qty: 100, status: "in", photos: 1, notes: "جوانتي موتوسيكل بحماية للصوابع والكف" },
  { code: 304, name: "جوانتي موتوسيكل بحماية (موديلات)", category: "سيفتي", fits: "اسأل على المقاسات المتاحة", location: "", price: 1049, qty: 100, status: "in", photos: 3, notes: "حماية للمفاصل والصوابع · كف مانع للانزلاق · موديلين زي الصور — اسأل على المتاح" },
  { code: 305, name: "جوانتي كاربون (أسود × أحمر)", category: "سيفتي", fits: "اسأل على المقاسات المتاحة", location: "", price: 1249, qty: 100, status: "in", photos: 1, notes: "حماية مفاصل شكل كاربون · حماية للصوابع · كف مانع للانزلاق" },
  { code: 306, name: "مقبض تانك تعديل (حلقة تانك)", category: "إكسسوارات", fits: "بيتركب على غطا التانك — اسأل على التوافق", location: "", price: 1199, qty: 100, status: "in", photos: 1, notes: "مقبض للراكب اللي ورا · بيتركب على غطا البنزين" },
  { code: 307, name: "علبة شكمان شكل SC Project — سليب أون", category: "شكمانات", fits: "يونيفرسال — اسأل على مقاس الوصلة", location: "", price: 2299, qty: 100, status: "in", photos: 1, notes: "تيتانيوم مطفي · طرف أسود · حامل تثبيت معاها" },
  { code: 308, name: "علبة شكمان شكل Yoshimura — سليب أون", category: "شكمانات", fits: "يونيفرسال — اسأل على مقاس الوصلة", location: "", price: 2199, qty: 100, status: "in", photos: 2, notes: "ستانلس مطفي · صوت قوي · حامل تثبيت معاها" },
  { code: 309, name: "جوان وش سلندر Honda CBR600RR", category: "موتور", fits: "Honda CBR600RR", location: "", price: 1849, qty: 100, status: "in", photos: 1, notes: "جوان معدن (MLS) · اسأل على سنة الموديل المناسبة" }
];

// البايك المناسب لكل قطعة (من خانة fits) — بيستخدمه المتجر وصفحة «حسابي»
// model: بيتطابق على موديل موتوسيكل العميل في «حسابي»
const PART_BIKES = [
  { key: "vr300", label: "فيجوري VR300", test: (f) => /vigory|فيجوري/i.test(f), model: /vigor|vr\s*-?300|فيجوري/i },
  { key: "gsr600", label: "سوزوكي GSR600", test: (f) => /gsr|suzuki/i.test(f), model: /gsr\s*-?600/i },
  { key: "hornet", label: "هوندا هورنت 600", test: (f) => /hornet|هورنت/i.test(f), model: /hornet\s*-?600|هورنت\s*600|^\s*(honda\s+)?hornet\s*$/i },
  { key: "cbr1000", label: "هوندا CBR1000RR", test: (f) => /cbr1000/i.test(f), model: /cbr\s*-?1000|fireblade|فاير\s*بليد/i },
  { key: "cbr600", label: "هوندا CBR600RR", test: (f) => /cbr600/i.test(f), model: /cbr\s*-?600\s*rr|600\s*rr/i },
  { key: "uni", label: "يونيفرسال (أي بايك)", test: () => true },
];
const partBikeOf = (p) => PART_BIKES.find((b) => b.test(p.fits || "")).key;
// سيفتي (للرايدر) ولا قطع غيار (للبايك) — من خانة category بس
const partDept = (p) => (p.category === "سيفتي" ? "safety" : "parts");

(function () {
  const WA = "201041322971";
  const root = document.getElementById("partsGrid");
  if (!root || typeof PARTS === "undefined") return;

  const fmt = (n) => Number(n).toLocaleString("en-US");
  const wa = (msg) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (s) => String(s || "").toLowerCase()
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();

  // الأقسام بالترتيب اللي بتظهر بيه + أيقونة لكل قسم
  const CATS = [
    { key: "سيفتي", icon: "" },
    { key: "إكسسوارات", icon: "" },
    { key: "شكمانات", icon: "" },
    { key: "فيبر", icon: "" },
    { key: "عجل وفرامل", icon: "" },
    { key: "موتور", icon: "" },
    { key: "كهربا", icon: "" },
    { key: "مساعدين", icon: "" },
  ];
  // أيقونات خطوط بدل الإيموجي
  const svgI = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON_SAFE = svgI('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>');
  const ICON_PART = svgI('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>');
  const catIcon = (c) => (CATS.find((x) => x.key === c) || {}).icon || "";
  const catRank = (c) => { const i = CATS.findIndex((x) => x.key === c); return i < 0 ? 99 : i; };

  // قسمين كبار: سيفتي (للرايدر) · قطع غيار (للبايك)
  const DEPTS = {
    safety: { label: "سيفتي", sub: "خوذ · جوانتيات · حماية", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>` },
    parts: { label: "قطع غيار", sub: "شكمانات · فرامل · كهربا", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>` },
  };
  const SAFETY_SUBS = [
    { key: "خوذ", icon: "", re: /^خوذة/ },
    { key: "جوانتيات", icon: "", re: /^جوانتي/ },
    { key: "حماية", icon: "", re: /^(ركب|ماسك)/ },
    { key: "سماعات", icon: "", re: /^سماعة/ },
  ];
  const safeSub = (p) => SAFETY_SUBS.find((s) => s.re.test(p.name || ""));
  const deptOf = partDept;
  const subOf = (p, d) => d === "safety" ? (safeSub(p) || { key: "حماية" }).key : (p.category || "أخرى");
  const subIcon = (s) => (SAFETY_SUBS.find((x) => x.key === s) || {}).icon || catIcon(s);
  const subRank = (s) => { const i = SAFETY_SUBS.findIndex((x) => x.key === s); return i >= 0 ? i : 10 + catRank(s); };

  // 🔥 الأكثر مبيعًا (حسب كلام يوسف) · ⭐ ترشيح YJ (اختيارات المحل)
  const BEST = [276, 332, 344];
  const PICKS = [335, 340, 337, 283];
  const badgeOf = (p) => BEST.includes(p.code) ? "best" : PICKS.includes(p.code) ? "pick" : "";

  // دليل المقاسات (تقريبي) — للخوذ والجوانتيات
  const sizeKind = (p) => /^خوذة/.test(p.name) ? "helmet" : /^جوانتي/.test(p.name) ? "glove" : "";
  const SIZES = {
    helmet: { title: "مقاس الخوذة", how: "لف شريط قياس (مازورة خياطة) حوالين راسك، فوق الحواجب بصباع وفوق الودان، في أعرض حتة في الراس.", unit: "محيط الراس", rows: [["XS", "53 – 54"], ["S", "55 – 56"], ["M", "57 – 58"], ["L", "59 – 60"], ["XL", "61 – 62"], ["XXL", "63 – 64"]], tip: "الخوذة الصح بتبقى مزنوقة شوية أول ما تلبسها ومش بتتحرك لو هزيت راسك. لو بين مقاسين خد الأصغر." },
    glove: { title: "مقاس الجوانتي", how: "لف المازورة حوالين كف إيدك (الإيد اللي بتكتب بيها) من تحت الصوابع، من غير الصباع الكبير.", unit: "محيط الكف", rows: [["S", "18 – 20"], ["M", "20 – 22"], ["L", "22 – 24"], ["XL", "24 – 26"], ["XXL", "26 – 28"]], tip: "الجوانتي الصح بيبقى مظبوط على الصوابع من غير ما يضغط، وأطراف الصوابع مش فاضية." },
  };
  let sizeBox;
  function openSize(p) {
    const k = sizeKind(p), d = SIZES[k];
    if (!d) return;
    if (!sizeBox) {
      sizeBox = document.createElement("div");
      sizeBox.className = "size-sheet";
      document.body.appendChild(sizeBox);
      sizeBox.addEventListener("click", (e) => { if (e.target === sizeBox || e.target.closest(".ss-x")) sizeBox.classList.remove("open"); });
    }
    sizeBox.innerHTML = `<div class="ss-card" role="dialog" aria-label="${d.title}">
      <button class="ss-x" aria-label="قفل">×</button>
      <span class="ss-tag">دليل المقاسات</span>
      <h3>${d.title}</h3>
      <p class="ss-how">${d.how}</p>
      <table class="ss-table"><thead><tr><th>المقاس</th><th>${d.unit} (سم)</th></tr></thead>
        <tbody>${d.rows.map(([sz, cm]) => `<tr><td><b>${sz}</b></td><td dir="ltr">${cm}</td></tr>`).join("")}</tbody></table>
      <p class="ss-tip">${d.tip}</p>
      <p class="ss-note">المقاسات تقريبية وبتختلف شوية من موديل للتاني. ابعتلنا القياس وإحنا نأكدلك المقاس المتاح.<br><b>مهم:</b> المقاس مسؤولية العميل، وفريق YJ بيأكد المقاس معاك كتابةً على واتساب قبل الشحن. ومفيش استرجاع لو القطعة رجعت مستعملة أو مش بحالتها الأصلية أو من غير علبتها وتاجها.</p>
      <a class="btn btn-wa" target="_blank" rel="noopener" href="${wa(`السلام عليكم، عايز ${p.name} (كود ${p.code}).\nقياس ${d.unit}: ___ سم\nإيه المقاس المناسب ليا ومتاح؟`)}">${WA_ICON} ابعت القياس على واتساب</a>
    </div>`;
    sizeBox.classList.add("open");
  }

  // البايك المناسب: من خانة fits (متعرّف فوق برّه علشان صفحة «حسابي» تستخدمه)
  const BIKES = PART_BIKES;
  const bikeOf = partBikeOf;

  const ICON = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M40 10a12 12 0 0 0-11 16L12 43a5 5 0 0 0 7 7l17-17a12 12 0 0 0 16-11l-7 7-6-2-2-6 7-7a12 12 0 0 0-4-4z"/></svg>`;
  const WA_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>`;

  // عرض على قسم كامل لفترة محدودة — بيتلغي لوحده لما الوقت يخلص
  const CAT_SALE = { cat: "سيفتي", pct: 10, until: "2000-01-01T00:00:00Z" };
  const saleOn = Date.now() < Date.parse(CAT_SALE.until);
  const parts = PARTS.filter((p) => p && p.name).map((p) => {
    const _dept = deptOf(p);
    const q = { ...p, _dept, _sub: subOf(p, _dept), _bike: bikeOf(p), _hay: norm([p.code, p.name, p.category, p.fits, p.location, p.notes].join(" ")) };
    if (saleOn && p.category === CAT_SALE.cat && p.price) {
      const cut = (v) => Math.round(v * (1 - CAT_SALE.pct / 100) / 50) * 50;
      q.was = p.price; q.price = cut(p.price);
      if (p.priceMax) { q.wasMax = p.priceMax; q.priceMax = cut(p.priceMax); }
    }
    return q;
  });
  const params = new URLSearchParams(location.search);
  // روابط قديمة (?cat=سيفتي / ?cat=شكمانات) لسه شغالة
  let dept0 = params.get("d"), sub0 = params.get("sub") || "";
  const legacy = params.get("cat") || "";
  if (!DEPTS[dept0]) {
    if (legacy && legacy !== "سيفتي") { dept0 = SAFETY_SUBS.some((s) => s.key === legacy) ? "safety" : "parts"; sub0 = sub0 || legacy; }
    else dept0 = "safety";
  }
  if (sub0 && !parts.some((p) => p._dept === dept0 && p._sub === sub0)) sub0 = "";
  const state = {
    q: params.get("q") || "",
    dept: dept0,
    sub: sub0,
    bike: BIKES.some((b) => b.key === params.get("bike")) ? params.get("bike") : "",
    sort: params.get("sort") || "new",
  };

  const src = (p, i) => `images/parts/${p.code}-${i}.jpg`;

  if (saleOn) {
    const bn = document.createElement("a");
    bn.className = "cat-sale";
    bn.href = "?d=safety";
    bn.innerHTML = `<span><b>خصم ${CAT_SALE.pct}% على كل السيفتي</b> · خوذ وجوانتيات وماسكات</span><span class="cs-timer">باقي <b id="csLeft">—</b></span>`;
    root.parentNode.insertBefore(bn, root);
    const left = () => {
      const ms = Date.parse(CAT_SALE.until) - Date.now();
      if (ms <= 0) { bn.remove(); return; }
      const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60;
      document.getElementById("csLeft").textContent = d ? `${d === 1 ? "يوم" : "يومين"} و ${h} ساعة` : `${h} ساعة و ${m} دقيقة`;
    };
    left(); setInterval(left, 30000);
  }

  function media(p) {
    const box = document.createElement("div");
    box.className = "part-media";
    const last = p.status === "in" && p.qty === 1;
    const bd = badgeOf(p);
    box.innerHTML = `${bd ? `<span class="part-badge ${bd}">${bd === "best" ? "الأكثر مبيعًا" : "ترشيح YJ"}</span>` : ""}<span class="pill pill-code">#${p.code}</span>${p.was ? `<span class="part-sale">خصم ${CAT_SALE.pct}%</span>` : ""}${last ? `<span class="part-flag">آخر قطعة</span>` : p.status === "out" ? `<span class="part-flag out">خلصت</span>` : p.status === "order" ? `<span class="part-flag order">تحت الطلب</span>` : ""}<div class="part-ph">${ICON}<small>${esc(p.category || "قطعة غيار")}</small></div>`;
    if (p.photos > 0) {
      const img = new Image();
      img.alt = p.name;
      img.decoding = "async";
      img.onload = () => {
        box.style.setProperty("--bg-img", `url("${img.src}")`);
        box.classList.add("loaded");
        box.querySelector(".part-ph").replaceWith(img);
      };
      img.src = src(p, 1);
      if (p.photos > 1) box.insertAdjacentHTML("beforeend", `<span class="part-count">${p.photos} صور</span>`);
      box.classList.add("has-photos");
      box.addEventListener("click", () => openViewer(p));
    }
    return box;
  }

  // ---------- عارض الصور ----------
  let viewer;
  function openViewer(p) {
    if (!viewer) {
      viewer = document.createElement("div");
      viewer.className = "pv";
      viewer.innerHTML = `<button class="pv-close" aria-label="قفل">✕</button><div class="pv-track"></div><div class="pv-bar"><span class="pv-title"></span><span class="pv-n"></span></div><div class="pv-cta"></div>`;
      document.body.appendChild(viewer);
      viewer.querySelector(".pv-close").onclick = closeViewer;
      viewer.addEventListener("click", (e) => { if (e.target === viewer) closeViewer(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && viewer.classList.contains("open")) closeViewer(); });
      const tr = viewer.querySelector(".pv-track");
      tr.addEventListener("scroll", () => {
        const i = Math.round(Math.abs(tr.scrollLeft) / tr.clientWidth) + 1;
        viewer.querySelector(".pv-n").textContent = `${i} / ${tr.children.length}`;
      });
    }
    const tr = viewer.querySelector(".pv-track");
    tr.innerHTML = Array.from({ length: p.photos }, (_, i) => `<div class="pv-slide"><img src="${src(p, i + 1)}" alt="${esc(p.name)}" loading="lazy" /></div>`).join("");
    viewer.querySelector(".pv-title").textContent = `#${p.code} — ${p.name}`;
    viewer.querySelector(".pv-n").textContent = `1 / ${p.photos}`;
    viewer.querySelector(".pv-cta").innerHTML = `<b>${p.was ? `<s class="was">${fmt(p.was)}</s> ` : ""}${p.price ? (p.priceMax ? "من " + fmt(p.price) + " لـ " + fmt(p.priceMax) : fmt(p.price)) + " ج.م" : ""}</b><a class="btn btn-wa" target="_blank" rel="noopener" href="${wa(`السلام عليكم، عايز قطعة غيار كود ${p.code} — ${p.name}`)}">${WA_ICON} اطلبها على واتساب</a>${sizeKind(p) ? `<button type="button" class="btn btn-ghost pv-size">المقاس</button>` : ""}`;
    viewer.querySelector(".pv-cta").insertAdjacentHTML("beforeend", `<small class="pv-policy">عيب الصناعة: من حقك تستبدل القطعة أو ترجّعها خلال 30 يوم من تاريخ الاستلام. ومن غير ما تقول سبب: من حقك ترجّعها أو تستبدلها خلال 14 يوم من تاريخ الاستلام، مع مراعاة الاستثناءات اللي في القانون. المقاس مسؤولية العميل، وفريق YJ بيأكد المقاس معاك كتابةً على واتساب قبل الشحن. ومفيش استرجاع لو القطعة رجعت مستعملة أو مش بحالتها الأصلية أو من غير علبتها وتاجها.</small>`);
    const pvs = viewer.querySelector(".pv-size");
    if (pvs) pvs.onclick = () => openSize(p);
    viewer.classList.add("open");
    document.body.style.overflow = "hidden";
    tr.scrollLeft = 0;
  }
  function closeViewer() { viewer.classList.remove("open"); document.body.style.overflow = ""; }

  function shortFits(p) {
    const f = p.fits || "";
    if (p._bike === "vr300") return "فيجوري VR300";
    if (p._bike === "gsr600" || p._bike === "hornet" || p._bike === "cbr1000" || p._bike === "cbr600") return f;
    return f.split("—")[0].trim() || "يونيفرسال";
  }

  function card(p) {
    const el = document.createElement("article");
    el.className = "part-card" + (p.status === "out" ? " is-out" : "");
    el.appendChild(media(p));
    const body = document.createElement("div");
    body.className = "part-body";
    body.innerHTML = `
      <h3 title="${esc(p.name)}">${esc(p.name)}</h3>
      <div class="part-fit">${esc(shortFits(p))}${p.location ? ` · ${esc(p.location)}` : ""}</div>
      ${p.notes ? `<p class="part-notes">${esc(p.notes)}</p>` : ""}
      ${sizeKind(p) ? `<button type="button" class="size-link">دليل المقاسات</button>` : ""}
      <div class="part-foot">
        <div class="price">${p.was ? `<s class="was">${fmt(p.was)}</s>` : ""}${p.price ? (p.priceMax ? "<small>من</small> " + fmt(p.price) + "–" + fmt(p.priceMax) : fmt(p.price)) + "<small>ج.م</small>" : "<small>السعر على واتساب</small>"}</div>
        <a class="part-buy" target="_blank" rel="noopener" aria-label="اطلب ${esc(p.name)} على واتساب" href="${wa(`السلام عليكم، عايز قطعة غيار كود ${p.code} — ${p.name}`)}">${WA_ICON}<span>${p.status === "out" ? "اسأل" : "اطلب"}</span></a>
      </div>`;
    el.appendChild(body);
    const sl = body.querySelector(".size-link");
    if (sl) sl.onclick = () => openSize(p);
    return el;
  }

  function requestCard() {
    const req = document.createElement("article");
    req.className = "part-card part-request";
    req.innerHTML = `
      <div class="part-req-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></div>
      <div><h3>مش لاقي القطعة؟</h3>
      <p>ابعتلي اسم القطعة وموديل البايك، وأنا أدورلك عليها وأجيبهالك بأحسن سعر.</p></div>
      <a class="btn btn-primary" target="_blank" rel="noopener" href="${wa("السلام عليكم، بدور على قطعة غيار:\nالقطعة: \nالبايك والموديل: ")}">اطلب قطعة</a>`;
    return req;
  }

  const SORTS = {
    new: (a, b) => b.code - a.code,
    low: (a, b) => (a.price || 1e9) - (b.price || 1e9),
    high: (a, b) => (b.price || 0) - (a.price || 0),
  };

  // الناس بتسمّي القطعة بكذا اسم، فبنضيف الأسماء التانية على كل قطعة. الغلط الإملائي بيتولّاه finder (app.js)
  const SYN = [["خوذه", "helmet كاسك هيلمت خوزه خوده"], ["جوانتي", "gloves قفاز قفازات جلفز"], ["شكمان", "exhaust عادم"], ["بطاري", "battery بطاريه"], ["جنزير", "chain سلسله كاتينه"], ["ترس", "sprocket تروس"], ["تيل", "brake pads فرامل"], ["كاوتش", "tire tyre اطار اطارات"], ["مراي", "mirror mirrors مرايه"], ["منفاخ", "pump طلمبه"], ["انتركوم", "intercom سماعه بلوتوث"], ["ركب", "knee"], ["رادياتير", "radiator ردياتير"], ["كشاف", "light كشافات"], ["فانوس", "headlight كشاف"]];
  parts.forEach((p) => { p._hay += " " + SYN.filter(([k]) => p._hay.split(" ").some((w) => w.startsWith(k))).map((x) => x[1]).join(" "); });
  const PF = finder(parts);
  let nearHit = false; // true = مفيش قطعة بالكلام ده بالظبط، فبنعرض الأقرب

  // o.dept: قسم تاني بدل الحالي · o.near: أقرب حاجة · o.noSub / o.noBike: تجاهل الفلتر ده
  function filtered(o = {}) {
    const all = norm(state.q).split(" ").filter(Boolean), tokens = all.filter((t) => !STOP.has(t));
    const d = o.dept || state.dept;
    return parts.filter((p) =>
      p._dept === d &&
      (o.noSub || o.dept || !state.sub || p._sub === state.sub) &&
      (o.noBike || o.dept || !state.bike || p._bike === state.bike) &&
      (o.near ? tokens.some((t) => PF.hit(p, t, true)) : tokens.every((t) => PF.hit(p, t))));
  }

  function syncUrl() {
    const u = new URLSearchParams();
    if (state.dept !== "safety") u.set("d", state.dept);
    if (state.sub) u.set("sub", state.sub);
    if (state.bike) u.set("bike", state.bike);
    if (state.sort !== "new") u.set("sort", state.sort);
    const qs = u.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  const catsEl = document.getElementById("partsChips");
  const deptEl = document.getElementById("partsDept");

  function setDept(d) {
    if (d === state.dept) return;
    state.dept = d; state.sub = ""; state.bike = "";
    update();
    const top = document.getElementById("parts").getBoundingClientRect().top;
    if (top < 0) document.getElementById("parts").scrollIntoView({ behavior: "smooth" });
  }

  // صورة حقيقية لكل تصنيف (من القطع المختارة الأول) بدل الإيموجي
  function subThumb(c) {
    const items = parts.filter((p) => p._dept === state.dept && p._sub === c && p.photos > 0);
    const pick = [...BEST, ...PICKS].map((k) => items.find((p) => p.code === k)).find(Boolean) || items[0];
    return pick ? `<img class="gi-img" src="${src(pick, 1)}" alt="" loading="lazy" decoding="async" />` : subIcon(c);
  }

  function renderDept() {
    if (!deptEl) return;
    deptEl.innerHTML = "";
    Object.entries(DEPTS).forEach(([k, d]) => {
      const n = filtered({ dept: k }).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "dept-btn dept-" + k + (state.dept === k ? " active" : "");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", state.dept === k ? "true" : "false");
      b.innerHTML = `<span class="dp-ico" aria-hidden="true">${d.icon}</span><span class="dp-txt"><b>${d.label}</b><small>${d.sub}</small></span><span class="dp-n">${n}<small>قطعة</small></span>`;
      b.onclick = () => setDept(k);
      deptEl.appendChild(b);
    });
  }
  const bikeSel = document.getElementById("partsBike");
  const sortEl = document.getElementById("partsSort");

  // أقسام كـ"كروت" صغيرة بصف واحد بيتسحب
  function renderChips() {
    if (catsEl) {
      const pool = filtered({ noSub: true });
      catsEl.innerHTML = "";
      const tile = (icon, label, n, active, onClick) => {
        const t = document.createElement("button");
        t.type = "button";
        t.className = "gcat" + (active ? " active" : "");
        t.innerHTML = `<span class="gi">${icon}</span><b>${label}</b><small>${n} قطعة</small>`;
        t.onclick = onClick;
        catsEl.appendChild(t);
      };
      tile(state.dept === "safety" ? ICON_SAFE : ICON_PART, "الكل", pool.length, !state.sub, () => { state.sub = ""; update(); });
      [...new Set(parts.filter((p) => p._dept === state.dept).map((p) => p._sub))].sort((a, b) => subRank(a) - subRank(b)).forEach((c) => {
        const n = pool.filter((p) => p._sub === c).length;
        if (!n && state.sub !== c) return;
        tile(subThumb(c), esc(c), n, state.sub === c, () => { state.sub = state.sub === c ? "" : c; update(); });
      });
      const a = catsEl.querySelector(".active");
      if (a && userActed) catsEl.scrollTo({ left: a.offsetLeft - catsEl.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
    }
    if (bikeSel) {
      const pool = filtered({ noBike: true });
      const opts = BIKES.filter((b) => b.key !== "uni").map((b) => [b, pool.filter((p) => p._bike === b.key).length]).filter(([, n]) => n);
      bikeSel.innerHTML = `<option value="">كل البايكات</option>` + opts.map(([b, n]) => `<option value="${b.key}">${b.label} (${n})</option>`).join("");
      bikeSel.value = state.bike;
      bikeSel.hidden = !opts.length;
    }
  }

  function grid(list) {
    const g = document.createElement("div");
    g.className = "parts-grid";
    list.forEach((p) => g.appendChild(card(p)));
    return g;
  }
  function rail(list) {
    const r = document.createElement("div");
    r.className = "parts-rail";
    list.forEach((p) => r.appendChild(card(p)));
    return r;
  }

  // طقم الرايدر: أرخص خوذة + أرخص جوانتي + ماسك (سعر حقيقي = مجموعهم)
  function kitCard() {
    const avail = parts.filter((p) => p.price && p.status !== "out");
    const cheapest = (re) => avail.filter((p) => re.test(p.name)).sort((a, b) => a.price - b.price)[0];
    const h = cheapest(/^خوذة/), g = cheapest(/^جوانتي/), m = cheapest(/^ماسك/);
    if (!h || !g || !m) return null;
    const total = h.price + g.price + m.price;
    const el = document.createElement("div");
    el.className = "gear-kit";
    el.innerHTML = `
      <div class="gk-pics" aria-hidden="true">
        <img src="${src(h, 1)}" alt="" loading="lazy" /><img src="${src(g, 1)}" alt="" loading="lazy" /><img src="${src(m, 1)}" alt="" loading="lazy" />
      </div>
      <div class="gk-text">
        <span class="gk-tag">طقم الرايدر</span>
        <h2>خوذة + جوانتي + ماسك</h2>
        <p>كل اللي محتاجه قبل ما تركب، في طلب واحد. اختار الموديلات اللي تعجبك.</p>
        <div class="gk-price"><small>يبدأ من</small> ${fmt(total)} <small>ج.م</small></div>
        <div class="gk-actions">
          <a class="btn btn-wa" target="_blank" rel="noopener" href="${wa("السلام عليكم، عايز طقم الرايدر (خوذة + جوانتي + ماسك). ساعدني أختار المقاسات والموديلات.")}">${WA_ICON} اطلب الطقم</a>
          <button type="button" class="btn btn-ghost gk-browse">اختار بنفسك</button>
        </div>
      </div>`;
    el.querySelector(".gk-browse").onclick = () => { state.sub = "خوذ"; update(); document.getElementById("parts").scrollIntoView({ behavior: "smooth" }); };
    return el;
  }

  function render() {
    const other = state.dept === "safety" ? "parts" : "safety", typed = !!state.q.trim();
    let list = filtered(), n = 0; nearHit = false;
    if (!list.length && typed) {
      n = filtered({ dept: other }).length;
      if (!n) { list = filtered({ near: true }); nearHit = list.length > 0; }
      if (!n && !list.length) n = filtered({ dept: other, near: true }).length;
    }
    list.sort(SORTS[state.sort] || SORTS.new);
    root.innerHTML = "";
    root.className = "parts-results";
    const grouped = !state.sub && !state.q.trim() && !state.bike && state.sort === "new";
    const c = document.getElementById("partsCount");
    if (c) c.innerHTML = grouped ? "" : `<b>${list.length}</b> قطعة في ${esc(state.sub || DEPTS[state.dept].label)}${state.q.trim() ? ` لـ "${esc(state.q.trim())}"` : ""}${nearHit ? ` <span class="relaxed">· مش لاقيين الكلام ده بالظبط، دول الأقرب</span>` : ""}`;
    if (!list.length) {
      root.insertAdjacentHTML("beforeend", `<div class="parts-empty">مفيش قطع بالبحث ده في ${DEPTS[state.dept].label}.${n ? `<br><button type="button" class="btn btn-ghost pe-switch">لقينا ${n} في ${DEPTS[other].label} ←</button>` : " جرّب كلمة تانية، أو اطلبها مني وأنا أجيبهالك."}</div>`);
      const sw = root.querySelector(".pe-switch");
      if (sw) sw.onclick = () => setDept(other);
    } else if (grouped) {
      const kit = state.dept === "safety" ? kitCard() : null;
      if (kit) root.appendChild(kit);
      const featured = [...BEST, ...PICKS].map((c) => list.find((p) => p.code === c)).filter(Boolean);
      if (featured.length > 1) {
        const sec = document.createElement("section");
        sec.className = "parts-group";
        sec.innerHTML = `<div class="parts-group-head"><h2>مختارات YJ</h2></div>`;
        sec.appendChild(rail(featured));
        root.appendChild(sec);
      }
      const cats = [...new Set(list.map((p) => p._sub))].sort((a, b) => subRank(a) - subRank(b));
      cats.forEach((cat) => {
        const items = list.filter((p) => p._sub === cat);
        const sec = document.createElement("section");
        sec.className = "parts-group";
        sec.innerHTML = `<div class="parts-group-head"><h2>${subIcon(cat)} ${esc(cat)}</h2><button type="button" class="parts-more">الكل (${items.length}) ←</button></div>`;
        sec.querySelector(".parts-more").onclick = () => { state.sub = cat; update(); document.getElementById("parts").scrollIntoView({ behavior: "smooth" }); };
        sec.appendChild(rail(items));
        root.appendChild(sec);
      });
    } else {
      root.appendChild(grid(list));
    }
    const req = grid([]); req.appendChild(requestCard()); req.classList.add("parts-req-row");
    root.appendChild(req);
  }

  let userActed = false;
  const PREVIEW = 4;
  function update() { renderDept(); renderChips(); render(); syncUrl(); userActed = true; }

  const q = document.getElementById("partsQ");
  if (q) {
    q.value = state.q;
    let t; q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { state.q = q.value; update(); }, 150); });
  }
  if (sortEl) { sortEl.value = state.sort; sortEl.onchange = () => { state.sort = sortEl.value; update(); }; }
  if (bikeSel) bikeSel.onchange = () => { state.bike = bikeSel.value; update(); };

  update();
})();
