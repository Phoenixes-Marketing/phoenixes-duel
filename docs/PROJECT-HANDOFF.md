# Phoenixes Duel — 專案總規格與交接紀錄

更新：2026-11-30（台灣）｜狀態：技術可行性調查，尚未選定最終引擎、未部署

## 1. 目標與已確認決策
- 獨立於 Phoenixes Cards 抽卡專案（Phoenixes-Marketing/phoenixes-cards；既有 V6.0.38 FINAL COMPLETE 先前已核對），不得修改其正式版。
- Phoenixes Duel — Internal Edition：公司內部非官方二創固定牌組對戰遊戲。
- 必要條件：同網址跨平台、免安裝；Windows/Android/iOS 瀏覽器（手機橫向優先）；單人本機 AI、線上建立/加入好友房間；成熟自動規則、完整卡牌效果與連鎖；流暢召喚、攻擊、翻面、破壞、LP、連鎖動畫和音效。
- 沿用封王既有 40 張卡面與文字，固定相同牌組，不引入現代額外牌組機制；繁體中文；紫金色 UI，延續抽卡網站美術。收藏/抽卡整合為後期選項，不是 MVP 前提。
- 同事版本僅為獨立參考分支，不是主線唯一基礎。作者已同意由使用者複製；不改原始專案。
- 不部署、不公開私人素材、不修改正式網站。第三方授權未釐清前不匯入程式或素材。

## 2. 已查證的來源及比較
調查日期 2026-11-30；下列 SHA 是查詢時最新 commit，原始碼抽查透過預設分支讀取，尚未在本機 checkout/build。
| 專案 | 查詢時 SHA | 結論 |
|---|---|---|
| [Duel Arena](https://github.com/x0911/yugioh-electron) | d8e8651a1522b2ae196fcda36b6bdda4a9eefe29 | 視覺、連線及操作參考；移植成本高；授權未確認 |
| [Goat Format Simulator](https://github.com/cecco2003/goat-format-simulator) | 12c0f5ec3a5a4049d5c8d9f0c21fbf31df803f35 | 原生瀏覽器、MODE_GOAT、單人 AI；無多人；AGPL-3.0-or-later |
| [Era Format Simulator](https://github.com/Iambrett3/era-format-simulator) | aae2af0744486afbbe934b6c4135ca4c6e2c96cc | React/TS/Vite、模組化 adapter/AI/UI/test；無多人；AGPL-3.0-or-later |
| [同事版本](https://github.com/jacky8206-taro/fengwang-duel) | aa290eee4b8a62914f998c599fabcbd2a9c94468 | HTML/JS、已建固定牌組、AI、PeerJS、基礎動畫；規則與手機實測待驗 |
| [MDPro3](https://github.com/SethPDA/MDPro3) | 未固定 | Unity 桌面/行動原生參考，不優先 WebGL 移植 |
| [Yuki](https://github.com/boramu97/yuki) | 未固定 | 網頁＋Python WebSocket 後端候選，未詳細核對 |

### Duel Arena 實際原始碼證據
- package.json（blob 86cdfab41ea99366bbcf2b4ce36b08d004114f04）：v0.1.15；Vue 3、Pinia、Vite、ocgcore-wasm ^0.1.2、PeerJS ^1.5.5；Electron 35、better-sqlite3、electron-store、electron-updater、Node.js 工具。
- src/main/engine/cardReader.ts（4d9ffea561799e24c5fffa6ce013555e746de1b9）：better-sqlite3 + node:fs/path + process.resourcesPath。
- src/main/engine/scriptReader.ts（1d06b66caa515a09f70d5c4bf17b9588f922bf08）：Lua 腳本由本地 fs 讀取、SQLite alias lookup。
- src/main/engine/DuelEngineService.ts（6ae8c992bb4d7e4ff330e9a7f05b25576758815a）：主程序內 authoritative engine、createDuel/startDuel、ViewFilter、fs、持久設定。
- src/preload/index.ts（7c6063f3d4ab9ee38675962a98a05e2091552924）：contextBridge、ipcRenderer.invoke/on、duelAPI/deckAPI/settingsAPI 等。非直接 Vite build 即可運作。
- src/renderer/services/multiplayer/MultiplayerService.ts（bcf81d13a82e0ee84c734e87daa5113abacf98e0）：PeerJS DataConnection、MediaConnection、ICE、Web Audio。瀏覽器方向可行但連線/同步待實測。
- README 宣稱本機 AI、4 位房碼、連線、同步影片、39 test suites；尚未獨立執行驗證。動畫不是全卡專屬，也不代表有可合法再利用的美術。
- 根目錄 LICENSE 查詢 404；不等同確認不存在所有授權文件，必須查作者聲明/權利。未確認前只做概念與架構參考，不複製其程式碼。

### 推薦決策（暫定，須通過 gate）
主線優先 PoC：Era/Goat 的瀏覽器 OCGCore 方案（已直接查 LICENSE：AGPL-3.0 或更新版本），不是先移植整套 Duel Arena。Era 的 src/engine/duel.ts → src/game/gameEngine.ts → React UI 模組分離；內建本機 heuristic AI、測試、MODE_GOAT，原生缺多人。Goat 單 HTML 是對照基準。Duel Arena 若取得明確授權，再考慮有價值的移植模組。
- AGPL：需審核引擎、腳本、依賴與衍生程式的對應原始碼提供義務（包括向網路互動使用者提供相應原始碼的條件）；私人 repo/內部非商用不是自動豁免。公司人像/卡圖與第三方程式分離，確認可用授權後再導入。
- 若 AGPL 義務不可接受，主線不得擅自整合；評估其他授權相容引擎或同事自製引擎＋全面裁定測試。

## 3. 規則及資料來源
- 正式規則與卡面以既有抽卡專案 guide.html、正式卡圖及使用者確認為準；同事 cards.js/engine.js 僅參考，不能直接視為正確。
- 已知：40 張相同固定牌組、8000 LP、初始手牌 5、通常出勤每回合一次、5–6 星需一祭品、特殊出勤依效果、工作區/魔陷區/休假區/辭退區/牌組區、LP 歸零或必須抽牌時牌組空為敗。
- 04 與 Goat 2005 不等同。待確認先攻是否抽牌、先攻不能戰鬥、優先權（起動效果）、傷害步驟、同時誘發順序、攻擊回捲、場地規則、手牌上限、8 星祭品、所有特殊出勤條件等；不可直接以現代裁定替代。
- 卡牌對照表需 40 行，另列衍生物：封王 ID、名稱、原型 ID、屬性/星/攻守、原型 race、封王顯示派別、效果差異、script SHA、歷史裁定、測試結果、圖檔路徑。
- 已知代表對應（仍須逐張查正本）：封王之主↔開闢、葉↔人造人、女王↔注射天使莉莉、善後哥↔聖魔術師、強欲之呦呼↔強欲之壺、心變↔心變、龍捲風爆裂↔旋風、牙寶↔替罪羊、緊急停止↔炸裂裝甲、全面暴跌↔激流葬。
- 顯示種族映射與引擎種族分開；尤其增援、萬能鍊金術士、同名反轉卡、替罪羊、反轉回收、控制權、除外與原型 ID/alias 都要檢查。若效果相同先保留原型 ID；差異才有條件改寫 Lua，不能只換圖片。
- 不能讓卡牌 API 外部下載、LLM API key、付費 AI 或第三方卡圖成為遊玩必需。

## 4. 建議架構
- client：React/TypeScript/Vite 候選，響應式戰場；觸控點選＋拖曳，手機可用橫向、卡片詳細檢視、可縮放 UI、安全區與可觸及按鈕。
- engine adapter：ocgcore WASM + Lua bundle + 精簡卡資料，以本機 Web Worker 執行候選；引擎負責合法動作、優先權、連鎖/勝負，不在 UI 另寫一套裁定。
- data：固定牌組 manifest、卡名/卡圖/顯示欄位對照，版本 hash；卡圖本地 WebP、禁止依賴外站圖源；所有版本需對齊。
- solo：本機 heuristic AI，只能讀合法公開資訊及自己的私有資訊；不需雲端 AI。
- online：首版內部 P2P（PeerJS + signalling），host authoritative 單一 engine；guest 送 action/choice，host 驗證合法玩家、prompt ID、turn、序列號，分玩家私有狀態過濾後回傳事件/快照；不傳對方手牌、覆蓋卡/牌序。房碼、版本握手、開始/投降/逾時/斷線處理。STUN 不保證所有 NAT，跨網路實測；TURN/自架 signalling 可能需成本。P2P host 仍可作弊，不能宣稱防作弊。若需可信公平/重連，改用 authoritative server；靜態 Pages 不能執行後端。
- animation：標準事件 move/summon/flip/attack/damage/chain/destroy/phase -> 獨立演出佇列；動畫可跳過/降載，不可阻塞規則或使雙方狀態不同步。原創封王素材；PC/手機各自效能調整；不引用未獲授權 Master Duel 動畫。
- deployment：靜態前端候選 GitHub Pages 或受控靜態站；私人 repo 不代表 Pages 網站私有，先確認方案與內部存取控制。後端另行評估。未獲使用者確認不部署。

## 5. 開發里程碑及通關標準
| 階段 | 工作 | 通關條件 |
|---|---|---|
| P0 research | 固定上游 SHA、依賴/授權清單、取得公司對 AGPL 使用及人像素材的確認、核對 guide | 有可合法使用的引擎，明確 04 規則基準；未通過不匯入 |
| P1 web spike | 在隔離分支 build 乾淨 Era/Goat 候選，無 Electron，建立最小 WASM 載入、固定牌組及事件 trace | npm build/test 通過、桌面 Chromium + iOS Safari + Android Chrome 真機至少一局完整對戰，無關鍵錯誤 |
| P2 卡牌/裁定 | 40 張＋衍生物映射；先 5–10 張代表卡，後全部；歷史裁定 fixtures | 逐張檢核完、測試覆蓋出勤/反轉/代價/連鎖/傷害步驟/控制權/復活/除外/勝負，差異有紀錄 |
| P3 單人 AI | 本機 AI、固定牌組、合法動作；多局自動回歸 | 不非法出牌、不卡 prompt；建議至少 100 個 seed 自動測試並追蹤超時/重現 log（門檻待確認） |
| P4 多人 | host/guest 房碼、版本握手、私有資訊遮罩、序列化、斷線；跨網路實測 | PC↔PC、PC↔手機、手機↔手機（iOS/Android）皆可完局；異常輸入、重複訊息、斷線不破壞狀態，隱藏資訊不洩漏 |
| P5 美術/音效 | 紫金戰場、卡牌動效、連鎖、召喚、攻擊、LP、勝負、音效、動畫速度/降載 | 電腦與手機流暢且可操作；動畫不影響裁定、不露未知卡、可關閉；建議手機穩定 30fps 為初始目標，需實測確認 |
| P6 整合/發布 | 固定牌組選單、遊玩指南、內部測試、資源與存取控制、發版/回滾 | 使用者驗收＋確認部署；正式抽卡專案不受影響 |

## 6. 分支與交接策略
- main：專案規格、決策、穩定成果；未驗證候選不合併。
- reference/colleague-v1：同事原版 48 檔來源固定 commit，原樣保留，不稱正式版。
- experiment/era-web：優先候選，授權 gate 通過後建立實驗程式。
- experiment/duel-arena-web：有明確授權才考慮程式移植；現階段只保留調查。
- feature/card-data、feature/online、feature/visuals：PoC 確認後再依實際需要建立。
- 每次交接更新本檔進度、commit SHA、測試命令與結果、待辦、已知 bug、下一步；禁止把「已規劃」寫成「已完成」。
- 本次不建立空實驗分支、不匯入外部第三方程式、不發版。

## 7. 目前具備 / 缺口
已有：抽卡網站成品與原創素材、遊玩指南、同事固定牌組/AI/P2P 參考、候選瀏覽器引擎與可讀原始碼、已建立私人 Phoenixes-Marketing/phoenixes-duel。
尚缺：正式 40 張卡對照、原型腳本權利/歷史裁定驗證、乾淨 build/手機實測、引擎＋網路 adapter、私有資訊驗證、連線服務備援、原創動畫素材與授權清單、最終 hosting 策略、使用者驗收。
同事版移植已完成（2026-11-30）：48/48 檔案 blob SHA 與固定來源版本相符；建立獨立 reference/colleague-v1，commit d62b093f03d493a2456c116788f6d560f75b7feb，tree 73f723284f310caaff505d784a5da9f522e8b5ec。原版 48 檔不變（7 程式/樣式檔、41 WebP），未加 README 到參考快照。已建立分支，未部署、未執行遊戲測試。

## 8. 下一個 session 的起點
先讀本檔與 README，再讀正式 guide/card assets。reference 分支原樣備份已完成；在 P0 gate 完成後才進入 P1。先用最小瀏覽器 PoC 驗證引擎/規則，不先製作大量 UI。若連線或授權不可行，記錄阻礙並回到候選方案選擇。不得擅自 Git push、部署或改正式網站；使用者對本次紀錄與同事版本備份已授權，其他後續外部操作依當前指示取得確認。

## 9. 2026-11-30｜OCGCore 直接套用實驗 V0.1
- 已建立 [experiment/goat-web-v0.1](https://github.com/Phoenixes-Marketing/phoenixes-duel/tree/experiment/goat-web-v0.1)，commit faf7b914912f4f881393f0693554f7eb20a792bc。與 main、同事 reference 分支及 Phoenixes Cards 完全分離。
- 來源固定為 Goat commit 12c0f5ec3a5a4049d5c8d9f0c21fbf31df803f35，HTML blob 603e99f5cd016fd91ba2e73321d31405c1ed2b10。實際取得完整 4,755,925 字元 HTML，解析其卡資料、名稱、Lua 腳本及現成 WASM。
- 40 張對照資料中 34 張有直接候選且已核對資料及 Lua 存在；6 張（#4、#11、#23、#24、#25、#30）缺候選，未以其他卡冒充。4 張使用實驗 ID 拷貝原型腳本以區分卡面，同名與 AI 行為待測。
- 已實際執行資料轉換產出 4,630,993 字元 HTML；完整大檔寫入 GitHub 遇 HTTP/2 body error，改成小型 index.html 啟動器，在使用者瀏覽器載入固定原始 HTML、進行本機轉換，可儲存生成 HTML。原始引擎未重新編譯。同事的引擎沒有使用。
- 已建立卡牌資料對照 card-map.json、LICENSE、README；原有 41 張 WebP 素材保留，牌組為雙方 34 張，單人 AI；尚未整合線上開房。部分 UI 仍英文，未確認完整 04 歷史裁定。未執行實際瀏覽器、手機或整局測試，未部署。
- 試用方式：下載 [分支 ZIP](https://github.com/Phoenixes-Marketing/phoenixes-duel/archive/refs/heads/experiment/goat-web-v0.1.zip)，解壓縮全部檔案，開 index.html 載入規則引擎，進入遊戲。若網路擋下載，使用啟動器內的指定原始檔備援。此版不應合併 main。
- 下一步：實際桌面/手機測試、補缺 6 張資料與腳本、對照正本、驗證 4 個試驗 ID、04 裁定，之後才接多人連線。保留 AGPL 授權聲明，發布前確認相應原始碼與公司素材授權。

## 10. V0.2 — 40 張完整牌組與繁體中文介面
- 使用者回報 V0.1 網頁實際可操作，基本出牌、選牌、點選動畫、效果有執行。此為使用者實測回饋，不代表全部裁定通過。
- Google Drive 來源資料夾 1WOvKMk8oiqe6dIE06cw6khfMBq64KHcT：清單含 41 個 PNG（00 卡背、01–40 卡面），編號完整。已驗證清單及大小，未逐張辨識圖內文字或比對 WebP 像素。圖檔不缺；沿用先前備份的 WebP，不另上傳原始 PNG。
- 原本缺少的六張已以 Project Ignis/CardScripts 的原型 Lua 加入（Exarion Universe、Fiber Jar、The Forceful Sentry、Confiscation、Change of Heart、Painful Choice）；逐張來源與 blob SHA 記在 card-map.json。數值與派系取自同事參考版，新增腳本/04 歷史裁定待實測。
- 原本 OCGCore WASM 不改，雙方固定 40 張，卡圖映射 40/40；額外牙寶衍生物仍用文字呈現（使用者提供的 00–40 不含衍生物）。
- 主要選單、階段、區域、出勤、攻擊、連鎖、選擇、屬性、難度、勝負、回合與常見動態提示繁體中文化，使用封王術語。已加入 221 固定詞及動態翻譯規則。罕見提示、原始錯誤或引擎日誌可能仍有外文；待實測修漏。
- 已在 Code Mode 以固定上游 HTML 實行 patch 並生成 4,634,591 字元，40 個不同牌組 ID 及 40 卡圖映射，GitHub 讀回確認。尚未執行 V0.2 瀏覽器對局。實驗分支 index commit 20b84fb9481ab6fdfc684af6513ca3504f7422b4；README commit 886bda8c8c2977372da661984f05b75b6c60ddbf。
- 更新既有 experiment/goat-web-v0.1 分支供既有 Pages 設定使用；未改 Pages 設定或驗證實際部署狀態。原抽卡網站、同事參考分支不變。下一步實測新增 6 張及中文漏譯，再進行多人連線及視覺改善。
