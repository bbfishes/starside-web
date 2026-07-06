# 星空山城 The Star Village

清境／合歡山國際暗空公園觀星旅遊網站。Astro 靜態網站，部署於 GitHub Pages。

- 線上網址：https://bbfishes.github.io/starside-web/
- 由 Wix 網站（bbfishes1.wixsite.com/starside）遷移而來

## 維護方式

- **新增天文專文**：在 `src/content/posts/` 新增 `<slug>.md`（frontmatter 需含 `title`、`date`；圖片放 `src/assets/images/posts/<slug>/`），push 到 `main` 即自動上線
- **修改行程**：編輯 `src/content/tours/*.md`
- **修改靜態頁**：`src/pages/`（首頁、簡介、地圖、更多在地、商家、預約資訊）

## 本地開發

```bash
npm install
npm run dev        # 本地預覽 http://localhost:4321/starside-web/
npm run build      # 建置到 dist/
npm run check      # 內容完整性檢查（行程/文章數、必要頁面）
npm run linkcheck  # 建置 + 壞連結掃描
```

## 專案結構

```
src/
├─ content/tours/   行程 Markdown（11 篇）
├─ content/posts/   天文專文 Markdown（21 篇）
├─ data/shops.json  星空友善商家名錄
├─ layouts/         BaseLayout
├─ components/      Navbar / Footer / BaseHead / TourCard
├─ pages/           首頁、靜態頁、tours/[slug]、blog/[slug]
├─ assets/images/   圖片（Astro 自動最佳化為 WebP、多尺寸）
└─ styles/global.css 暗空主題設計
```

遷移紀錄見 `docs/superpowers/` 與 `migration/`。
