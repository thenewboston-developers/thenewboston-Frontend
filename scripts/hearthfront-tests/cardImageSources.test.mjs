import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function loadModule(filename, imports = {}) {
  const context = vm.createContext({
    exports: {},
    require: (name) => {
      assert.ok(imports[name], `Unexpected import ${name}`);
      return imports[name];
    },
  });
  vm.runInContext(
    ts.transpileModule(
      readFileSync(new URL(`../../src/pages/Hearthfront/${filename}.ts`, import.meta.url), "utf8"),
      { compilerOptions: { module: ts.ModuleKind.CommonJS } },
    ).outputText,
    context,
  );
  return context.exports;
}

const portraits = loadModule("characterPortraits");
const manifest = loadModule("cardImageManifest");
const { cardImageSources, cardImageWidths } = loadModule("cardImageSources", {
  "./cardImageManifest": manifest,
});

// The preparation script emits lossy WebP. Read its encoded dimensions to
// catch a missing resize or an incorrect width descriptor in the source set.
function webpDimensions(bytes) {
  assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
  assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
  for (let offset = 12; offset + 8 < bytes.length;) {
    const chunkSize = bytes.readUInt32LE(offset + 4);
    if (bytes.subarray(offset, offset + 4).toString() === "VP8 ") {
      return {
        width: bytes.readUInt16LE(offset + 14) & 0x3fff,
        height: bytes.readUInt16LE(offset + 16) & 0x3fff,
      };
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  assert.fail("Expected a lossy WebP image chunk");
}

test("every mapped portrait has small, correctly sized responsive artwork", () => {
  const limits = { 256: 45_000, 512: 130_000, 1024: 420_000 };
  const uniqueOriginals = new Set();
  for (const [item, mapping] of [
    [false, portraits.characterPortraits],
    [true, portraits.itemPortraits],
  ]) {
    for (const filename of new Set(Object.values(mapping))) {
      const sources = cardImageSources(filename, item);
      assert.ok(sources.srcSet, `${filename} needs delivery artwork`);
      const originalBytes = readFileSync(
        new URL(
          `../../public/static/hearthfront/${sources.original.slice("/static/hearthfront/".length)}`,
          import.meta.url,
        ),
      );
      uniqueOriginals.add(sources.original);
      const candidates = sources.srcSet.split(", ");
      assert.equal(candidates.length, cardImageWidths.length);
      for (const [index, candidate] of candidates.entries()) {
        const [url, descriptor] = candidate.split(" ");
        const width = cardImageWidths[index];
        assert.equal(descriptor, `${width}w`);
        const bytes = readFileSync(
          new URL(`../../public/static/hearthfront/${url.slice("/static/hearthfront/".length)}`, import.meta.url),
        );
        const dimensions = webpDimensions(bytes);
        assert.equal(dimensions.width, width, filename);
        assert.ok(
          dimensions.height === width || dimensions.height === width * 0.75,
          `${filename} must retain its original aspect ratio`,
        );
        assert.ok(
          bytes.length < limits[width],
          `${filename} exceeds its ${width}px delivery budget`,
        );
        if (width === 512) {
          assert.equal(sources.src, url);
          assert.ok(
            bytes.length < originalBytes.length / 2,
            `${filename} should save card download bytes`,
          );
        }
      }
    }
  }
  assert.equal(
    Object.keys(manifest.cardImageManifest).length,
    uniqueOriginals.size,
  );
});

test("legacy names retain the same optimized artwork as their current names", () => {
  for (const [legacy, current] of [
    ["Big Doug the Innkeeper", "Rufus the Doofus"],
    ["Frank the Dwarf", "Frank the Tank"],
    ["Marcus the Tidecaller", "Nico the Reefrunner"],
    ["Howard the Tax Collector", "Terence the Mindweaver"],
  ]) {
    assert.equal(
      cardImageSources(portraits.characterPortraits[legacy]).srcSet,
      cardImageSources(portraits.characterPortraits[current]).srcSet,
    );
  }
});

test("unprepared new artwork uses its original source", () => {
  const sources = cardImageSources("future-card.png", true);
  assert.equal(sources.src, "/static/hearthfront/images/items/future-card.png");
  assert.equal(sources.src, sources.original);
  assert.equal(sources.srcSet, undefined);
});
