# Phoenixes Duel — OCGCore browser experiment 0.1

**未經瀏覽器實測的技術原型**。本版本保留上游已編譯 OCGCore WASM 及 Lua 腳本；非同事自製引擎。34 張對應卡，單人 AI，手機橫向候選；尚未提供多人連線或完整 04 裁定。

## 試玩
下載本分支 ZIP，完整解壓縮，開啟 index.html，點「載入成熟規則引擎」再「進入遊戲」。首次需要連線取得固定來源 HTML。若自動下載失敗，依頁面提示另存原始 HTML，再從本機選取。亦可使用「儲存可離線開啟的遊戲 HTML」，將該檔移回同一個解壓縮資料夾再開啟（卡圖為相對路徑）。如果 file:// 受瀏覽器限制，請使用本機靜態網站服務。手機未真機驗證，無公開試玩網址。

## 來源／授權
Goat Format Simulator（circlenline 與 contributors）：https://github.com/cecco2003/goat-format-simulator/tree/12c0f5ec3a5a4049d5c8d9f0c21fbf31df803f35
原始 HTML blob 603e99f5cd016fd91ba2e73321d31405c1ed2b10；原始程式及其相應原始碼、編譯方式在上述固定 commit。LICENSE 原始授權 AGPL-3.0-or-later；修改的完整程式為 index.html 內 patch 函式及 card-map.json。下載上游 HTML 後於本機套用，不重新編譯 WASM。公司圖像為獨立素材，禁止未授權公開。公開部署前需確認相應原始碼與素材授權義務。

## 限制
- 6 張未直接對應：#4、#11、#23、#24、#25、#30；不以其他卡取代。暫時雙方各 34 張。
- #10、#13、#14、#37 使用試驗自訂 ID 及原型腳本拷貝，需驗證同名 alias、AI 與 Lua 行為。
- 2005 MODE_GOAT 不等同 04；卡牌文字來自同事參考版，尚需逐張對正本及裁定。
- 原版部分英文介面；衍生物文字顯示；未實測連線、手機、動畫與整局遊戲。
- GitHub connector 無法直接寫入約 4.6 MB 生成 HTML（HTTP/2 body connection error），改為小型啟動器本機組裝。靜態測試：以固定原始 blob 解析資料、確認 34 個 ID 和腳本、實際跑 patch 並生成 4630993 字元 HTML；未在真實瀏覽器執行。
- 不改 Phoenixes Cards 抽卡網站、未部署。
