# 星空山城網站遷移設計文件（Wix → Astro + GitHub Pages）

日期：2026-07-05
狀態：已與業主確認定案

## 背景與目標

現有網站「星空山城 | The Star Village」（https://bbfishes1.wixsite.com/starside）以 Wix 建置，內容涵蓋清境／合歡山國際暗空公園的觀星行程、部落文化體驗、天文專文部落格與在地商家資訊，營運單位為清境永續發展協會。

既有 GitHub repo `bbfishes/star-site` 僅含 Wix Velo 空白樣板程式碼，**不含任何網站內容**；實際內容（文字、圖片、版面）皆存於 Wix 編輯器。

目標：脫離 Wix，將網站完整重建為自有程式碼的靜態網站，託管於 GitHub Pages，並全新設計視覺。

### 需求確認結果

| 項目 | 決定 |
|---|---|
| 功能範圍 | 純內容展示；不做會員、結帳、線上金流。「預約」改為聯絡資訊頁 |
| 視覺 | 不沿用 Wix 版型，全新「暗空」主題設計 |
| 維護模式 | 業主自行偶爾更新（Markdown 檔案 + git push） |
| 託管 | GitHub Pages，免費；新 repo `bbfishes/starside-web` |

## 方案選擇

評估三案：(A) Astro 靜態網站產生器、(B) 純手寫 HTML、(C) Jekyll。

**採用方案 A（Astro）**，理由：
- 網站規模（19 頁 + 22 篇文章 + 大量圖片）需要共用版型與內容集合管理，純手寫 HTML 維護成本過高
- Astro 內建圖片最佳化（WebP、多尺寸、lazy loading），對圖片密集的觀光網站關鍵
- 預設輸出零 JavaScript 純靜態 HTML，效能與 SEO 最佳
- 新增文章 = 新增 Markdown 檔，符合業主自行維護的模式

## 網站架構（頁面地圖）

```
首頁                          ← 暗空公園介紹 + 精選行程 + 最新文章
├─ 星空山城簡介
├─ 觀星行程                    ← 行程總覽頁（卡片列表）
│   ├─ 鳶峰觀星（星空巴士）
│   ├─ 合歡山觀日出
│   ├─ 合歡山半日遊
│   ├─ 合歡山賞雪行
│   ├─ 合歡山賞花遊
│   ├─ 奧萬大森林浴
│   ├─ 廬山溫泉泡湯
│   ├─ 賽德克族文化及生態之旅
│   ├─ 泰雅族紅香部落之旅
│   ├─ 雲南擺夷族舂辣椒DIY體驗
│   └─ 茗家茶園採茶體驗
├─ 旅遊地圖
├─ 更多在地（重要慶典 / 群山絕景 / 在地食趣）
├─ 天文專文                    ← 部落格列表 + 22 篇文章頁
├─ 星空友善商家
└─ 預約資訊                    ← 費用、電話、LINE、Facebook 聯絡方式
```

**不遷移**（Wix 遺留或已停用功能）：會員系統（個人檔案、我的訂閱、設定、通知）、結帳、站內搜尋、`副本-旅遊地圖`、`Projects (All/Project Name)`、`Fullscreen Page`、`My Account`、感謝頁面。

頁尾保留：協會名稱與聯絡資訊（台灣南投縣仁愛鄉、電話 049-2801366、手機 0979-917817、時間 10:00-17:00）、Facebook / Instagram 連結、友站連結（台灣星空守護聯盟、全國大學天文社聯盟、技安的星空、王老師科學教育工作室-滬尾天文台、清境合歡日与夜）。

## 內容遷移方式

1. 撰寫抓取腳本，逐頁下載線上網站的 SSR HTML（Wix 內容為伺服器端渲染，可直接取得）
2. 解析每頁正文文字與圖片 URL，自 Wix CDN 下載原始尺寸圖片
3. 整理為 Markdown 內容檔：
   - 行程：frontmatter 含標題、費用、集合時間、成行條件、封面圖；內文為行程介紹與時間表
   - 文章：frontmatter 含標題、作者、發佈日期、封面圖、分類；內文為文章全文
   - 商家：名稱、簡介、圖片、聯絡方式
4. **驗收標準：遷移完成後逐頁與原站比對，確認文字與圖片無遺漏**

用途不明的頁面（如 `/adaywith`）於抓取階段實際檢視內容後分類：有真實內容者納入對應章節，空頁或測試頁比照 Wix 遺留處理（不遷移），並在遷移報告中列明歸類結果。「更多在地」為單一頁面，內含重要慶典、群山絕景、在地食趣三個區塊。

## 技術架構

```
starside-web/
├─ src/
│   ├─ content/
│   │   ├─ tours/          ← 11 個行程 Markdown
│   │   ├─ posts/          ← 22 篇天文專文 Markdown
│   │   └─ shops/          ← 星空友善商家資料
│   ├─ layouts/            ← BaseLayout / TourLayout / PostLayout
│   ├─ components/         ← 導覽列、頁尾、行程卡片、文章卡片
│   ├─ pages/              ← 首頁、簡介、地圖、更多在地、預約資訊、
│   │                         行程與文章的動態路由頁
│   └─ assets/images/      ← 全站圖片（交由 Astro 最佳化管線處理）
├─ public/                 ← favicon、robots.txt 等原樣輸出檔
├─ docs/superpowers/specs/ ← 設計與規劃文件
├─ .github/workflows/      ← deploy.yml（建置 + 發佈 GitHub Pages）
└─ astro.config.mjs
```

- 內容以 Astro Content Collections 管理，schema 驗證 frontmatter 欄位
- 行程頁與文章頁用動態路由（`[slug].astro`）由 Markdown 自動產生
- 中文網址 slug 轉為英文/拼音（沿用原站既有英文 slug，如 `sunrisetourofhehuanmountain`），文章 slug 取簡短英文譯名

## 視覺設計方向

- 主題：「暗空」深色主題——深藍黑漸層背景、細微星點裝飾、金黃色強調色（銀河／日出意象）
- 長文閱讀區（文章內文）採高對比淺色卡片，確保可讀性
- 字體：中文用系統字型堆疊（`PingFang TC / Microsoft JhengHei / Noto Sans TC` fallback），不載入中文 webfont；英文標題可用單一輕量顯示字體
- 響應式：手機優先設計
- 無障礙：正確標題層級、圖片 alt、鍵盤可操作選單、色彩對比達 WCAG AA

## 部署

- 新 repo：`bbfishes/starside-web`（**既有 `star-site` repo 與 Wix 網站完全不動**，避免干擾 Wix Git 整合；日後確認新站無誤，由業主自行決定何時停用 Wix）
- GitHub Actions：push 到 main 即自動 `astro build` 並部署至 GitHub Pages
- 網址：`https://bbfishes.github.io/starside-web/`；預留自訂網域設定路徑（CNAME + astro.config 的 site/base 調整）

## 最佳化項目（相對現況 Wix 站）

1. 效能：純靜態 HTML 取代 Wix 的 800KB+ HTML 與大量 runtime JavaScript
2. 圖片：自動 WebP、多尺寸 srcset、lazy loading
3. SEO：語意化 HTML、每頁獨立 title/meta description、自動 sitemap.xml、文章加 Article 結構化資料（JSON-LD）
4. 分析：移除已失效的 Universal Analytics（`UA-30402765-1`，Google 已於 2023 停收數據）；業主可選擇換 GA4 或不裝追蹤（預設：換 GA4，實作時再向業主確認一次）
5. 無障礙：如視覺設計節所列

## 錯誤處理與邊界情況

- 抓取腳本對每頁記錄成功/失敗清單，失敗頁面人工補抓
- Wix CDN 圖片若有裁切參數，一律改抓原始檔 URL
- 舊站網址不做轉址（wixsite.com 子網域無法設定轉址，屬平台限制）；若日後綁自訂網域則不受影響
- 建置失敗時 GitHub Actions 不會發佈，線上版本維持前一版

## 測試

- 建置檢查：`astro build` 零錯誤、零壞連結（用 link checker 掃描輸出）
- 內容比對：逐頁核對原站與新站的文字段落數與圖片數
- 視覺檢查：手機（375px）與桌面（1280px）兩種寬度逐頁截圖檢視
- Lighthouse：Performance / SEO / Accessibility 目標 90 分以上
