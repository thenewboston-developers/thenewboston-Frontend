import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
const modules = new Map();
function loadModule(filename) {
  if (modules.has(filename)) return modules.get(filename);
  const exports = {};
  const context = vm.createContext({
    exports,
    require: (name) => {
      if (name.endsWith(".css")) return {};
      return name.startsWith("./")
        ? loadModule(`${name.slice(2)}.ts`)
        : require(name);
    },
  });
  vm.runInContext(
    ts.transpileModule(
      readFileSync(new URL(`../../src/pages/Hearthfront/${filename}`, import.meta.url), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          jsx: ts.JsxEmit.ReactJSX,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText,
    context,
  );
  modules.set(filename, exports);
  return exports;
}

const { worldImageManifest } = loadModule("worldImageManifest.ts");
const { worldImageSources, worldImageWidths, worldKeepBackground } = loadModule(
  "worldImageSources.ts",
);

function readAsset(url) {
  return readFileSync(
    new URL(`../../public/static/hearthfront/${url.slice("/static/hearthfront/".length)}`, import.meta.url),
  );
}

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
  assert.fail("Expected lossy WebP dimensions");
}

test("world delivery artwork preserves composition with accurate dimensions and small downloads", () => {
  const limits = { 320: 25_000, 640: 100_000, 1024: 230_000, 1536: 450_000 };
  assert.equal(Object.keys(worldImageManifest).length, 5);
  for (const filename of Object.keys(worldImageManifest)) {
    const sources = worldImageSources(filename);
    const original = readAsset(sources.original);
    // Read the original file so replacing artwork cannot leave stale dimensions.
    const originalSize = filename.endsWith(".webp")
      ? webpDimensions(original)
      : {
          width: original.readUInt32BE(16),
          height: original.readUInt32BE(20),
        };
    assert.equal(sources.width, originalSize.width);
    assert.equal(sources.height, originalSize.height);
    const candidates = sources.srcSet.split(", ");
    assert.equal(candidates.length, worldImageWidths.length);
    for (const [index, candidate] of candidates.entries()) {
      const [url, descriptor] = candidate.split(" ");
      const width = worldImageWidths[index];
      assert.equal(descriptor, `${width}w`);
      assert.match(url, /-[a-f0-9]{12}-\d+\.webp$/);
      const bytes = readAsset(url);
      const dimensions = webpDimensions(bytes);
      assert.equal(dimensions.width, width);
      assert.equal(
        dimensions.height,
        Math.round((sources.height * width) / sources.width),
        `${filename} should be resized without cropping`,
      );
      assert.ok(bytes.length < limits[width], `${url} exceeds its byte budget`);
      if (filename.endsWith(".png")) {
        assert.ok(bytes.length < original.length / 5);
      } else {
        const maxFraction = { 320: 0.1, 640: 0.25, 1024: 0.5, 1536: 0.85 };
        assert.ok(
          bytes.length < original.length * maxFraction[width],
          `${url} should save bytes compared with the full-size WebP`,
        );
      }
    }
  }
  // The runtime backdrop must track the same version as the responsive manifest,
  // otherwise result/pack backdrops keep downloading stale artwork.
  const hero1024 = worldImageSources("woodland-keep-hero.png")
    .srcSet.split(", ")
    .find((candidate) => candidate.endsWith(" 1024w"))
    .split(" ")[0];
  assert.equal(worldKeepBackground(), `url("${hero1024}")`);
});

test("Alliance and Workshop scenes use responsive sources and retain the original fallback", () => {
  const { default: WorldSceneArt } = loadModule("WorldSceneArt.tsx");
  for (const filename of ["alliance-camp-v1.webp", "workshop-forge-v1.webp"]) {
    const markup = renderToStaticMarkup(
      React.createElement(WorldSceneArt, {
        filename,
        className: "alliance-hero-art",
      }),
    );
    assert.ok(markup.includes(`src="/static/hearthfront/images/world/${filename}"`));
    assert.ok(markup.includes(worldImageSources(filename).srcSet));
    assert.match(markup, /width="1983" height="793"/);
    assert.match(markup, /fetchPriority="high"/);
    assert.match(markup, /decoding="async"/);
  }
});

test("Keep art retains mobile art direction and an original fallback", () => {
  const { FortArt } = loadModule("Art.tsx");
  const markup = renderToStaticMarkup(React.createElement(FortArt));
  assert.match(markup, /media="\(max-width: 650px\)" type="image\/webp"/);
  assert.match(markup, /player-fort-[a-f0-9]{12}-320\.webp/);
  assert.match(markup, /woodland-keep-hero-[a-f0-9]{12}-1536\.webp/);
  assert.match(
    markup,
    /src="\/static\/hearthfront\/images\/world\/woodland-keep-hero\.png"/,
  );
  assert.match(markup, /fetchPriority="high"/);
  assert.match(markup, /width="1672" height="941"/);
});

test("custom fort URLs bypass static delivery variants in Keep and battle", () => {
  const { FortArt } = loadModule("Art.tsx");
  const { default: FortStronghold } = loadModule("BattleFort.tsx");
  const src = "/api/profile/images/fort/42/?version=7";
  for (const element of [
    React.createElement(FortArt, { src, name: "My fort" }),
    React.createElement(FortStronghold, {
      side: "player",
      imageUrl: src,
      health: 25,
      deckCount: 12,
      handCount: 3,
    }),
  ]) {
    const markup = renderToStaticMarkup(element);
    assert.ok(markup.includes(`src="${src}"`));
    assert.ok(!markup.includes("images/world/"));
    assert.ok(!markup.includes("srcSet="));
  }
});

test("battle forts load responsive artwork with original image fallbacks", () => {
  const { default: FortStronghold } = loadModule("BattleFort.tsx");
  for (const side of ["player", "opponent"]) {
    const markup = renderToStaticMarkup(
      React.createElement(FortStronghold, {
        side,
        health: 25,
        deckCount: 12,
        handCount: 3,
      }),
    );
    const name = side === "player" ? "player" : "enemy";
    assert.ok(markup.includes(`/static/hearthfront/images/world/responsive/${name}-fort-`));
    assert.ok(markup.includes(`src="/static/hearthfront/images/world/${name}-fort.png"`));
    assert.match(markup, /width="1536" height="1024"/);
    assert.match(markup, /decoding="async"/);
  }
});
