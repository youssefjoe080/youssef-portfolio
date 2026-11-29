// npm run images
// 1) images/bikes/*.jpg → images/bikes/*.webp (أقصى عرض 800، جودة 78)
// 2) أول صورة لكل بايك → images/bikes/cards/{code}.webp (480×600، جودة 75) للكارت
// 3) images/bikes/index.json = { code: عدد الصور المتسلسلة 1..N } — app.js بيستخدمه عشان يطلب الصور الموجودة بس
// بيتخطى أي ملف الـ webp بتاعه أحدث من الـ jpg (يعني تشغيله تاني سريع).
import sharp from "sharp";
import { readdir, stat, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "images", "bikes");
const cardsDir = path.join(dir, "cards");
await mkdir(cardsDir, { recursive: true });

const fresh = async (src, out) => {
  try { return (await stat(out)).mtimeMs >= (await stat(src)).mtimeMs; } catch { return false; }
};

const files = (await readdir(dir)).filter((f) => /^\d+-\d+\.(jpe?g|png)$/i.test(f));
const byCode = new Map(); // code → Set(n)
let made = 0, skipped = 0, cards = 0;

for (const f of files) {
  const [, code, n] = f.match(/^(\d+)-(\d+)\./);
  if (!byCode.has(code)) byCode.set(code, new Set());
  byCode.get(code).add(+n);
  const src = path.join(dir, f);
  const out = path.join(dir, `${code}-${n}.webp`);
  if (await fresh(src, out)) { skipped++; continue; }
  await sharp(src).rotate().resize({ width: 800, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
  made++;
}

const index = {};
for (const [code, set] of [...byCode].sort((a, b) => a[0] - b[0])) {
  let n = 0; while (set.has(n + 1)) n++;
  if (!n) continue;
  index[code] = n;
  const first = files.find((f) => new RegExp(`^${code}-1\\.(jpe?g|png)$`, "i").test(f));
  const src = path.join(dir, first);
  const out = path.join(cardsDir, `${code}.webp`);
  if (await fresh(src, out)) continue;
  await sharp(src).rotate().resize(480, 600, { fit: "cover", position: "attention" }).webp({ quality: 75 }).toFile(out);
  cards++;
}
await writeFile(path.join(dir, "index.json"), JSON.stringify(index) + "\n");
console.log(`webp: ${made} new, ${skipped} up to date · cards: ${cards} new · index.json: ${Object.keys(index).length} bikes`);
