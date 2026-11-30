const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const baseURL = process.env.PHX_URL || "http://127.0.0.1:4174/layout-lab.html";
const browserPath = [
  process.env.PHX_BROWSER,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find((candidate) => candidate && fs.existsSync(candidate));

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: browserPath });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const problems = [];
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto(baseURL, { waitUntil: "networkidle" });
  assert.match(await page.title(), /牌桌配置實驗室/);
  assert.deepEqual(await page.locator("#canvas").evaluate((element) => [element.offsetWidth, element.offsetHeight]), [1600, 900]);
  assert.deepEqual(await page.locator(".phase-btn").allTextContents(), ["抽牌", "準備", "主要 1", "戰鬥", "主要 2", "結束"]);
  assert.equal(await page.locator(".phase-btn.current").textContent(), "主要 1");
  assert.equal(await page.locator("[data-zone-key]").count(), 28);
  assert.equal(await page.locator(".zone-handle").count(), 28);
  assert.equal(await page.locator("input[type=range]").count(), 51);
  assert.equal(await page.locator("#gridOverlay").isVisible(), true);
  assert.deepEqual(await page.locator("#turnActions button").allTextContents(), ["進入下一階段", "結束回合"]);
  assert.equal(await page.locator("#promptBox").isVisible(), true);

  const before = await page.locator("#board").boundingBox();
  await page.locator('input[type=range][data-key="zoneW"]').evaluate((input) => {
    input.value = "190";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const after = await page.locator("#board").boundingBox();
  assert.ok(after.width > before.width, "卡格寬度調整後，牌桌應同步放大");

  await page.locator('input[type=range][data-zone-prop="x"]').evaluate((input) => {
    input.value = "35";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.match(await page.locator('[data-zone-key="zone-0"]').evaluate((element) => element.style.translate), /^35px/);

  await page.locator('input[type=range][data-key="boardScale"]').evaluate((input) => {
    input.value = "0.75";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.equal(await page.locator("#board").evaluate((element) => element.style.transform), "scale(0.75)");

  await page.locator('.phase-btn[data-phase="BP"]').click();
  assert.equal(await page.locator(".phase-btn.current").textContent(), "戰鬥");
  assert.equal(problems.length, 0, problems.join("\n"));

  await browser.close();
  console.log("layout lab smoke: ok");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
