import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const root = new URL("../../", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("./fixtures/edition-art-assets.json", import.meta.url), "utf8"));
const context = vm.createContext({ exports: {} });
vm.runInContext(ts.transpileModule(
  readFileSync(new URL("../../src/pages/Hearthfront/characterPortraits.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText, context);

test("every new edition card resolves to its own committed delivery artwork", () => {
  assert.equal(manifest.assets.length, 96);
  const hashes = new Set();
  for (const edition of ["oddwick", "starfall", "neon-nexus"]) {
    assert.equal(manifest.assets.filter((asset) => asset.edition === edition).length, 32);
  }
  for (const asset of manifest.assets) {
    const directory = asset.type === "item" ? "items" : "characters";
    const map = asset.type === "item" ? context.exports.itemPortraits : context.exports.characterPortraits;
    assert.equal(asset.asset, `public/static/hearthfront/images/${directory}/${map[asset.name]}`, asset.name);
    const bytes = readFileSync(new URL(asset.asset, root));
    assert.equal(bytes.subarray(0, 4).toString(), "RIFF", asset.name);
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP", asset.name);
    assert.ok(bytes.length < 1_000_000, `${asset.name} artwork is too large for card delivery`);
    const hash = createHash("sha256").update(bytes).digest("hex");
    assert.ok(!hashes.has(hash), `${asset.name} reuses another card's artwork`);
    hashes.add(hash);
  }
});

test("all chapter destinations and public crest assets are packaged", () => {
  for (const edition of ["hearthlands", "oddwick", "starfall", "neon-nexus"]) {
    assert.match(readFileSync(new URL(`public/static/hearthfront/images/crests/${edition}.svg`, root), "utf8"), /<svg/);
    if (edition !== "hearthlands") {
      const bytes = readFileSync(new URL(`public/static/hearthfront/images/editions/${edition}-hero.webp`, root));
      assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    }
  }
});
