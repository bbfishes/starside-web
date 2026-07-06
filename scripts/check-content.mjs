// 建置前內容完整性檢查：數量與必要頁面
import { readdir } from 'node:fs/promises';

const EXPECTED_TOURS = 11;
const EXPECTED_POSTS = 21; // 22 個原 URL 去重後 N=21（見 migration/dedup-report.md）

const tours = (await readdir('src/content/tours')).filter((f) => f.endsWith('.md'));
const posts = (await readdir('src/content/posts')).filter((f) => f.endsWith('.md'));
const pages = await readdir('src/pages');
const required = ['index.astro', 'about.astro', 'map.astro', 'local.astro', 'shops.astro', 'booking.astro', '404.astro'];

let failed = false;
function check(label, actual, expected) {
  const ok = actual === expected;
  console.log(`${ok ? '✓' : '✗'} ${label}: ${actual} (預期 ${expected})`);
  if (!ok) failed = true;
}
check('行程數', tours.length, EXPECTED_TOURS);
check('文章數', posts.length, EXPECTED_POSTS);
for (const p of required) {
  const ok = pages.includes(p);
  console.log(`${ok ? '✓' : '✗'} 頁面存在: ${p}`);
  if (!ok) failed = true;
}
process.exit(failed ? 1 : 0);
