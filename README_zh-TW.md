# Enigma Meow

[English](README.md) | [汉语](README_zh.md) | **正體漢語** | [Deutsch](README_de.md)

瀏覽器裡的恩格瑪機。完整模擬 Enigma I（M3）與 Kriegsmarine M4 的加解密機制，支援英文、德文兩種報文，六種介面語言，淺色與深色外觀，並內建一台可拖曳旋轉、轉子隨按鍵轉動的 3D 恩格瑪機。

純靜態網站，沒有後端、沒有帳號、沒有網路請求；同一份建置產物可部署到 Vercel、Netlify 與 GitHub Pages。

- 方案與設計紀錄：工作空間根目錄 `docs/plan.md`（不隨本倉庫散布）
- 版權：Tony Chang（<https://github.com/tony-aptx4869>）· MIT 授權

## 功能

- **機器**：M3 三轉子（I–VIII 任選三枚、UKW-B / UKW-C）與 M4 四轉子（希臘輪 Beta / Gamma、薄型 UKW-B / UKW-C）
  - 缺口位、雙步進、環設定、起始位置全部依原機規則；VI–VIII 為 Z、M 雙缺口
  - 接線板 0–13 對（物理上限），每個字母最多接一條線；輸入即時檢查並指出衝突字母
  - 接線板歷史預設：`6 對 · 早期`、`10 對 · 標準` 一鍵隨機產生合法配對
- **報文**：英文、德文兩種起草規則；只加密 A–Z，空格、數字、標點原樣通過且不驅動轉子
  - 德文依歷史慣例轉寫：`Ä→AE、Ö→OE、Ü→UE、ß→SS`（不可逆，介面有提示）
- **介面語言**：English、Deutsch、汉语、正體漢語、日本語、한국어；第一次依瀏覽器語言自動選擇，之後記住選擇
- **外觀**：跟隨系統外觀（即時回應切換），也可手動固定淺色或深色；桌上型電腦、平板、手機各有專屬版面
- **3D**：Three.js 程序化建模的整機模型（橡木箱、開蓋銘牌、26 鍵 QWERTZ 鍵盤與燈板、轉子視窗與拇指輪、前面板插孔與隨接線即時產生的彩線）
  - 拖曳旋轉（有角度與距離限制）、滾輪或雙指縮放、一鍵重設視角
  - 按下的鍵下沉、對應燈亮起，轉子隨步進轉動（`prefers-reduced-motion` 下改為直接跳變）
  - WebGL 無法使用時退回靜態示意圖，加解密功能不受影響
- **隱私**：全部運算都在瀏覽器本機完成，報文與設定只存在本機 `localStorage`

## 快速開始

需要 Node.js 22（或 20.19+）。

```bash
npm install
npm run dev        # 本機開發 http://localhost:5173
npm run build      # 型別檢查 + 產生 dist/
npm run preview    # 預覽正式建置 http://localhost:4173
```

## 測試

```bash
npm test           # Vitest 單元測試（全新複製 127 個；產生壓力樣本後 140 個）
npm run test:e2e   # Playwright 端對端測試（27 個案例 × 各瀏覽器）
```

- **單元測試**涵蓋：公開校驗向量（`AAAAA→BDZGO`、環 BBB 下 `EWTYX`）、雙步進、雙缺口、環設定、M4 希臘輪不步進、M4 與 M3 等價性（Beta + B-thin 等於 B，Gamma + C-thin 等於 C）、對合性與「字母不會加密成自己」、接線板檢查與隨機預設、德文起草、六語訊息表完整性，以及與獨立參考實作 py-enigma 核對的 81 組固定向量（隨倉庫提交）和 1200 組隨機壓力向量（由 `tools/oracle/generate_stress.py` 產生，已 git 忽略；檔案存在時自動多跑 13 個案例）。
- **端對端測試**涵蓋：真實頁面裡的加解密、換位解密、M4 切換、接線板錯誤與預設、設定保存、6 語切換、外觀跟隨系統、8 種視窗尺寸無橫向溢出，以及 3D 畫布的拖曳旋轉、縮放、重設視角（逐像素比對）、減少動效、WebGL 無法使用時的退回畫面。

本機未下載 Playwright 瀏覽器時，可用系統已安裝的 Chrome 或 Edge 跑 Chromium 套件；WebKit 套件需先執行 `npx playwright install webkit`：

```bash
PW_CHANNEL=chrome  npx playwright test --project=chromium
PW_CHANNEL=msedge npx playwright test --project=chromium
npx playwright test --project=webkit
```

## 部署

建置產物在 `dist/`，資源使用相對路徑（`base: './'`），因此放在網域根目錄或子路徑下都能執行。

### Vercel

倉庫已含 `vercel.json`（框架 Vite、`npm run build`、輸出 `dist`、靜態資源長期快取）。

1. 在 Vercel 匯入本倉庫，根目錄維持預設；
2. Framework Preset 會自動辨識為 Vite，直接 Deploy；或用 CLI：`npx vercel --prod`。

### Netlify

倉庫已含 `netlify.toml`（`npm run build`、發布 `dist`、Node 22、靜態資源長期快取）。

1. 在 Netlify 匯入本倉庫，建置設定會從 `netlify.toml` 讀取；
2. 直接 Deploy；或用 CLI：`npx netlify deploy --prod`。

### GitHub Pages

倉庫已含 `.github/workflows/deploy-pages.yml`：推送到 `main` 或手動觸發後，在 Actions 裡安裝相依套件、跑單元測試、建置，並把 `dist/` 發布到 Pages。

1. 推送到 GitHub 的 `main` 分支；
2. 倉庫 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**；
3. 等待 “Deploy to GitHub Pages” 工作流程完成，網站位址為 `https://<使用者>.github.io/<倉庫名>/`。

## 歷史說明

- **接線板數量**：機器本身有 26 個插孔，物理上限 13 對，隨機器配發 12 條線（10 條在用 + 2 條備品）。依規定，德軍 1930 年代前期通常只接 **6 條**，1936-10-01 起（另有資料記為 1939-01 起）改以 **10 條** 為標準。因此本應用允許 0–13 對任意合法組合，並提供 6 對、10 對隨機預設；預設只產生合法的隨機配對，不代表任何一天的真實金鑰。
- **德文**：軍用 Enigma 鍵盤只有 26 個字母。發報前由人工依當時規則把變音字母與 ß 改寫為 `AE/OE/UE/SS`；解密端得到的是改寫後的拼法。本應用把這一步明確做成「報文語言：德文」的起草步驟。
- **缺口與環設定**：缺口固定在字母環上，觸發進位的是視窗字母（I–V 為 Q、E、V、J、Z；VI–VIII 為 Z、M），不隨環設定改變；環設定只改變內部接線的偏移量。

## 目錄結構

```
src/
  enigma/        純函式引擎：接線表、轉子步進、接線板、文字起草（含測試與核對向量）
  i18n/          六語訊息表、語言偵測、翻譯函式
  state/         設定模型、localStorage 讀寫
  three/         程序化 3D 場景與貼圖產生
  ui/            React 元件（頂欄、3D 容器、報文台、轉子艙、接線板）
  styles/        設計變數與回應式樣式
e2e/             Playwright 端對端測試
tools/oracle/    開發期 py-enigma 向量產生腳本（不參與建置）
public/          靜態資源（favicon）
```

## 瀏覽器支援

在 Chrome、Microsoft Edge 與 WebKit（Safari 核心）上通過全部端對端案例；沒有 WebGL 的環境自動使用靜態退回圖。主要目標為 Safari、Edge、Chrome 的近期版本以及 iOS、Android 行動版。

## 授權

[MIT](LICENSE) © 2026 Tony Chang
