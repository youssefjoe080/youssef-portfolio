// الإعلان المدفوع نوعين:
//   web   = 100 جنيه: على الموقع بس، من غير فيديو
//   video = 200 جنيه: على الموقع + فيديو على تيك توك وإنستجرام
// نفس الأسعار موجودة في sell.js (PLANS) ومكتوبة في sell.html و calc.js و terms — لو اتغيرت هنا غيّرها هناك.
const PLANS = { web: { price: 100, video: false }, video: { price: 200, video: true } };

// العرض القديم (لحد 1 يناير 2027): 100 بدل 200، وكان بالفيديو. لسه بنحترمه للي فاتح الصفحة القديمة ودفع عليها،
// وsales.js بيستخدم السعر ده للصفوف القديمة لو المبلغ اتمسح من الملاحظات.
const OFFER_END = Date.parse("2027-01-02T00:00:00+02:00");
const GRACE = 3 * 60 * 60 * 1000;
const currentPrice = (now = Date.now()) => (now < OFFER_END ? 100 : 200);
const oldPrice = (shown, now) => (Number(shown) === 100 && now < OFFER_END + GRACE ? 100 : 200);

// بيانات الفورم → { price, video }. من غير plan = صفحة قديمة مفتوحة، وكانت واعدة بفيديو
const planOf = (b, now = Date.now()) => (Object.hasOwn(PLANS, String(b.plan)) ? PLANS[b.plan] : { price: oldPrice(b.ad_price, now), video: true });

// السطر ده بيتكتب في ملاحظات البايك في نوشن، وصفحة الأدمن بتعرف منه إن الإعلان من غير فيديو
const NO_VIDEO = "على الموقع بس من غير فيديو";
const hasVideo = (notes) => !String(notes || "").includes(NO_VIDEO);

module.exports = { PLANS, planOf, currentPrice, NO_VIDEO, hasVideo };
