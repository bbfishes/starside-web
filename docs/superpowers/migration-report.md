# 星空山城 Wix → Astro 遷移驗收報告

日期：2026-07-06
線上網址：https://bbfishes.github.io/starside-web/
原站：https://bbfishes1.wixsite.com/starside （遷移期間維持運作，未更動）
GitHub repo：https://github.com/bbfishes/starside-web （新建，public）

## 結論

原站全部實質內容已遷移為 Astro 靜態網站並上線。11 個行程、21 篇天文專文、6 個靜態頁全數可瀏覽，圖片自動最佳化為 WebP + 多尺寸 srcset，Lighthouse 四項指標達 95–100（超過 90 目標）。既有 `bbfishes/star-site` repo 與 Wix 網站完全未動。

## 頁面對照表

### 遷移的頁面

| 原站 URL | 新站 URL | 說明 |
|---|---|---|
| `/`（首頁） | `/`（首頁） | 全新暗空主題設計，保留暗空公園簡介兩段、精選遊程、最新專文 |
| `/stargazingjourney` | `/tours/stargazing-journey/` | 鳶峰觀星（星空巴士）|
| `/sunrisetourofhehuanmountain` | `/tours/sunrise-tour/` | 合歡山觀日出 |
| `/half-daytourofhehuanmountain` | `/tours/half-day-tour/` | 合歡山半日遊 |
| `/snowviewingtourofhehuanmountain` | `/tours/snow-tour/` | 合歡山賞雪行 |
| `/flowerviewingtourofhehuanmountain` | `/tours/flower-tour/` | 合歡山賞花遊 |
| `/aowandaforestbath` | `/tours/aowanda-forest/` | 奧萬大森林浴 |
| `/lushanhotsprings` | `/tours/lushan-hotspring/` | 廬山溫泉泡湯 |
| `/seediqculturalandecologicaltour` | `/tours/seediq-tour/` | 賽德克族文化及生態之旅 |
| `/atayalhongxiangtribetour` | `/tours/atayal-hongxiang/` | 泰雅族紅香部落之旅 |
| `/daichili-poundingdiyexperience` | `/tours/daiyi-chili-diy/` | 雲南擺夷族舂辣椒DIY體驗 |
| `/handmadetea` | `/tours/handmade-tea/` | 茗家茶園採茶體驗（原站 `<title>` 誤植為「泰雅族紅香部落之旅」，已用正確頁名） |
| `/map` | `/map/` | 旅遊地圖（原站為手繪插畫圖，非 Google Maps 內嵌，故保留為靜態圖） |
| `/moreaboutqingjing` | `/local/` | 更多在地：重要慶典 / 群山絕景 / 在地食趣 |
| `/adaywith` | `/shops/` | 即原站導覽列「星空友善商家」目標頁（介紹＋51 家商家名錄），併入商家頁 |
| `/featureditinerarybooking` | `/booking/` | 預約資訊；移除 Wix 動態預約/購物/會員元件，改為費用說明＋電話/手機/FB 聯絡按鈕 |
| `/blog` + 22 篇文章 | `/blog/` + 21 篇 | 天文專文（去重後 21 篇，詳見 dedup-report.md）|
| （原站無獨立簡介頁） | `/about/` | 星空山城簡介（導覽列「星空山城簡介」原指向首頁，新站獨立成頁）|

### 未遷移的頁面（Wix 遺留或重複）

| 原站 URL | 原因 |
|---|---|
| `/projects` | Wix 範本遺留頁（Projects），非本站內容 |
| `/副本-旅遊地圖` | `/map` 的重複副本（Wix「副本」= 複製頁）|
| 會員 / 結帳 / 我的訂閱 / 通知 / 搜尋 / 感謝頁面 | 依需求確認為純內容站，不保留動態功能 |

新增：`/404`（自訂找不到頁面）。

## 重複文章合併

22 個部落格 URL → 21 篇。僅「觀星園星空直播站的故事」一組為真重複（同內容不同網址）而合併；四個「月全食-月掩天王星」URL 經內容比對確認為四個**不同天象**（月全食＋月掩天王星、行星連珠、木衛三食、月掩房宿三），各自獨立成篇。完整判定見 [dedup-report.md](../../migration/dedup-report.md)。

## 內容忠實度

- 行程頁：11 篇價格全部回查原始 HTML 還原（原站文字抽取時數字被拆散，如「800」渲染成多段），逐頁與原文核對無遺漏、無杜撰。原站本身的資料矛盾（鳶峰觀星頁並存 NTD 750 與 850 兩組費用）照實並列保留。
- 文章頁：發佈日期全部取自原始 HTML 的 JSON-LD `datePublished`（非 sitemap 統一值），作者署名依原文。
- 原站既有錯字（如「欲山杜鵑」「合歡山九峨」「請假商家櫃檯」等）依「不改寫」原則原樣保留，未擅自更正。若需勘誤請另行指示。

## 圖片

- 原站 452 個圖片引用，去重後 155 張不重複圖片全數下載成功（0 失敗，見 [image-failures.json](../../migration/image-failures.json) 為空）。
- 篩除全站共用 logo/裝飾/sprite 與 <300px 小圖後，歸位到各行程/文章/頁面；由 Astro 圖片管線自動轉 WebP、產生多尺寸 srcset、lazy loading（首頁 hero 為 eager）。

## Lighthouse（線上實測）

| 頁面 | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| 首頁 | 100 | 100 | 100 | 100 |
| 文章頁（gravitational-waves）| 100 | 95 | 100 | 100 |

全部超過 90 目標。文章頁 Accessibility 95 為淺色卡片上日期 meta 小字的輕微對比項，仍達 AA。

## 驗證

- `npm run check`：行程 11、文章 21、7 個必要靜態頁 全過。
- `npm run linkcheck`：285 個連結掃描、0 壞連結（已處理 GitHub Pages base 路徑前綴）。
- 線上抽驗：首頁、6 靜態頁、行程/文章列表、多個行程與文章內頁皆回 200，錯誤網址正確回 404。
- GitHub Actions：push 到 main 自動建置部署（Node 22），run 綠燈。

## 已知未完成事項（待業主決定）

1. **GA4 分析未安裝**：原站掛的是已失效的 Universal Analytics（`UA-30402765-1`，Google 2023 起停收數據），新站未沿用、也尚未裝 GA4。若要流量分析，請提供 GA4 評估 ID（G-XXXXXXX），可加入 BaseHead。
2. **自訂網域未綁定**：目前為 `bbfishes.github.io/starside-web/`。若要綁自訂網域（如 starvillage.tw），需加 `public/CNAME` 並調整 DNS 與 `astro.config.mjs` 的 `site`/`base`。
3. **舊站轉址**：`wixsite.com` 子網域無法設定轉址（Wix 平台限制）；綁自訂網域後不受此限。
4. **Wix 網站停用時機**：新站確認無誤後，由業主自行決定何時停用原 Wix 網站與訂閱。
