// الإعلان المدفوع دلوقتي (رجع كده 1 يناير 2027 بطلب يوسف): إعلان واحد على الموقع وبفيديو، 100 جنيه لحد 10 يناير 2027 وبعدها 200.
// الصفحة مش بتبعت plan، فالسعر بييجي من oldPrice تحت. نفس القيم في sell.js (AD_*) و calc.js و terms — لو اتغيرت هنا غيّرها هناك.
// النوعين (100 على الموقع بس / 200 بفيديو) واقفين، والسيرفر لسه فاهمهم: notes/RESTORE-two-ads.md
const PLANS = { web: { price: 100, video: false }, video: { price: 200, video: true } };

// العرض: 100 بدل 200 لحد 10 يناير 2027 (اليوم كله بتوقيت القاهرة). وsales.js بيستخدم السعر ده لو المبلغ اتمسح من الملاحظات.
const OFFER_END = Date.parse("2027-01-11T00:00:00+02:00");
const GRACE = 3 * 60 * 60 * 1000;
const currentPrice = (now = Date.now()) => (now < OFFER_END ? 100 : 200);
const oldPrice = (shown, now) => (Number(shown) === 100 && now < OFFER_END + GRACE ? 100 : 200);

// بيانات الفورم → { price, video }. من غير plan = الإعلان العادي، وبيشمل الفيديو
const planOf = (b, now = Date.now()) => (Object.hasOwn(PLANS, String(b.plan)) ? PLANS[b.plan] : { price: oldPrice(b.ad_price, now), video: true });

// السطر ده بيتكتب في ملاحظات البايك في نوشن، وصفحة الأدمن بتعرف منه إن الإعلان من غير فيديو
const NO_VIDEO = "على الموقع بس من غير فيديو";
const hasVideo = (notes) => !String(notes || "").includes(NO_VIDEO);

module.exports = { PLANS, planOf, currentPrice, NO_VIDEO, hasVideo };
