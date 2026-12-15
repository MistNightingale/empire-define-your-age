# EMPIRE V8.5 — 卡牌圖鑑資料庫與抽牌模擬器

靜態前端網頁（React + TypeScript + Vite + Tailwind CSS），可一鍵部署至 GitHub Pages。

## 主要功能
1. **卡牌資料庫（`492` 張全收錄）**：支援即時繁簡中文搜尋、多選類別/框色/標誌（AND/OR）、觸發機制與費用區間篩選、排序、網格/列表切換、URL 分享連結，點擊任一卡牌可查看程式重繪卡面與 V8.5 PDF 原圖對照。
2. **單輪抽牌模擬器**：內建 32 個文明開局預設（含 `W-1`–`W-20` 基礎牌組、時代 I/II/III 專屬卡、威尼斯 5+3 / 新亞述 8 抽修正、呂底亞金幣替換、隨機 2 張 `A_E` 卡與紫卡歸屬切換），支援洗牌重抽、續抽（空牌庫重洗）、`剩餘`不重洗抽取、以及 `+` 抽牌效果資源即時試算。
3. **圖板、流程與符號圖例**：收錄 V8.5 符號對照表、玩家圖板軌道、6 步戰鬥程序、時代完結流程與獎勵階段。

## 本機開發與更新資料
```bash
npm install
npm run dev      # 啟動本機開發伺服器
npm run build    # 建置 dist/ 靜態產物
```
當更新 `../Empire_V8.5_Cards.xlsx` 後，可執行 `scripts/prepare_assets_and_data.py` 重新匯出 `src/data/cards.json` 與 `src/data/board_rules.json`。

## 部署至 GitHub Pages
已內附 `.github/workflows/deploy.yml`：將此資料夾推送至 GitHub Repository 的 `main` 分支，於 Repository **Settings → Pages → Source** 選擇 **GitHub Actions** 即可自動建置與發佈。
