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
assert.match(index, /DUEL SYSTEM V0\.6\.0/);
assert.match(index, /setTimeout\(finish,900\)/);
assert.match(index, /repeat\(7,var\(--colw\)\)/);
assert.match(index, /phxOwnSetBreath/);
assert.doesNotMatch(index, /PHX finish anchor missing if\(chosen\.length/);

console.log(`OK: 27 段引擎 ${source.length.toLocaleString()} bytes，SHA-1 ${actual}`);
console.log("OK: V0.6.0 操作與介面補丁存在");
