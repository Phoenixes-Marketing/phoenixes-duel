const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const baseURL = process.env.PHX_URL || "http://127.0.0.1:4174/";
const artifacts = path.resolve(__dirname, "..", "artifacts");
fs.mkdirSync(artifacts, { recursive: true });
const browserPath = [
  process.env.PHX_BROWSER,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find((candidate) => candidate && fs.existsSync(candidate));

async function startDuel(page) {
  await page.goto(baseURL, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "開始單人對戰", exact: true }).waitFor({ timeout: 30_000 });
  await page.getByRole("button", { name: "開始單人對戰", exact: true }).click();
  const novice = page.getByRole("button", { name: "新手", exact: true });
  if (await novice.isVisible()) await novice.click();
  await page.getByRole("button", { name: "開始決鬥", exact: true }).click();
  await page.waitForFunction(() => document.querySelector("#grid .slot"), null, { timeout: 30_000 });
}

(async () => {
  assert.ok(browserPath, "找不到可用的 Edge 或 Chrome");
  const browser = await chromium.launch({ headless: true, executablePath: browserPath });
  try {
    for (const viewport of [{ width: 2410, height: 1100 }, { width: 1130, height: 800 }]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      await startDuel(page);
      const before = await page.evaluate(() => {
        const grid = document.getElementById("grid").getBoundingClientRect();
        const row = [...document.querySelectorAll('#grid .slot[data-owner="1"][data-zone="m"]')]
          .map((slot) => slot.getBoundingClientRect()).sort((a, b) => a.left - b.left);
        const lp = document.querySelector("#grid .phx-lp-opp .lp").getBoundingClientRect();
        const active = document.querySelector("#phases .on, #phases .active");
        const passive = [...document.querySelectorAll("#phases > *")].find((item) => item !== active);
        const activeRect = active.getBoundingClientRect();
        const passiveRect = passive.getBoundingClientRect();
        active.classList.remove("on", "active");
        passive.classList.add("on");
        const activeAfter = active.getBoundingClientRect();
        const passiveAfter = passive.getBoundingClientRect();
        passive.classList.remove("on");
        active.classList.add("on");
        const contextBlocked = !document.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        return {
          grid: grid.toJSON(),
          slotWidth: row[0].width,
          gap: row[1].left - row[0].right,
          lp: lp.toJSON(),
          phaseFont: parseFloat(getComputedStyle(active).fontSize),
          activeStable: Math.abs(activeRect.x - activeAfter.x) < .1 && Math.abs(activeRect.y - activeAfter.y) < .1
            && Math.abs(activeRect.width - activeAfter.width) < .1 && Math.abs(activeRect.height - activeAfter.height) < .1,
          passiveStable: Math.abs(passiveRect.x - passiveAfter.x) < .1 && Math.abs(passiveRect.y - passiveAfter.y) < .1
            && Math.abs(passiveRect.width - passiveAfter.width) < .1 && Math.abs(passiveRect.height - passiveAfter.height) < .1,
          contextBlocked,
          imagesProtected: [...document.images].every((img) => img.draggable === false),
        };
      });
      assert.ok(Math.abs(before.grid.top - (viewport.height - before.grid.bottom)) <= 3, `${viewport.width}×${viewport.height} 牌桌未垂直置中：${JSON.stringify(before.grid)}`);
      assert.ok(before.lp.left >= before.grid.left - 1 && before.lp.right <= before.grid.right + 1, `${viewport.width}×${viewport.height} 對手生命值超出牌桌`);
      const boardScale = before.slotWidth / 145;
      assert.ok(Math.abs(before.gap - 20 * boardScale) <= 1, `${viewport.width}×${viewport.height} 格距不是校準後的 20：${before.gap}`);
      assert.ok(before.phaseFont >= 14, `${viewport.width}×${viewport.height} 階段文字過小：${before.phaseFont}`);
      assert.ok(before.activeStable && before.passiveStable, "目前階段變色時按鈕發生位移或縮放");
      assert.ok(before.contextBlocked, "整頁右鍵仍可開啟");
      assert.ok(before.imagesProtected, "仍有卡圖可以原生拖曳");
      await page.screenshot({ path: path.join(artifacts, `responsive-${viewport.width}x${viewport.height}.png`) });

      await page.evaluate(() => document.body.classList.add("phx-side-collapsed"));
      await page.waitForTimeout(100);
      const centered = await page.locator("#grid").evaluate((grid) => {
        const rect = grid.getBoundingClientRect();
        return Math.abs((rect.left + rect.width / 2) - innerWidth / 2);
      });
      assert.ok(centered <= 1.5, `${viewport.width}×${viewport.height} 收起卡牌資訊後牌桌未置中：${centered}`);
      await context.close();
    }
    console.log("OK: 2410×1100 與 1130×800 維持校準比例、格距、生命值邊界與收合置中");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
