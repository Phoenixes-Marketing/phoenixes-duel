# Phoenixes Duel — V0.2 技術實驗

40 張固定牌組已配置，繁體中文化主要操作、大廳、提示、區域與回合。原本 OCGCore WASM 保留。尚未完成新增效果、完整 04 裁定、手機及多人對戰測試。

來源：Goat Format Simulator commit 12c0f5ec3a5a4049d5c8d9f0c21fbf31df803f35（AGPL-3.0-or-later），完整來源 https://github.com/cecco2003/goat-format-simulator/tree/12c0f5ec3a5a4049d5c8d9f0c21fbf31df803f35 。
補充六張 Lua 原型：Project Ignis CardScripts（Copyright 2020 Project Ignis contributors，AGPL-3.0-or-later；https://github.com/ProjectIgnis/CardScripts）。各腳本 blob SHA 與來源路徑見 card-map.json；修改與補充腳本完整保留在 index.html。兩方固定 40 張，新增卡數據依同事參考版，Google Drive 已確認 00–40 PNG 清單齊全，未逐張讀取圖內文字。沿用既有 WebP，未另行公開原始 PNG。衍生物仍文字顯示。

靜態驗證：直接以固定來源 HTML 執行 patch，生成 4634591 字元，40 個不同牌組 ID、40 個卡圖映射、221 個固定翻譯詞及動態翻譯。未執行實際對局，部分罕見訊息/引擎原始錯誤仍可能未翻譯；新增 Lua 相容性需真機對局驗證。04 與 2005 規則差異未完成核對。不要視為正式版。

透過既有獨立 Pages 網址進入試玩（若設定仍指向本分支）。不修改原抽卡專案。
