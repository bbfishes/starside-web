# 星空山城 Wix → Astro 遷移實作計畫

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 將 https://bbfishes1.wixsite.com/starside 的全部內容遷移為 Astro 靜態網站，全新暗空主題設計，部署至 GitHub Pages（`bbfishes/starside-web`）。

**Architecture:** 先用抓取腳本把原站 40 頁的 HTML/文字/圖片存到 `migration/`（不進 git 的工作區），再整理成 Astro Content Collections（tours 11 篇、posts 22 篇的 Markdown）；共用版型與元件產生所有頁面；GitHub Actions 自動建置部署。

**Tech Stack:** Astro 5、@astrojs/sitemap、純 CSS（無框架）、GitHub Actions、GitHub Pages。

**專案根目錄：** `/Users/chenszyuan/Projects/starside-web`（已 git init，內有 docs/）。以下所有指令都在此目錄執行。

**執行環境已確認：** Node v26、npm 11、`gh` 已登入 bbfishes 帳號。

**重要禁令：不得碰 `bbfishes/star-site` repo**（它連著線上 Wix 網站）。

---

### Task 1: Astro 專案腳手架

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `src/pages/index.astro`（暫時版）

- [ ] **Step 1: 建立 Astro 專案（在現有目錄內）**

```bash
cd /Users/chenszyuan/Projects/starside-web
npm create astro@latest . -- --template minimal --no-git --install --yes
```

Expected: 建立 `src/pages/index.astro`、`package.json` 等；已存在的 `docs/` 不受影響。若 CLI 因目錄非空詢問，選擇繼續（docs/ 會保留）。

- [ ] **Step 2: 安裝依賴**

```bash
npm install @astrojs/sitemap
npm install -D linkinator
```

- [ ] **Step 3: 覆寫 `astro.config.mjs`**

```js
// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://bbfishes.github.io',
  base: '/starside-web',
  integrations: [sitemap()],
});
```

- [ ] **Step 4: 覆寫 `.gitignore`**

```
node_modules/
dist/
.astro/
migration/raw/
migration/images-all/
.DS_Store
```

（`migration/text/`、`migration/*.json` 要進 git 留檔，raw HTML 與未篩選圖片太大不進。）

- [ ] **Step 5: 驗證建置**

Run: `npm run build`
Expected: `Complete!`，`dist/` 產生 index.html，零錯誤。

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "chore: Astro 專案腳手架（site/base 設定為 GitHub Pages）"
```

---

### Task 2: 內容抓取腳本

**Files:**
- Create: `scripts/scrape.mjs`
- Create（執行產物）: `migration/pages.json`, `migration/raw/*.html`, `migration/text/*.txt`, `migration/images.json`

- [ ] **Step 1: 寫 `scripts/scrape.mjs`**

```js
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
  .map((m) => decodeURIComponent(m[1]))
  .filter((u) => !/\.(xml|jpg|png)$/.test(u) && !u.includes('/post/') === false || true)
  .forEach((u) => pageUrls.add(u.replace(/\/$/, '')));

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
```

- [ ] **Step 2: 執行抓取**

Run: `node scripts/scrape.mjs`
Expected: 約 40+ 頁全數 `✓`，`完成：N 成功 / 0 失敗`。若有失敗，檢查 `migration/pages.json` 的 `failed` 清單並重跑該頁（重跑整個腳本即可，冪等）。

- [ ] **Step 3: 抽查抓取品質**

Run: `head -30 migration/text/home.txt && ls migration/text | wc -l`
Expected: 首頁文字含「星空山城」「暗空公園」等內容；檔案數 ≥ 40。

- [ ] **Step 4: Commit（不含 raw/）**

```bash
git add scripts/scrape.mjs migration/pages.json migration/images.json migration/text
git commit -m "feat: 原站內容抓取腳本與抓取結果"
```

---

### Task 3: 圖片下載腳本

**Files:**
- Create: `scripts/download-images.mjs`
- Create（執行產物）: `migration/images-all/`（全部原始圖，不進 git）

- [ ] **Step 1: 寫 `scripts/download-images.mjs`**

```js
// 下載 images.json 中所有不重複圖片到 migration/images-all/<mediaId>-<原檔名>
import { mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migration');
const OUT = path.join(ROOT, 'images-all');
await mkdir(OUT, { recursive: true });

const images = JSON.parse(await (await import('node:fs/promises')).readFile(path.join(ROOT, 'images.json'), 'utf8'));
const all = [...new Set(Object.values(images).flat())];
console.log(`共 ${all.length} 張不重複圖片`);

let ok = 0, fail = 0;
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
  } catch (e) { console.error(`✗ ${url}: ${e}`); fail++; }
  await new Promise((r) => setTimeout(r, 200));
}
console.log(`完成：${ok} 成功 / ${fail} 失敗`);
```

- [ ] **Step 2: 執行下載**

Run: `node scripts/download-images.mjs`
Expected: `完成：N 成功 / 0 失敗`。少數 404 可接受（Wix 殘留引用），記下數量。

- [ ] **Step 3: 抽查與 Commit**

```bash
ls migration/images-all | head -5 && du -sh migration/images-all
git add scripts/download-images.mjs && git commit -m "feat: 圖片下載腳本"
```

---

### Task 4: 設計系統（全域 CSS）

**Files:**
- Create: `src/styles/global.css`

- [ ] **Step 1: 寫 `src/styles/global.css`**

```css
/* 星空山城設計 token：暗空主題 */
:root {
  --bg-deep: #0a0f24;        /* 頁面底色：接近無光害夜空 */
  --bg-night: #141b3c;       /* 區塊底色 */
  --bg-card: #f7f8fc;        /* 長文閱讀卡片（淺色高對比） */
  --ink-on-dark: #e8eaf2;
  --ink-muted: #9aa3bf;
  --ink-on-card: #1c2237;
  --gold: #f5c542;           /* 強調色：銀河/日出金 */
  --gold-soft: #e8b93555;
  --line: #2a3358;
  --radius: 12px;
  --maxw: 72rem;
  --font-sans: 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', system-ui, sans-serif;
}
* { box-sizing: border-box; }
html { color-scheme: dark; scroll-behavior: smooth; }
body {
  margin: 0; background: linear-gradient(180deg, var(--bg-deep), #101632 60%, var(--bg-deep));
  color: var(--ink-on-dark); font-family: var(--font-sans); line-height: 1.75;
}
a { color: var(--gold); text-decoration: none; }
a:hover { text-decoration: underline; }
img { max-width: 100%; height: auto; display: block; }
h1, h2, h3 { line-height: 1.3; font-weight: 700; }
h1 { font-size: clamp(1.75rem, 4vw, 2.5rem); }
h2 { font-size: clamp(1.35rem, 3vw, 1.75rem); color: var(--gold); }
.container { max-width: var(--maxw); margin-inline: auto; padding-inline: 1rem; }
.card {
  background: var(--bg-card); color: var(--ink-on-card);
  border-radius: var(--radius); padding: 1.5rem;
}
.card a { color: #8a6d00; }
.grid { display: grid; gap: 1.25rem; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); }
.btn {
  display: inline-block; background: var(--gold); color: #1c2237;
  padding: 0.6rem 1.4rem; border-radius: 999px; font-weight: 700;
}
.btn:hover { text-decoration: none; filter: brightness(1.08); }
:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
```

- [ ] **Step 2: Commit**

```bash
git add src/styles/global.css && git commit -m "feat: 暗空主題設計 token 與全域樣式"
```

---

### Task 5: 內容集合設定與 URL helper

**Files:**
- Create: `src/content.config.ts`
- Create: `src/lib/url.ts`
- Create: `src/lib/nav.ts`

- [ ] **Step 1: 寫 `src/content.config.ts`**

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const tours = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/tours' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      order: z.number(), // 列表排序
      category: z.enum(['stargazing', 'nature', 'culture']),
      price: z.string().optional(),      // 例 "NTD 750 / 人"
      duration: z.string().optional(),   // 例 "19:00–21:00"
      cover: image(),
      summary: z.string(),
    }),
});

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      author: z.string().optional(),
      date: z.coerce.date(),
      cover: image().optional(),
      summary: z.string().optional(),
    }),
});

export const collections = { tours, posts };
```

- [ ] **Step 2: 寫 `src/lib/url.ts`**（GitHub Pages base path 統一處理，全站內部連結一律經過它）

```ts
/** 內部連結加上 base 前綴。傳入以 / 開頭的路徑，例：url('/tours/') */
export function url(p: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${p}`;
}
```

- [ ] **Step 3: 寫 `src/lib/nav.ts`**

```ts
export const NAV = [
  { label: '星空山城簡介', href: '/about/' },
  { label: '觀星行程', href: '/tours/' },
  { label: '旅遊地圖', href: '/map/' },
  { label: '更多在地', href: '/local/' },
  { label: '天文專文', href: '/blog/' },
  { label: '星空友善商家', href: '/shops/' },
  { label: '預約資訊', href: '/booking/' },
] as const;

export const CONTACT = {
  org: '清境永續發展協會',
  address: '台灣南投縣仁愛鄉',
  tel: '049-2801366',
  mobile: '0979-917817',
  hours: '10:00–17:00',
  // Facebook/Instagram 實際網址：從 migration/raw/home.html 的 <a href> 取得後填入
  facebook: '',
  instagram: '',
};

export const FRIEND_LINKS = [
  // 名稱與網址從 migration/raw/home.html 頁尾區塊取得後填入，
  // 應含：台灣星空守護聯盟、全國大學天文社聯盟、技安的星空、
  // 王老師科學教育工作室-滬尾天文台、清境合歡日与夜
] as { label: string; href: string }[];
```

- [ ] **Step 4: 從 `migration/raw/home.html` 找出 Facebook、Instagram 與五個友站的實際網址，填入 `CONTACT` 與 `FRIEND_LINKS`**

Run: `grep -o 'href="https://[^"]*facebook[^"]*"' migration/raw/home.html | head -3`（Instagram、友站同法）
Expected: `nav.ts` 中不留空字串；找不到的連結項目直接刪除該欄位並記入遷移報告。

- [ ] **Step 5: Commit**

```bash
git add src/content.config.ts src/lib && git commit -m "feat: 內容集合 schema、URL helper 與導覽/聯絡資料"
```

---

### Task 6: 共用元件與基礎版型

**Files:**
- Create: `src/components/BaseHead.astro`
- Create: `src/components/Navbar.astro`
- Create: `src/components/Footer.astro`
- Create: `src/layouts/BaseLayout.astro`

- [ ] **Step 1: 寫 `src/components/BaseHead.astro`**

```astro
---
interface Props { title: string; description: string; ogImage?: string }
const { title, description, ogImage } = Astro.props;
const canonical = new URL(Astro.url.pathname, Astro.site);
---
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{title} | 星空山城 The Star Village</title>
<meta name="description" content={description} />
<link rel="canonical" href={canonical} />
<meta property="og:title" content={title} />
<meta property="og:description" content={description} />
<meta property="og:type" content="website" />
{ogImage && <meta property="og:image" content={new URL(ogImage, Astro.site)} />}
<link rel="sitemap" href={`${import.meta.env.BASE_URL.replace(/\/$/, '')}/sitemap-index.xml`} />
```

- [ ] **Step 2: 寫 `src/components/Navbar.astro`**（手機漢堡選單用純 CSS checkbox 實作，零 JS、鍵盤可操作）

```astro
---
import { NAV } from '../lib/nav';
import { url } from '../lib/url';
const current = Astro.url.pathname;
---
<header class="site-header">
  <nav class="container nav" aria-label="主選單">
    <a class="brand" href={url('/')}>星空山城</a>
    <input type="checkbox" id="nav-toggle" class="nav-toggle" aria-hidden="true" />
    <label for="nav-toggle" class="nav-burger" tabindex="0" role="button"
      aria-label="開關選單" onkeydown="if(event.key==='Enter'||event.key===' '){this.click();event.preventDefault()}">☰</label>
    <ul class="nav-list">
      {NAV.map((item) => (
        <li><a href={url(item.href)} aria-current={current === url(item.href) ? 'page' : undefined}>{item.label}</a></li>
      ))}
    </ul>
  </nav>
</header>
<style>
  .site-header { position: sticky; top: 0; z-index: 10; background: #0a0f24ee; backdrop-filter: blur(6px); border-bottom: 1px solid var(--line); }
  .nav { display: flex; align-items: center; gap: 1rem; padding-block: 0.75rem; flex-wrap: wrap; }
  .brand { font-size: 1.25rem; font-weight: 800; color: var(--ink-on-dark); }
  .nav-list { display: flex; gap: 1rem; list-style: none; margin: 0; padding: 0; margin-left: auto; flex-wrap: wrap; }
  .nav-list a { color: var(--ink-on-dark); }
  .nav-list a[aria-current='page'] { color: var(--gold); font-weight: 700; }
  .nav-toggle, .nav-burger { display: none; }
  @media (max-width: 52rem) {
    .nav-burger { display: block; margin-left: auto; cursor: pointer; font-size: 1.5rem; }
    .nav-list { display: none; width: 100%; flex-direction: column; gap: 0.25rem; padding-block: 0.5rem; }
    .nav-toggle:checked ~ .nav-list { display: flex; }
  }
</style>
```

- [ ] **Step 3: 寫 `src/components/Footer.astro`**

```astro
---
import { CONTACT, FRIEND_LINKS } from '../lib/nav';
---
<footer class="site-footer">
  <div class="container cols">
    <section>
      <h2>聯絡我們</h2>
      <p>{CONTACT.org}<br />{CONTACT.address}</p>
      <p>電話 {CONTACT.tel}<br />手機 {CONTACT.mobile}<br />時間 {CONTACT.hours}</p>
      {CONTACT.facebook && <a href={CONTACT.facebook}>Facebook</a>}
      {CONTACT.instagram && <a href={CONTACT.instagram}>Instagram</a>}
    </section>
    <section>
      <h2>更多星空夥伴</h2>
      <ul>{FRIEND_LINKS.map((l) => <li><a href={l.href} rel="external">{l.label}</a></li>)}</ul>
    </section>
  </div>
  <p class="container legal">© {new Date().getFullYear()} {CONTACT.org}</p>
</footer>
<style>
  .site-footer { border-top: 1px solid var(--line); margin-top: 4rem; padding-block: 2rem; background: var(--bg-night); }
  .cols { display: grid; gap: 2rem; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); }
  .site-footer h2 { font-size: 1.1rem; }
  .site-footer ul { list-style: none; padding: 0; }
  .legal { color: var(--ink-muted); font-size: 0.85rem; margin-top: 2rem; }
</style>
```

- [ ] **Step 4: 寫 `src/layouts/BaseLayout.astro`**

```astro
---
import BaseHead from '../components/BaseHead.astro';
import Navbar from '../components/Navbar.astro';
import Footer from '../components/Footer.astro';
import '../styles/global.css';
interface Props { title: string; description: string; ogImage?: string }
---
<!doctype html>
<html lang="zh-Hant-TW">
  <head><BaseHead {...Astro.props} /></head>
  <body>
    <Navbar />
    <main class="container"><slot /></main>
    <Footer />
  </body>
</html>
```

- [ ] **Step 5: 用暫時首頁驗證版型**——覆寫 `src/pages/index.astro`：

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="首頁" description="清境合歡山國際暗空公園觀星旅遊">
  <h1>星空山城</h1>
</BaseLayout>
```

Run: `npm run build`
Expected: 建置成功。再 `npm run dev` 開 http://localhost:4321/starside-web/ 目視確認導覽列/頁尾正常、手機寬度（縮窗）漢堡選單可展開。

- [ ] **Step 6: Commit**

```bash
git add src && git commit -m "feat: BaseLayout 與導覽列/頁尾元件"
```

---

### Task 7: 行程內容檔（11 個 Markdown + 圖片歸位）

**Files:**
- Create: `src/content/tours/*.md`（11 檔，slug 見下表）
- Create: `src/assets/images/tours/<slug>/`（每行程封面與內文圖）

**slug 對照表（沿用原站英文網址）：**

| 原站頁面 | slug | category | order |
|---|---|---|---|
| 觀星行程（鳶峰觀星，`stargazingjourney`） | `stargazing-journey` | stargazing | 1 |
| 合歡山觀日出 | `sunrise-tour` | stargazing | 2 |
| 合歡山半日遊 | `half-day-tour` | nature | 3 |
| 合歡山賞雪行 | `snow-tour` | nature | 4 |
| 合歡山賞花遊 | `flower-tour` | nature | 5 |
| 奧萬大森林浴 | `aowanda-forest` | nature | 6 |
| 廬山溫泉泡湯 | `lushan-hotspring` | nature | 7 |
| 賽德克族文化及生態之旅 | `seediq-tour` | culture | 8 |
| 泰雅族紅香部落之旅 | `atayal-hongxiang` | culture | 9 |
| 雲南擺夷族舂辣椒DIY體驗 | `daiyi-chili-diy` | culture | 10 |
| 茗家茶園採茶體驗 | `handmade-tea` | culture | 11 |

- [ ] **Step 1: 逐一撰寫 11 個行程 Markdown**

每個行程：讀 `migration/text/<原slug>.txt`（必要時對照 `migration/raw/<原slug>.html` 確認段落結構），把文字整理成 Markdown。格式範例（`src/content/tours/stargazing-journey.md`，實際文字以抓取內容為準）：

```markdown
---
title: 鳶峰觀星（星空巴士）
order: 1
category: stargazing
price: NTD 750 / 人
duration: 19:00–21:00（夏季往後延一小時）
cover: ../../assets/images/tours/stargazing-journey/cover.jpg
summary: 接駁至鳶峰觀測點，由觀星老師解說星象與星座，體驗全台第一座國際暗空公園的星海。
---

## 行程資訊

- 19:00–20:00 接駁至鳶峰觀測點，車上有語音導覽進行初步解說
- 20:00–21:00 由觀星老師解說星象及認識星座
- 返程至民宿

## 費用與預約

- 行程費用 NTD 750，採事前預約
- 人數不限，四人以上成行
- 清境民宿接送

（內文其餘段落照原站文字補齊）
```

圖片：從 `migration/images.json` 找該頁 slug 的圖片清單，到 `migration/images-all/` 把對應檔案複製到 `src/assets/images/tours/<slug>/`，主視覺命名 `cover.jpg`（副檔名依實際檔案），內文圖依序 `01.jpg`、`02.jpg`…並在 Markdown 內文以 `![圖片說明](../../assets/images/tours/<slug>/01.jpg)` 引用。跳過寬或高小於 300px 的小圖（icon 類，用 `sips -g pixelWidth -g pixelHeight <file>` 檢查）。

**驗收標準（每一篇都要核對）：** 與 `migration/text/` 原文比對，行程介紹、時間表、費用、注意事項的每個資訊點都出現在 Markdown 中；文字不可自行改寫語意（排版可調整）。

- [ ] **Step 2: 建置驗證 schema**

Run: `npm run build`
Expected: 成功。若 frontmatter 缺欄位，Astro 會報 zod 錯誤指出哪一檔。

- [ ] **Step 3: Commit**

```bash
git add src/content/tours src/assets/images/tours
git commit -m "content: 11 個行程頁內容遷移"
```

---

### Task 8: 行程列表頁與行程內頁

**Files:**
- Create: `src/pages/tours/index.astro`
- Create: `src/pages/tours/[slug].astro`
- Create: `src/components/TourCard.astro`

- [ ] **Step 1: 寫 `src/components/TourCard.astro`**

```astro
---
import { Image } from 'astro:assets';
import { url } from '../lib/url';
import type { CollectionEntry } from 'astro:content';
interface Props { tour: CollectionEntry<'tours'> }
const { tour } = Astro.props;
---
<a class="tour-card" href={url(`/tours/${tour.id}/`)}>
  <Image src={tour.data.cover} alt={tour.data.title} width={480} height={320} />
  <div class="body">
    <h3>{tour.data.title}</h3>
    <p>{tour.data.summary}</p>
    {tour.data.price && <p class="price">{tour.data.price}</p>}
  </div>
</a>
<style>
  .tour-card { display: block; background: var(--bg-night); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; color: var(--ink-on-dark); }
  .tour-card:hover { text-decoration: none; border-color: var(--gold); }
  .tour-card img { aspect-ratio: 3/2; object-fit: cover; width: 100%; }
  .body { padding: 1rem; }
  .body h3 { margin: 0 0 0.5rem; }
  .body p { margin: 0; color: var(--ink-muted); font-size: 0.95rem; }
  .price { color: var(--gold) !important; font-weight: 700; margin-top: 0.5rem !important; }
</style>
```

- [ ] **Step 2: 寫 `src/pages/tours/index.astro`**

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
import TourCard from '../../components/TourCard.astro';
import { getCollection } from 'astro:content';
const tours = (await getCollection('tours')).sort((a, b) => a.data.order - b.data.order);
const groups = [
  { key: 'stargazing', label: '觀星行程' },
  { key: 'nature', label: '山林與溫泉' },
  { key: 'culture', label: '部落文化體驗' },
] as const;
---
<BaseLayout title="觀星行程" description="鳶峰觀星、合歡山日出、部落文化體驗——星空山城全部遊程一覽。">
  <h1>觀星行程與在地體驗</h1>
  {groups.map((g) => (
    <section>
      <h2>{g.label}</h2>
      <div class="grid">
        {tours.filter((t) => t.data.category === g.key).map((t) => <TourCard tour={t} />)}
      </div>
    </section>
  ))}
</BaseLayout>
```

- [ ] **Step 3: 寫 `src/pages/tours/[slug].astro`**

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
import { Image } from 'astro:assets';
import { getCollection, render } from 'astro:content';
import { url } from '../../lib/url';

export async function getStaticPaths() {
  const tours = await getCollection('tours');
  return tours.map((tour) => ({ params: { slug: tour.id }, props: { tour } }));
}
const { tour } = Astro.props;
const { Content } = await render(tour);
---
<BaseLayout title={tour.data.title} description={tour.data.summary}>
  <article>
    <h1>{tour.data.title}</h1>
    <Image src={tour.data.cover} alt={tour.data.title} width={1200} height={675} class="hero" />
    <dl class="facts">
      {tour.data.price && <><dt>費用</dt><dd>{tour.data.price}</dd></>}
      {tour.data.duration && <><dt>時間</dt><dd>{tour.data.duration}</dd></>}
    </dl>
    <div class="card prose"><Content /></div>
    <p><a class="btn" href={url('/booking/')}>預約資訊</a></p>
  </article>
</BaseLayout>
<style>
  .hero { border-radius: var(--radius); margin-block: 1rem; }
  .facts { display: flex; gap: 2rem; flex-wrap: wrap; }
  .facts dt { color: var(--ink-muted); font-size: 0.85rem; }
  .facts dd { margin: 0; color: var(--gold); font-weight: 700; }
  .prose { margin-block: 1.5rem; }
</style>
```

- [ ] **Step 4: 建置並抽查**

Run: `npm run build && ls dist/tours`
Expected: 建置成功，`dist/tours/` 內有 11 個行程目錄 + index.html。`npm run dev` 目視抽查 2 個行程頁圖文正常。

- [ ] **Step 5: Commit**

```bash
git add src && git commit -m "feat: 行程列表與行程內頁"
```

---

### Task 9: 天文專文內容檔（22 篇 Markdown）

**Files:**
- Create: `src/content/posts/*.md`
- Create: `src/assets/images/posts/<slug>/`

**slug 對照表（原站 `/post/` 中文網址 → 新 slug）：**

| 原站文章 | 新 slug |
|---|---|
| 南投仁愛鄉合歡山國際暗空公園 | `hehuanshan-dark-sky-park` |
| 天文新手如何踏入觀星的領域 | `stargazing-for-beginners` |
| 諾貝爾獎幕後：重力波的百年追尋 | `gravitational-waves` |
| 觀星園星空直播站的故事（吳雪瑞） | `star-live-station-story` |
| 1I/C 2021 A1 倫納德彗星 | `comet-leonard` |
| 讓我們一起去看星（阮驛琇） | `lets-go-stargazing` |
| 星空拍攝技巧（黃以新） | `astrophotography-basics` |
| 月全食-月掩天王星（本篇＋-1、-2、copy-of 共 4 個網址） | `lunar-eclipse-uranus`（見 Step 1 重複判定） |
| 合歡山武嶺路燈拆除與光害防制 | `wuling-light-pollution` |
| 人類探尋黑洞的漫漫長路（上） | `black-hole-quest-1` |
| 人類探尋黑洞的漫漫長路（下） | `black-hole-quest-2` |
| 鳶峰觀星（呂其潤老師） | `yuanfeng-stargazing-notes` |
| 專業拍攝星空技巧（張泳達） | `astrophotography-pro` |
| 星際天體 Oumuamua | `oumuamua` |
| 尋星啟事：第九行星 | `planet-nine` |
| 新住民眼中的觀星園 | `stargazing-garden-new-residents` |
| 天球儀對初學觀星的幫助（阿光老師） | `celestial-globe` |
| 【抬頭望星空】劉志安-太空接力 | `space-relay-liu-chih-an` |

- [ ] **Step 1: 重複文章判定**

原站有 4 個「月全食-月掩天王星」網址與 2 個「觀星園星空直播站」網址。對每組：

Run: `for f in migration/text/post__月全食*.txt migration/text/post__copy-of-月全食*.txt; do echo "== $f"; wc -l "$f"; head -5 "$f"; done`

內容實質相同（僅網址不同）→ 只遷移一篇；內容不同（如系列報導）→ 各自成篇，slug 加 `-1`/`-2` 後綴。把判定結果記錄到 `migration/dedup-report.md`（哪些網址合併成哪個 slug）。**最終篇數 = 22 − 合併掉的篇數，記為 N，後續 Task 12 的數量檢查用這個 N。**

- [ ] **Step 2: 逐篇撰寫 Markdown**

每篇格式（frontmatter 的 date 從原站文章頁取得，找不到就用 sitemap lastmod；author 從內文署名取得，沒有則省略）：

```markdown
---
title: 南投仁愛鄉合歡山國際暗空公園
author: （依原文署名）
date: 2023-03-25
cover: ../../assets/images/posts/hehuanshan-dark-sky-park/cover.jpg
summary: （取原文第一段或撰寫 60 字內摘要）
---

（原文全文，段落照抄、不改寫；小標題用 ##；內文圖片用
![說明](../../assets/images/posts/<slug>/01.jpg) 引用）
```

圖片處理同 Task 7（從 `migration/images.json` 對應、複製、跳過小圖；無圖的文章省略 cover 欄位）。

**驗收標準：** 每篇與 `migration/text/post__*.txt` 比對，正文段落無遺漏、署名與日期正確。

- [ ] **Step 3: 建置驗證**

Run: `npm run build`
Expected: 成功，zod schema 全數通過。

- [ ] **Step 4: Commit**

```bash
git add src/content/posts src/assets/images/posts migration/dedup-report.md
git commit -m "content: 天文專文全數遷移（含重複網址合併報告）"
```

---

### Task 10: 部落格列表與文章頁

**Files:**
- Create: `src/pages/blog/index.astro`
- Create: `src/pages/blog/[slug].astro`

- [ ] **Step 1: 寫 `src/pages/blog/index.astro`**

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
import { Image } from 'astro:assets';
import { getCollection } from 'astro:content';
import { url } from '../../lib/url';
const posts = (await getCollection('posts')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
---
<BaseLayout title="天文專文" description="觀星知識、星空攝影技巧與在地星空故事。">
  <h1>天文專文</h1>
  <div class="grid">
    {posts.map((p) => (
      <a class="post-card" href={url(`/blog/${p.id}/`)}>
        {p.data.cover && <Image src={p.data.cover} alt="" width={480} height={270} />}
        <div class="body">
          <h3>{p.data.title}</h3>
          <p>{p.data.date.toLocaleDateString('zh-TW')}{p.data.author && `｜${p.data.author}`}</p>
        </div>
      </a>
    ))}
  </div>
</BaseLayout>
<style>
  .post-card { display: block; background: var(--bg-night); border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; color: var(--ink-on-dark); }
  .post-card:hover { border-color: var(--gold); text-decoration: none; }
  .post-card img { aspect-ratio: 16/9; object-fit: cover; width: 100%; }
  .body { padding: 1rem; }
  .body p { color: var(--ink-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
</style>
```

- [ ] **Step 2: 寫 `src/pages/blog/[slug].astro`**（含 Article JSON-LD）

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
import { getCollection, render } from 'astro:content';

export async function getStaticPaths() {
  const posts = await getCollection('posts');
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}
const { post } = Astro.props;
const { Content } = await render(post);
const ld = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: post.data.title,
  datePublished: post.data.date.toISOString(),
  author: post.data.author ? { '@type': 'Person', name: post.data.author } : undefined,
});
---
<BaseLayout title={post.data.title} description={post.data.summary ?? post.data.title}>
  <script type="application/ld+json" set:html={ld} />
  <article class="card prose">
    <h1>{post.data.title}</h1>
    <p class="meta">{post.data.date.toLocaleDateString('zh-TW')}{post.data.author && `｜${post.data.author}`}</p>
    <Content />
  </article>
</BaseLayout>
<style>
  .prose { margin-top: 1.5rem; max-width: 46rem; margin-inline: auto; }
  .prose :global(img) { border-radius: 8px; }
  .meta { color: #6b7280; font-size: 0.9rem; }
</style>
```

- [ ] **Step 3: 建置並抽查**

Run: `npm run build && ls dist/blog | wc -l`
Expected: 成功；`dist/blog` 目錄數 = N + 1（文章數 + index.html）。dev server 抽查 2 篇文章圖文正常、長文在淺色卡片上可讀。

- [ ] **Step 4: Commit**

```bash
git add src/pages/blog && git commit -m "feat: 天文專文列表與文章頁（含 JSON-LD）"
```

---

### Task 11: 首頁與靜態頁

**Files:**
- Modify: `src/pages/index.astro`（正式版首頁）
- Create: `src/pages/about.astro`（星空山城簡介）
- Create: `src/pages/map.astro`（旅遊地圖）
- Create: `src/pages/local.astro`（更多在地）
- Create: `src/pages/shops.astro`（星空友善商家）
- Create: `src/pages/booking.astro`（預約資訊）
- Create: `src/pages/404.astro`
- Create: `src/data/shops.json`
- Create: `src/assets/images/pages/`（首頁 hero、各靜態頁圖片）

- [ ] **Step 1: 正式版 `src/pages/index.astro`**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import TourCard from '../components/TourCard.astro';
import { Image } from 'astro:assets';
import { getCollection } from 'astro:content';
import { url } from '../lib/url';
import hero from '../assets/images/pages/hero.jpg';
const tours = (await getCollection('tours')).sort((a, b) => a.data.order - b.data.order).slice(0, 3);
const posts = (await getCollection('posts')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf()).slice(0, 3);
---
<BaseLayout
  title="首頁"
  description="到台灣第一座國際認證暗空公園，體驗星海壯闊——清境、合歡山觀星旅遊與部落文化體驗。"
>
  <section class="hero">
    <Image src={hero} alt="合歡山暗空公園星空" width={1600} height={900} loading="eager" />
    <div class="hero-text">
      <h1>到台灣第一座國際認證暗空公園<br />體驗星海壯闊</h1>
      <a class="btn" href={url('/tours/')}>探索遊程</a>
    </div>
  </section>
  <section>
    <h2>關於暗空公園</h2>
    <p>（首兩段簡介文字取自 migration/text/home.txt：「歷經八年的努力…」與「星空山城串連…」兩段全文照抄）</p>
    <p><a href={url('/about/')}>認識星空山城 →</a></p>
  </section>
  <section>
    <h2>精選遊程</h2>
    <div class="grid">{tours.map((t) => <TourCard tour={t} />)}</div>
  </section>
  <section>
    <h2>最新天文專文</h2>
    <ul>{posts.map((p) => <li><a href={url(`/blog/${p.id}/`)}>{p.data.title}</a></li>)}</ul>
  </section>
</BaseLayout>
<style>
  .hero { position: relative; margin-top: 1rem; border-radius: var(--radius); overflow: hidden; }
  .hero img { width: 100%; aspect-ratio: 16/8; object-fit: cover; }
  .hero-text { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; background: #0a0f2488; padding: 1rem; }
  section { margin-block: 3rem; }
</style>
```

hero 圖：從 `migration/images-all/` 挑首頁主視覺（對照 `migration/images.json` 的 `home` 清單第一批大圖），存為 `src/assets/images/pages/hero.jpg`。

- [ ] **Step 2: 靜態頁（about / map / local / shops / booking）**

共通模式——以 `about.astro` 為例，其餘四頁同結構、各自帶入抓取內容：

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="星空山城簡介" description="（取該頁第一段文字作為 description）">
  <h1>星空山城簡介</h1>
  <div class="card prose">
    （migration/text/ 對應頁全文，段落照抄；圖片自 migration/images-all/
    複製到 src/assets/images/pages/ 後以 <Image> 引用）
  </div>
</BaseLayout>
```

各頁內容來源與注意事項：

| 頁面 | 內容來源（migration/text/） | 注意 |
|---|---|---|
| `about.astro` | 檢視 `adaywith.txt` 與 `home.txt`——「星空山城簡介」在原站導覽列的實際目標頁由 `migration/raw/home.html` 的 nav href 確認 | `/adaywith` 若為空頁或測試頁，不遷移並記入報告 |
| `map.astro` | `map.txt`（`副本-旅遊地圖` 確認為重複後丟棄） | 地圖若是圖片就遷圖；若是內嵌 Google Maps，改用 `<iframe>` 嵌入相同座標 |
| `local.astro` | `moreaboutqingjing.txt` | 一頁三區塊：重要慶典、群山絕景、在地食趣，各用 `<h2>` |
| `shops.astro` | 星空友善商家頁（從 nav href 確認原站網址） | 商家清單整理成 `src/data/shops.json`：`[{ "name": "", "description": "", "image": "" }]`，頁面 import 後 map 渲染 |
| `booking.astro` | `featureditinerarybooking.txt` | 移除線上預約表單，保留費用/成行條件說明，聯絡方式（電話/手機/FB）做成明顯的行動按鈕；原「感謝頁面」「結帳」不遷移 |

**驗收標準：** 每頁與原站文字逐段比對無遺漏；原站表單/會員/購物元素一律不出現。

- [ ] **Step 3: 寫 `src/pages/404.astro`**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import { url } from '../lib/url';
---
<BaseLayout title="找不到頁面" description="頁面不存在">
  <h1>迷路了嗎？</h1>
  <p>這裡沒有這顆星。<a href={url('/')}>回到首頁</a></p>
</BaseLayout>
```

- [ ] **Step 4: 建置與目視檢查**

Run: `npm run build && npm run dev`
Expected: 建置成功；逐頁目視（桌面 + 縮到 375px 寬）：首頁、about、map、local、shops、booking 圖文正常。

- [ ] **Step 5: Commit**

```bash
git add src && git commit -m "feat: 首頁與全部靜態頁"
```

---

### Task 12: 驗證腳本（內容數量 + 壞連結）

**Files:**
- Create: `scripts/check-content.mjs`
- Modify: `package.json`（加 scripts）
- Create: `public/robots.txt`

- [ ] **Step 1: 寫 `scripts/check-content.mjs`**

```js
// 建置前內容完整性檢查：數量與必要頁面
import { readdir } from 'node:fs/promises';

const EXPECTED_TOURS = 11;
const EXPECTED_POSTS = 22; // ← Task 9 Step 1 判定重複後，改成實際篇數 N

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
```

- [ ] **Step 2: 執行（先看它抓出問題再確認通過）**

Run: `node scripts/check-content.mjs`
Expected: 若 Task 9 的 N ≠ 22 會先 `✗ 文章數`——把 `EXPECTED_POSTS` 改為 N 後重跑，全部 `✓`、exit 0。

- [ ] **Step 3: 在 `package.json` 的 scripts 加入檢查與連結掃描**

```json
"check": "node scripts/check-content.mjs",
"linkcheck": "npm run build && npx linkinator ./dist --recurse --silent"
```

Run: `npm run check && npm run linkcheck`
Expected: check 全過；linkinator 零壞連結（對外部連結逾時可重跑確認）。

- [ ] **Step 4: 寫 `public/robots.txt`**

```
User-agent: *
Allow: /
Sitemap: https://bbfishes.github.io/starside-web/sitemap-index.xml
```

- [ ] **Step 5: Commit**

```bash
git add scripts/check-content.mjs package.json public/robots.txt
git commit -m "test: 內容完整性檢查與壞連結掃描"
```

---

### Task 13: GitHub repo 與自動部署

**Files:**
- Create: `.github/workflows/deploy.yml`
- Create: `README.md`

- [ ] **Step 1: 寫 `.github/workflows/deploy.yml`**

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: withastro/action@v3
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: 寫 `README.md`**

```markdown
# 星空山城 The Star Village

清境／合歡山國際暗空公園觀星旅遊網站。Astro 靜態網站，部署於 GitHub Pages。

- 線上網址：https://bbfishes.github.io/starside-web/
- 新增天文專文：在 `src/content/posts/` 新增 `<slug>.md`（frontmatter 需含
  title、date；圖片放 `src/assets/images/posts/<slug>/`），push 到 main 即自動上線
- 修改行程：編輯 `src/content/tours/*.md`
- 本地預覽：`npm install && npm run dev`
- 上線前檢查：`npm run check && npm run linkcheck`

由 Wix 網站（bbfishes1.wixsite.com/starside）遷移而來，遷移紀錄見
`docs/superpowers/` 與 `migration/`。
```

- [ ] **Step 3: 建 repo 並推上去**

GitHub Pages 免費方案要求 **public repo**（網站內容本來就是公開的）：

```bash
git add -A && git commit -m "ci: GitHub Pages 自動部署"
git branch -M main
gh repo create bbfishes/starside-web --public --source=. --push
```

Expected: repo 建立、main 推上去、Actions 自動開跑。

- [ ] **Step 4: 啟用 GitHub Pages（workflow 模式）並確認部署**

```bash
gh api repos/bbfishes/starside-web/pages -X POST -f build_type=workflow 2>/dev/null || gh api repos/bbfishes/starside-web/pages -X PUT -f build_type=workflow
gh run watch --repo bbfishes/starside-web --exit-status
```

Expected: workflow 綠燈。`curl -sL -o /dev/null -w "%{http_code}" https://bbfishes.github.io/starside-web/` 回 `200`。

---

### Task 14: 上線驗證與遷移報告

**Files:**
- Create: `docs/superpowers/migration-report.md`

- [ ] **Step 1: 線上逐頁抽驗**

用瀏覽器開 `https://bbfishes.github.io/starside-web/`，檢查：首頁、任 3 個行程頁、任 3 篇文章、about/map/local/shops/booking、404 頁（隨便打錯網址）。手機寬度再過一輪。導覽列每個連結都點一次（確認 base path 沒漏）。

- [ ] **Step 2: Lighthouse**

Chrome DevTools → Lighthouse → 對線上首頁與一篇文章頁跑 Performance/SEO/Accessibility。
Expected: 三項 ≥ 90。未達標時優先檢查：hero 圖是否過大（用 `width` 限制）、缺 alt、色彩對比。修正後 commit + push 重測。

- [ ] **Step 3: 寫 `docs/superpowers/migration-report.md`**

內容必含：
- 頁面對照表：原站每個 URL → 新站 URL 或「不遷移（原因）」，逐列列出（依 `migration/pages.json`）
- 重複文章合併結果（引用 `migration/dedup-report.md`）
- `/adaywith` 等不明頁的歸類結果
- 圖片下載失敗清單（若有）
- Lighthouse 三項分數
- 已知未做事項：GA4 未安裝（待業主提供 GA4 ID 或決定不裝）、自訂網域未綁定

- [ ] **Step 4: 最終 commit**

```bash
git add docs/superpowers/migration-report.md
git commit -m "docs: 遷移驗收報告" && git push
```

---

## Self-Review 紀錄

- **Spec 覆蓋**：頁面地圖（Task 7/8/9/10/11）、內容遷移與驗收（Task 2/3/7/9、報告 Task 14）、技術架構（Task 1/5/6）、視覺（Task 4）、部署（Task 13）、最佳化六項（圖片=astro:assets、SEO=BaseHead+sitemap+JSON-LD+robots、UA 移除=不安裝任何追蹤碼、無障礙=nav aria/focus/alt）、錯誤處理（抓取失敗清單、404、建置失敗不發佈為 Actions 天然行為）、測試（check/linkcheck/Lighthouse）——全數有對應任務。
- **GA4**：spec 說實作時再確認，計畫定為「預設不裝、列入報告待業主決定」，因為裝 GA4 需要業主自己的 GA4 資源 ID。
- **型別一致性**：`tour.id`/`post.id` 為 Astro 5 glob loader 的 id（= 檔名去副檔名），路由與卡片連結一致使用；`url()` helper 全站統一。
- **既知風險**：Wix SSR HTML 結構複雜，`visibleText()` 的文字順序可能與視覺順序略有出入——所以每個內容任務都要求對照 `raw/*.html` 與線上頁面驗收，不可只信 text 檔。
