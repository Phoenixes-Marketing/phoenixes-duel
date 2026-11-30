const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const baseURL = process.env.PHX_URL || "http://127.0.0.1:4174/";
const root = path.resolve(__dirname, "..");
const artifacts = path.join(root, "artifacts");
const browserPath = [
  process.env.PHX_BROWSER,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find((candidate) => candidate && fs.existsSync(candidate));
fs.mkdirSync(artifacts, { recursive: true });

async function openHome(context, label) {
  const page = await context.newPage();
  const engineRequests = [];
  const problems = [];
  page.on("request", (request) => {
    const url = request.url();
    if (/engine\/chunks|goat-simulador|cdn\.jsdelivr/.test(url)) engineRequests.push(url);
  });
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto(baseURL, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "開始單人對戰", exact: true }).waitFor({ timeout: 30_000 });
  assert.match(await page.title(), /V0\.6\.5/);
  assert.equal(engineRequests.filter((url) => /engine\/chunks/.test(url)).length, 27);
  assert.equal(engineRequests.filter((url) => /goat-simulador|cdn\.jsdelivr/.test(url)).length, 0, "不應改走外部引擎備援");
  assert.equal(problems.filter((text) => /anchor missing|V0\.6 anchor mismatch|原始檔版本不符/.test(text)).length, 0);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 1, `${label} 首頁發生 ${overflow}px 橫向溢出`);
  await page.screenshot({ path: path.join(artifacts, `${label}-home.png`) });
  return { page, problems };
}

async function startDuel(page, { waitForPlayable = true } = {}) {
  for (let attempt = 0; attempt < (waitForPlayable ? 3 : 1); attempt += 1) {
    if (attempt) {
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "開始單人對戰", exact: true }).waitFor({ timeout: 30_000 });
    }
    await page.getByRole("button", { name: "開始單人對戰", exact: true }).click();
    const novice = page.getByRole("button", { name: "新手", exact: true });
    if (await novice.isVisible()) await novice.click();
    await page.getByRole("button", { name: "開始決鬥", exact: true }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#cardLayer .card")].some((card) => {
      const rect = card.getBoundingClientRect();
      return rect.width > 1 && rect.height > 1 && getComputedStyle(card).display !== "none";
    }), null, { timeout: 30_000 });
    if (!waitForPlayable) return;
    try {
      await page.waitForFunction(() => document.querySelector("#cardLayer .card.playable, #cardLayer .card.usable"), null, { timeout: 35_000 });
      return;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
}

(async () => {
  assert.ok(browserPath, "找不到可用的 Edge 或 Chrome");
  const browser = await chromium.launch({ headless: true, executablePath: browserPath });
  try {
    const desktop = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const desktopRun = await openHome(desktop, "desktop");
    await startDuel(desktopRun.page);

    const fixedLayers = await desktopRun.page.evaluate(() => ({
      phases: document.getElementById("phases")?.parentElement?.classList.contains("divider"),
      prompt: document.getElementById("prompt")?.parentElement === document.body,
      controls: document.getElementById("controles")?.parentElement?.classList.contains("divider"),
    }));
    assert.deepEqual(fixedLayers, { phases: true, prompt: true, controls: true });
    const phaseFlow = await desktopRun.page.evaluate(() => ({
      direction: getComputedStyle(document.getElementById("phases")).flexDirection,
      labels: [...document.querySelectorAll("#phases .ph")].map((phase) => phase.textContent.trim()),
    }));
    assert.equal(phaseFlow.direction, "row", "中央階段流程仍是直向排列");
    assert.deepEqual(phaseFlow.labels, ["抽牌", "準備", "主要 1", "戰鬥", "主要 2", "結束"], "中央階段流程文字不正確");
    const desktopGrid = await desktopRun.page.locator("#grid").evaluate((element) => element.getBoundingClientRect().toJSON());
    assert.ok(desktopGrid.width >= 1280 * 0.6 && desktopGrid.height >= 720 * 0.5, `桌機牌桌佔比過小，頁面空白過多：${JSON.stringify(desktopGrid)}`);
    assert.equal(await desktopRun.page.locator('#grid .slot[data-zone="field"], #grid .slot[data-zone="extra"]').count(), 0, "場地區與額外牌組區仍然佔位");
    const flatBoard = await desktopRun.page.evaluate(() => ({
      planeTransform: getComputedStyle(document.getElementById("plane")).transform,
      tilt: getComputedStyle(document.documentElement).getPropertyValue("--tilt").trim(),
      labelDisplay: getComputedStyle(document.querySelector("#grid .slot.empty-label"), "::after").display,
    }));
    assert.equal(flatBoard.tilt, "0deg", "牌桌仍保留斜角視角");
    assert.doesNotMatch(flatBoard.planeTransform, /matrix3d/, "牌桌仍使用 3D 傾斜轉換");
    assert.equal(flatBoard.labelDisplay, "none", "場地格仍顯示工作區／魔陷區文字");
    const boardLayout = await desktopRun.page.evaluate(() => {
      const grid = document.getElementById("grid");
      const owners = [...new Set([...grid.querySelectorAll('.slot[data-zone="m"]')].map((slot) => slot.dataset.owner))];
      const gravesOutside = owners.every((owner) => {
        const monsters = [...grid.querySelectorAll(`.slot[data-owner="${owner}"][data-zone="m"]`)].map((slot) => slot.getBoundingClientRect());
        const grave = grid.querySelector(`.slot[data-owner="${owner}"][data-zone="gy"]`)?.getBoundingClientRect();
        return grave && (grave.left < Math.min(...monsters.map((monster) => monster.left)) || grave.left > Math.max(...monsters.map((monster) => monster.left)));
      });
      const banishes = [...grid.querySelectorAll('.slot[data-zone="banish"]')].map((slot) => slot.getBoundingClientRect());
      const monsterRows = [...grid.querySelectorAll('.slot[data-zone="m"]')].map((slot) => slot.getBoundingClientRect());
      const horizontalBanish = banishes.length === 2 && banishes.every((slot) => slot.width > slot.height);
      const banishCorners = Math.min(...banishes.map((slot) => slot.top)) < Math.min(...monsterRows.map((slot) => slot.top))
        && Math.max(...banishes.map((slot) => slot.bottom)) > Math.max(...monsterRows.map((slot) => slot.bottom));
      const opponent = [...document.querySelectorAll("#cardLayer .card:not(.mine)")].find((card) => {
        const rect = card.getBoundingClientRect();
        return rect.width > 1 && rect.height > 1;
      });
      const rotation = Number(opponent?.style.transform.match(/rotateZ\(([-\d.]+)deg\)/)?.[1] || 0);
      return { columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length, gravesOutside, horizontalBanish, banishCorners, rotation };
    });
    assert.equal(boardLayout.columns, 7, "牌桌沒有恢復七欄配置");
    assert.equal(boardLayout.gravesOutside, true, "休假區沒有維持在工作區外側");
    assert.equal(boardLayout.horizontalBanish, true, "辭退區沒有使用橫向卡形");
    assert.equal(boardLayout.banishCorners, true, "雙方辭退區沒有放在左下／右上的鏡像角落");
    assert.ok(Math.abs(boardLayout.rotation) >= 150, `對手卡牌方向沒有反轉：${boardLayout.rotation}`);
    const cornerLayout = await desktopRun.page.evaluate(() => {
      const grid = document.getElementById("grid").getBoundingClientRect();
      const stage = document.getElementById("stage").getBoundingClientRect();
      const opp = document.getElementById("lpOpp").getBoundingClientRect();
      const me = document.getElementById("lpMe").getBoundingClientRect();
      const banishes = [...document.querySelectorAll('.slot[data-zone="banish"]')].map((slot) => slot.getBoundingClientRect());
      const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      return {
        oppCorner: document.getElementById("lpOpp").parentElement?.classList.contains("phx-lp-opp"),
        meCorner: document.getElementById("lpMe").parentElement?.classList.contains("phx-lp-me"),
        clear: banishes.every((banish) => !overlaps(opp, banish) && !overlaps(me, banish)),
        verticalDelta: Math.abs((grid.top - stage.top) - (stage.bottom - grid.bottom)),
      };
    });
    assert.equal(cornerLayout.oppCorner, true, "對手生命值未放入右上空白角落");
    assert.equal(cornerLayout.meCorner, true, "我方生命值未放入左下空白角落");
    assert.equal(cornerLayout.clear, true, "生命值與辭退區發生重疊");
    assert.ok(cornerLayout.verticalDelta <= 3, `牌桌上下沒有置中：差 ${cornerLayout.verticalDelta}px`);

    await desktopRun.page.evaluate(() => {
      document.getElementById("zoneview").style.display = "flex";
      document.body.classList.add("phx-selecting");
    });
    await desktopRun.page.locator("#zoneview").click({ position: { x: 4, y: 4 } });
    await desktopRun.page.locator("#zoneview").waitFor({ state: "hidden" });
    assert.equal(await desktopRun.page.locator("#phx-zone-reopen").isVisible(), true, "選牌視窗點空白後沒有縮小入口");
    await desktopRun.page.locator("#phx-zone-reopen").click();
    assert.equal(await desktopRun.page.locator("#zoneview").isVisible(), true, "縮小後無法返回選牌視窗");
    await desktopRun.page.evaluate(() => {
      document.body.classList.remove("phx-selecting");
      document.getElementById("zoneview").style.display = "none";
    });

    const firstPlayable = desktopRun.page.locator("#cardLayer .card.playable, #cardLayer .card.usable").first();
    await firstPlayable.click();
    await desktopRun.page.locator("#choice").waitFor({ state: "visible" });
    let actions = desktopRun.page.locator("#choice button");
    assert.equal((await actions.allTextContents()).some((text) => /取消/.test(text)), false, "卡牌操作選單不應保留取消列");
    await desktopRun.page.locator("#stage").click({ position: { x: 5, y: 100 } });
    await desktopRun.page.locator("#choice").waitFor({ state: "hidden" });
    await firstPlayable.click();
    await desktopRun.page.locator("#choice").waitFor({ state: "visible" });
    actions = desktopRun.page.locator("#choice button");
    const actionTexts = await actions.allTextContents();
    const preferred = ["蓋放", "裏側守備表示", "通常出勤", "特殊出勤", "發動"];
    const chosen = preferred.find((name) => actionTexts.some((text) => text.includes(name)));
    assert.ok(chosen, `沒有可執行的卡牌操作：${actionTexts.join(" / ")}`);
    await actions.filter({ hasText: chosen }).first().click();

    let places = desktopRun.page.locator("#grid .slot.phx-place-target");
    if (await places.count()) {
      await desktopRun.page.locator("#stage").click({ position: { x: 5, y: 100 } });
      await desktopRun.page.waitForFunction(() => !document.querySelector("#grid .slot.phx-place-target"));
      assert.equal(await desktopRun.page.locator("#phx-decision").count(), 0, "點空白處後仍留在未送出的放置動作");

      await firstPlayable.click();
      await desktopRun.page.locator("#choice").waitFor({ state: "visible" });
      actions = desktopRun.page.locator("#choice button");
      await actions.filter({ hasText: chosen }).first().click();
      places = desktopRun.page.locator("#grid .slot.phx-place-target");
      await places.first().click();
      await desktopRun.page.locator("#phx-decision .phx-no").click();
      await desktopRun.page.waitForFunction(() => !document.querySelector("#grid .slot.phx-place-target"));

      await firstPlayable.click();
      await desktopRun.page.locator("#choice").waitFor({ state: "visible" });
      actions = desktopRun.page.locator("#choice button");
      await actions.filter({ hasText: chosen }).first().click();
      places = desktopRun.page.locator("#grid .slot.phx-place-target");
      const chosenPlace = places.first();
      const placeRect = await chosenPlace.evaluate((element) => element.getBoundingClientRect().toJSON());
      await chosenPlace.click();
      const decisionRect = await desktopRun.page.locator("#phx-decision").evaluate((element) => element.getBoundingClientRect().toJSON());
      assert.ok(Math.abs((decisionRect.left + decisionRect.width / 2) - (placeRect.left + placeRect.width / 2)) < placeRect.width * 1.8, "✓／× 沒有出現在選擇目標旁邊");
      assert.equal(await desktopRun.page.locator("#phx-intent-arrow").evaluate((element) => getComputedStyle(element, "::before").display), "none", "箭頭仍顯示多餘文字");
      await desktopRun.page.screenshot({ path: path.join(artifacts, "desktop-place-selection.png") });
      await desktopRun.page.locator("#phx-decision .phx-ok").click();
    }

    const prompt = desktopRun.page.locator("#prompt");
    await prompt.waitFor({ state: "visible", timeout: 5_000 }).catch(() => {});
    if (await prompt.isVisible()) {
      const rect = await prompt.evaluate((element) => element.getBoundingClientRect().toJSON());
      assert.ok(rect.left >= 0 && rect.right <= 1280 && rect.top >= 0 && rect.bottom <= 720, "操作提示超出桌面視窗");
      assert.ok(rect.right >= 1240 && rect.bottom >= 650, `系統提示未依使用者配置放在右下區域：${JSON.stringify(rect)}`);
      const closePrompt = prompt.locator(".phx-prompt-close");
      if (await closePrompt.count()) {
        await closePrompt.click();
        assert.equal(await prompt.evaluate((element) => element.classList.contains("phx-collapsed")), true, "提示框無法收起");
        await closePrompt.click();
      }
      const options = prompt.locator("button");
      if (await options.count()) await options.nth(Math.floor((await options.count()) / 2)).click();
    }
    await desktopRun.page.waitForTimeout(1_500);
    const ownSet = desktopRun.page.locator("#cardLayer .card.mine.facedown:not(.enMonton):not(.in-hand)");
    if (/蓋放|裏側守備表示/.test(chosen)) {
      await ownSet.first().waitFor({ state: "visible", timeout: 10_000 });
      const setGhost = await ownSet.first().evaluate((element) => ({
        animation: getComputedStyle(element.querySelector(".face.back"), "::after").animationName,
        background: getComputedStyle(element.querySelector(".face.back"), "::after").backgroundImage,
        inset: getComputedStyle(element.querySelector(".face.back"), "::after").inset,
      }));
      assert.match(setGhost.animation, /phxOwnFaceBreath/);
      assert.notEqual(setGhost.background, "none", "我方蓋卡沒有半透明正面卡圖");
      assert.equal(setGhost.inset, "0px", "我方蓋卡的半透明正面卡圖沒有鋪滿卡面");
    }
    const controls = desktopRun.page.locator("#controles");
    await controls.waitFor({ state: "visible", timeout: 10_000 });
    const controlRect = await controls.evaluate((element) => element.getBoundingClientRect().toJSON());
    assert.ok(controlRect.left >= 0 && controlRect.right <= 1280 && controlRect.top >= 0 && controlRect.bottom <= 720, "階段控制超出桌面視窗");
    const phaseRect = await desktopRun.page.locator("#phases").evaluate((element) => element.getBoundingClientRect().toJSON());
    assert.equal(await controls.evaluate((element) => getComputedStyle(element).flexDirection), "row", "下一階段與結束回合不是水平排列");
    assert.ok(Math.abs((phaseRect.top + phaseRect.height / 2) - (controlRect.top + controlRect.height / 2)) <= 1, "階段展示與階段操作的中心線沒有水平對齊");
    if (await desktopRun.page.locator("#btnFase").isVisible()) {
      const phaseBefore = await desktopRun.page.locator("#phases .ph.on").allTextContents();
      const nextBefore = await desktopRun.page.locator("#btnFaseTxt").innerText();
      await desktopRun.page.locator("#btnFase").click();
      await desktopRun.page.waitForFunction(({ phase, next }) => {
        const current = [...document.querySelectorAll("#phases .ph.on")].map((element) => element.textContent);
        return JSON.stringify(current) !== JSON.stringify(phase) || document.getElementById("btnFaseTxt")?.innerText !== next;
      }, { phase: phaseBefore, next: nextBefore }, { timeout: 20_000 });
    }
    await desktopRun.page.screenshot({ path: path.join(artifacts, "desktop-duel.png") });
    assert.equal(desktopRun.problems.filter((text) => /anchor missing|V0\.6 anchor mismatch|原始檔版本不符/.test(text)).length, 0);
    await desktop.close();

    const mobile = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    const mobileRun = await openHome(mobile, "mobile-landscape");
    await startDuel(mobileRun.page, { waitForPlayable: false });
    const mobileLayout = await mobileRun.page.evaluate(() => {
      const grid = document.getElementById("grid").getBoundingClientRect();
      const hand = [...document.querySelectorAll("#cardLayer .card.in-hand.mine")].filter((card) => {
        const rect = card.getBoundingClientRect();
        return rect.width > 1 && rect.height > 1;
      }).map((card) => card.getBoundingClientRect());
      const visibleRatio = hand.length ? Math.min(...hand.map((rect) => Math.max(0, Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top)) / rect.height)) : 0;
      return { grid: grid.toJSON(), visibleRatio };
    });
    assert.ok(mobileLayout.grid.width >= 844 * 0.55 && mobileLayout.grid.height >= 390 * 0.5, "手機牌桌佔比過小，頁面空白過多");
    assert.ok(mobileLayout.visibleRatio >= 0.7, `手機手牌可見比例不足：${mobileLayout.visibleRatio}`);
    await mobileRun.page.locator("#cardLayer .card.in-hand.mine").first().click();
    await mobileRun.page.waitForFunction(() => document.body.classList.contains("phx-detail-open"));
    await mobileRun.page.waitForTimeout(250);
    const sideRect = await mobileRun.page.locator("#side").evaluate((element) => element.getBoundingClientRect().toJSON());
    assert.ok(sideRect.left >= 0 && sideRect.right <= 844 && sideRect.top >= 0 && sideRect.bottom <= 390, `手機卡牌資訊面板超出視窗：${JSON.stringify(sideRect)}`);
    await mobileRun.page.screenshot({ path: path.join(artifacts, "mobile-landscape-duel.png") });
    await mobileRun.page.locator("#phxDetailClose").click();
    assert.equal(await mobileRun.page.evaluate(() => document.body.classList.contains("phx-detail-open")), false);
    const mobileOverflow = await mobileRun.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(mobileOverflow <= 1, `手機對局發生 ${mobileOverflow}px 橫向溢出`);
    assert.equal(mobileRun.problems.filter((text) => /anchor missing|V0\.6 anchor mismatch|原始檔版本不符/.test(text)).length, 0);
    await mobile.close();

    console.log("OK: 桌機與手機橫向已載入同站引擎並進入實際對局");
    console.log(`Screenshots: ${artifacts}`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
