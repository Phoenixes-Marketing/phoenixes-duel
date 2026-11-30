const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const expected = index.match(/const EXPECTED="([a-f0-9]{40})"/)?.[1];
assert.ok(expected, "找不到引擎版本雜湊");

const chunkDir = path.join(root, "engine", "chunks");
const names = fs.readdirSync(chunkDir).filter((name) => name.endsWith(".part")).sort();
assert.equal(names.length, 27, "同站引擎必須維持 27 段");
for (let i = 0; i < names.length; i += 1) {
  assert.equal(names[i], `engine-${String(i).padStart(2, "0")}.part`);
}

const source = Buffer.concat(names.map((name) => fs.readFileSync(path.join(chunkDir, name))));
const header = Buffer.from(`blob ${source.length}\0`);
const actual = crypto.createHash("sha1").update(header).update(source).digest("hex");
assert.equal(actual, expected, "27 段重組後與固定 OCGCore 原始檔不同；請檢查換行轉換");

assert.match(index, /function phxDuelUI10\(h\)/);
assert.match(index, /function phxDuelUI12\(h\)/);
assert.match(index, /replaceAll\('V0\.6\.1','V0\.6\.2'\)/);
assert.match(index, /function phxDuelUI13\(h\)/);
assert.match(index, /replaceAll\('V0\.6\.2','V0\.6\.3'\)/);
assert.match(index, /function phxDuelUI14\(h\)/);
assert.match(index, /replaceAll\('V0\.6\.3','V0\.6\.4'\)/);
assert.match(index, /function phxDuelUI11\(h\)/);
assert.match(index, /Math\.max\(1800,Math\.min\(3400/);
assert.match(index, /repeat\(7,var\(--colw\)\)/);
assert.match(index, /repeat\(7,var\(--colw\)\)!important/);
assert.match(index, /phxOwnSetBreath/);
assert.match(index, /function phxBeginPlace\(places,onConfirm\)/);
assert.match(index, /phx-intent-arrow/);
assert.match(index, /發動這張卡的玩家從自己的牌組選 5 張/);
assert.match(index, /function phxEffectChoice\(raw,fallbackCode,index=0\)/);
assert.match(index, /請依完整效果內容選擇/);
assert.match(index, /id=\"phx-zone-search\"/);
assert.match(index, /bottom:18px!important/);
assert.match(index, /function phxPreviewAttack\(card,index,send,m\)/);
assert.match(index, /function phxRunIdleAction\(card,o\)/);
assert.match(index, /phxOwnFaceBreath/);
assert.match(index, /--tilt:0deg!important/);
assert.match(index, /function popDamage\(\)\{/);
assert.match(index, /phx-card-damage/);
assert.match(index, /__phxDirectActivateUid/);
assert.match(index, /if\(!mine\)rz\+=180;if\(loc===32\)rz\+=90/);
assert.match(index, /data-zone="banish"\]\{transform:rotate\(90deg\)/);
assert.match(index, /grid-template-rows:132px 132px 54px 132px 132px/);
assert.match(index, /divider\.append\(phases,controls\)/);
assert.match(index, /\.contable::before\{display:none!important\}/);
assert.match(index, /--phx-row:132px;--phx-river:72px/);
assert.match(index, /--mano-mia:1\.44!important/);
assert.match(index, /phxOwnFaceBreath14/);
assert.match(index, /phx-banished/);
assert.match(index, /const hidden=loc===32\?true/);
assert.match(index, /phxDirectAttack="1"/);
assert.match(index, /blanks\[0\]\.appendChild\(lpOpp\)/);
assert.match(index, /phx-side-collapsed/);
assert.match(index, /new MutationObserver\(mount\)/);
assert.match(index, /\+"  \/  "\+/);
assert.match(index, /fullscreenchange/);
assert.match(index, /退出全螢幕/);
assert.match(index, /flex-direction:row!important/);
assert.match(index, /phx-lp-corner/);
assert.match(index, /badge\.textContent=data\.attack\+"\/"\+data\.defense/);
assert.match(index, /mask-image:none!important/);
const engineText = source.toString("utf8");
assert.match(engineText, /c97077563\.lua/);
assert.match(engineText, /Duel\.SpecialSummonStep\(tc,0,tp,tp,false,false,POS_FACEUP_ATTACK\)/);
assert.match(engineText, /c:SetCardTarget\(tc\)/);
assert.doesNotMatch(index, /PHX finish anchor missing if\(chosen\.length/);

console.log(`OK: 27 段引擎 ${source.length.toLocaleString()} bytes，SHA-1 ${actual}`);
console.log("OK: V0.6.4 放大牌桌、中央階段列、蓋卡切換與操作定位存在");
