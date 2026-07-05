// 抓取原站所有頁面：sitemap + 首頁導覽列連結，存 raw HTML、純文字、圖片 URL 清單
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://bbfishes1.wixsite.com/starside';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migration');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getText(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (migration script)' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

function locsOf(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

// 移除 script/style 後取得可見文字（供內容比對與撰寫 Markdown 參考）
function visibleText(html) {
  const stripped = html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, '\n');
  const decoded = stripped
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const seen = new Set();
  return decoded.split('\n').map((l) => l.trim())
    .filter((l) => l.length > 1 && !seen.has(l) && seen.add(l)).join('\n');
}

// Wix CDN 圖片 → 原始檔 URL（去掉 /v1/fill/... 裁切參數）
function imageUrls(html) {
  const urls = [...html.matchAll(/https:\/\/static\.wixstatic\.com\/media\/[^"'\\)\s]+/g)]
    .map((m) => m[0].split('/v1/')[0]);
  return [...new Set(urls)].filter((u) => /\.(jpe?g|png|webp|gif)$/i.test(u));
}

function slugOf(url) {
  const p = decodeURIComponent(new URL(url).pathname).replace(/^\/starside\/?/, '');
  return (p === '' ? 'home' : p).replace(/\//g, '__');
}

const pageUrls = new Set([SITE]);
for (const sm of ['pages-sitemap.xml', 'blog-posts-sitemap.xml', 'blog-categories-sitemap.xml']) {
  try { locsOf(await getText(`${SITE}/${sm}`)).forEach((u) => pageUrls.add(u)); }
  catch (e) { console.warn(`sitemap 失敗（略過）: ${sm}`); }
}
// 首頁導覽列可能有 sitemap 沒列的頁（如 星空山城簡介、星空友善商家）
const homeHtml = await getText(SITE);
[...homeHtml.matchAll(/href="(https:\/\/bbfishes1\.wixsite\.com\/starside\/[^"#?]+)"/g)]
  .map((m) => decodeURIComponent(m[1]).replace(/\/$/, ''))
  .filter((u) => !/\.(xml|jpe?g|png|webp)$/i.test(u))
  .forEach((u) => pageUrls.add(u));

await mkdir(path.join(ROOT, 'raw'), { recursive: true });
await mkdir(path.join(ROOT, 'text'), { recursive: true });

const report = { ok: [], failed: [] };
const images = {};
for (const url of [...pageUrls].sort()) {
  const slug = slugOf(url);
  try {
    const html = await getText(url);
    await writeFile(path.join(ROOT, 'raw', `${slug}.html`), html);
    await writeFile(path.join(ROOT, 'text', `${slug}.txt`), visibleText(html));
    images[slug] = imageUrls(html);
    report.ok.push({ url, slug });
    console.log(`✓ ${slug}`);
  } catch (e) {
    report.failed.push({ url, error: String(e) });
    console.error(`✗ ${url}: ${e}`);
  }
  await sleep(500); // 禮貌性間隔
}
await writeFile(path.join(ROOT, 'pages.json'), JSON.stringify(report, null, 2));
await writeFile(path.join(ROOT, 'images.json'), JSON.stringify(images, null, 2));
console.log(`完成：${report.ok.length} 成功 / ${report.failed.length} 失敗`);
