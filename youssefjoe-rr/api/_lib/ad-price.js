// سعر الإعلان المدفوع: السعر الأساسي 200 جنيه، وعرض 100 جنيه لحد 1 يناير 2027 (اليوم كله بتوقيت القاهرة).
// نفس القيم موجودة في sell.js (AD_*) — لو اتغيرت هنا غيّرها هناك.
const FULL = 200, OFFER = 100;
const OFFER_END = Date.parse("2027-01-02T00:00:00+02:00");
const GRACE = 3 * 60 * 60 * 1000; // اللي فتح الصفحة والعرض شغال وبعت بعده بشوية

// shown = السعر اللي البياع شافه في الصفحة. لو مش مبعوت (صفحة قديمة مفتوحة) يبقى شاف 200.
const adPrice = (shown, now = Date.now()) => (Number(shown) === OFFER && now < OFFER_END + GRACE ? OFFER : FULL);
const currentPrice = (now = Date.now()) => (now < OFFER_END ? OFFER : FULL);

module.exports = { adPrice, currentPrice };
