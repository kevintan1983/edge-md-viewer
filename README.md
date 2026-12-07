# EdgeMD Viewer (Edge Extension)

基於開源專案 [0xedgelessblade/edge-md-viewer](https://github.com/0xedgelessblade/edge-md-viewer) 改寫打包的 **Microsoft Edge 擴充功能（Manifest V3）**。

完全離線運作、零網路追蹤、零額外權限，讓你從 Windows 檔案總管雙擊 `.md` 檔案或開啟網頁上的 `.md` 原始連結時，都能直接以無干擾的溫潤石色調介面閱讀。

---

## 主要功能

- **檔案總管雙擊即開**：在 Edge 中自動渲染本機 `file:///*.md` / `.markdown` / `.mdown` / `.mkd` 檔案，並原生支援相對路徑圖片與 `.md` 連結跳轉。
- **支援網頁 `.md` 連結**：自動渲染純文字／Markdown 回應的網頁連結（例如 `raw.githubusercontent.com/.../*.md` 或本機開發伺服器），且會檢查 `Content-Type`，**不會影響 GitHub 等一般 HTML 網頁**。
- **自動偵測檔案變更重整（Auto）**：
  - 本機檔案（`file://`）與 `localhost` 預設自動啟用（每 1.5 秒檢查一次，背景分頁自動暫停省電）。
  - 偵測到檔案變更時**原地無縫更新**並保留捲動位置；若你正在編輯且有未儲存的修改，會跳出提示列由你決定是否載入最新版本，不會覆蓋你的編輯。
  - 遠端網頁 `.md` 預設暫停輪詢，可隨時點擊工具列 **Auto** 按鈕手動開啟。
- **目錄大綱側邊欄（TOC / Outline）**：自動擷取 `H1`～`H4` 階層標題，支援點擊平滑跳轉、捲動自動高亮目前章節（ScrollSpy），寬螢幕自動展開、窄螢幕抽屜式收合（快捷鍵 `Ctrl+Shift+O`）。
- **完整保留原版特色**：
  - 右側滑出編輯器（`Ctrl+E`）與即時渲染
  - 切換原始碼檢視（**Raw**）
  - 儲存（`Ctrl+S`）與匯出單一獨立 HTML（**Export HTML**）
  - 專注閱讀 Zen 模式（捲動自動隱藏工具列、滑鼠移至頂部恢復）
  - 點擊工具列擴充功能圖示可開啟獨立分頁，支援拖曳開檔與 File System Access API 直接寫回原檔

---

## 安裝與設定步驟

### 1. 在 Microsoft Edge 載入擴充功能
1. 在 Edge 網址列輸入 `edge://extensions/` 並開啟。
2. 開啟左側（或右上角）的 **「開發人員模式（Developer mode）」**。
3. 點選 **「載入解壓縮（Load unpacked）」**。
4. 選擇本資料夾：`C:\Temp\edge-md-viewer`。

### 2. 開啟「允許存取檔案 URL」（必做！）
1. 在 `edge://extensions/` 找到 **EdgeMD Viewer**，點選 **「詳細資料（Details）」**。
2. 找到並開啟 **「允許存取檔案 URL（Allow access to file URLs）」**。
   > 若未開啟此選項，Edge 會基於安全限制阻擋擴充功能讀取本機 `file:///` 檔案。

### 3. 設定 Windows 檔案總管雙擊 `.md` 用 Edge 開啟
1. 在檔案總管對任一個 `.md` 檔案按右鍵 → **「開啟檔案（Open with）」** → **「選擇其他應用程式（Choose another app）」**。
2. 選擇 **Microsoft Edge**，並點選 **「永遠（Always）」**。
3. 完成！之後雙擊任何 `.md` 檔案都會直接在 Edge 以漂亮排版開啟。

---

## 快捷鍵

| 快捷鍵 | 功能 |
|---|---|
| `Ctrl + Shift + O` | 開啟 / 關閉左側目錄大綱（TOC） |
| `Ctrl + E` | 開啟 / 關閉右側 Markdown 編輯器 |
| `Ctrl + S` | 儲存檔案（若為網址直接開啟，首次會跳出另存視窗，之後可直接寫回） |
| `Ctrl + O` | 開啟檔案（獨立分頁模式） |
| `Esc` | 關閉編輯器或退出 Zen 模式 |

---

## 安全性設計

- **零額外權限**：不申請 `tabs`、`storage`、`cookies` 等權限，無遙測、無外部 API 呼叫。
- **多層 XSS 防護**：內嵌 `DOMPurify@3.5.1` 並採用嚴格白名單（禁用 `<script>`、`<iframe>`、`<svg>`、`<math>`、`<form>`、`<style>` 與 inline style），且於渲染頁面與匯出 HTML 皆注入 `script-src 'none'` CSP 與 `no-referrer` 策略。
- **防卡死與防指紋**：大於 5 MB 自動切換為 Raw 模式、遠端輪詢具備 5 秒逾時與連續錯誤自動暫停、`web_accessible_resources` 僅限縮於 `.md` 路徑。

---

## 授權

本專案延續原專案 [0xedgelessblade/edge-md-viewer](https://github.com/0xedgelessblade/edge-md-viewer) 的 [MIT License](LICENSE)，並內嵌本機版 `marked@12.0.1` 與 `DOMPurify@3.5.1` 以符合 Manifest V3 與完全離線規範。
