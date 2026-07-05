// 下載 images.json 中所有不重複圖片到 migration/images-all/<mediaId 檔名>
import { mkdir, writeFile, stat, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migration');
const OUT = path.join(ROOT, 'images-all');
await mkdir(OUT, { recursive: true });

const images = JSON.parse(await readFile(path.join(ROOT, 'images.json'), 'utf8'));
const all = [...new Set(Object.values(images).flat())];
console.log(`共 ${all.length} 張不重複圖片`);

let ok = 0, fail = 0;
const failures = [];
for (const url of all) {
  // https://static.wixstatic.com/media/<id>~mv2.jpg → 檔名 <id>~mv2.jpg
  const name = url.split('/media/')[1].replace(/[^\w.~-]/g, '_');
  const dest = path.join(OUT, name);
  try {
    if (await stat(dest).catch(() => null)) { ok++; continue; } // 已下載
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    await writeFile(dest, Buffer.from(await res.arrayBuffer()));
    ok++;
  } catch (e) { console.error(`✗ ${url}: ${e}`); fail++; failures.push({ url, error: String(e) }); }
  await new Promise((r) => setTimeout(r, 200));
}
await writeFile(path.join(ROOT, 'image-failures.json'), JSON.stringify(failures, null, 2));
console.log(`完成：${ok} 成功 / ${fail} 失敗`);
