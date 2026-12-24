import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/levelProgress.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { levelProgress, cardLevelStats, LEVEL_BONUSES, LEVEL_THRESHOLDS } =
  sandbox.exports;
const campaignSandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/campaign.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  campaignSandbox,
);
const { catalogCard } = campaignSandbox.exports;

test("progress uses XP earned within the current level, not lifetime XP", () => {
  const progress = levelProgress(5, 2);
  assert.equal(progress.earned, 2);
  assert.equal(progress.required, 5);
  assert.equal(progress.remaining, 3);
  assert.equal(progress.percent, 40);
  assert.equal(
    progress.description,
    "Level 2: 2 of 5 XP earned toward level 3; 3 XP needed.",
  );
});

test("each new level starts with an empty meter using its own XP requirement", () => {
  for (const [xp, level, required] of [
    [0, 1, 3],
    [3, 2, 5],
    [8, 3, 7],
    [15, 4, 9],
    [24, 5, 11],
    [35, 6, 13],
    [48, 7, 15],
    [63, 8, 17],
    [80, 9, 19],
  ]) {
    const progress = levelProgress(xp);
    assert.equal(progress.level, level);
    assert.equal(progress.earned, 0);
    assert.equal(progress.required, required);
    assert.equal(progress.percent, 0);
    assert.equal(progress.remaining, required);
  }
  assert.equal(levelProgress(23).remaining, 1);
});

test("maximum level stays full with no invented next level even when XP keeps growing", () => {
  for (const xp of [99, 100, 1000]) {
    const progress = levelProgress(xp);
    assert.equal(progress.level, 10);
    assert.equal(progress.maxed, true);
    assert.equal(progress.percent, 100);
    assert.equal(progress.remaining, 0);
    assert.equal(progress.description, "Level 10 — maximum level reached.");
  }
  assert.equal(levelProgress(98).level, 9);
  assert.equal(levelProgress(98).remaining, 1);
  assert.equal(levelProgress(1000, 99).level, 10);
});

test("saved higher levels are preserved and incomplete metadata cannot produce invalid fill", () => {
  assert.equal(levelProgress(0, 4).level, 4);
  assert.equal(levelProgress(0, 4).earned, 0);
  assert.equal(levelProgress(30, 2).percent, 100);
  assert.equal(levelProgress(-1).percent, 0);
  assert.equal(levelProgress(NaN).percent, 0);
});

test("level preview thresholds and bonuses match the authoritative server rules", () => {
  const rules = JSON.parse(readFileSync(new URL('./fixtures/rules.json', import.meta.url), 'utf8'));
  const tuple = name => rules[name];
  assert.deepEqual(
    JSON.parse(JSON.stringify(LEVEL_THRESHOLDS)),
    tuple("XP_THRESHOLDS"),
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(LEVEL_BONUSES)),
    tuple("LEVEL_BONUSES"),
  );
});

const gary = {
  id: "gary-copy",
  definition_id: "gary-the-gnome",
  name: "Gary the Gnome",
  type: "character",
  base_health: 3,
  base_attack: 2,
  level: 5,
  xp: 24,
  max_health: 5,
  health: 1,
  attack: 3,
  effective_attack: 7,
  match_attack_bonus: 4,
  round_boost: 2,
  play_cost: 1,
  attack_cost: 1,
};

test("preview shows every permanent level without carrying over wounds or battle buffs", () => {
  const before = JSON.stringify(gary);
  const levels = cardLevelStats(gary);
  assert.equal(levels.length, 10);
  assert.equal(levels[0].attack, 2);
  assert.equal(levels[0].maxHealth, 3);
  assert.equal(levels[2].maxHealth, 4);
  assert.equal(levels[2].healthGain, 0);
  assert.equal(levels[2].attackGain, 0);
  assert.equal(levels[4].attack, 3);
  assert.equal(levels[4].maxHealth, 5);
  assert.equal(levels.filter((level) => level.current).length, 1);
  assert.equal(levels[4].current, true);
  assert.equal(levels[9].attack, 5);
  assert.equal(levels[9].maxHealth, 8);
  assert.equal(JSON.stringify(gary), before);
});

test("catalog cards have no current copy and old snapshots derive their original base stats", () => {
  const catalog = {
    ...gary,
    id: gary.definition_id,
    level: undefined,
    xp: undefined,
    attack: 2,
    max_health: 3,
  };
  assert.equal(
    cardLevelStats(catalog).some((level) => level.current),
    false,
  );
  assert.equal(
    cardLevelStats(catalogCard(catalog)).some((level) => level.current),
    false,
  );
  const old = { ...gary, base_attack: undefined, base_health: undefined };
  assert.equal(cardLevelStats(old)[0].attack, 2);
  assert.equal(cardLevelStats(old)[0].maxHealth, 3);
  assert.equal(
    cardLevelStats({ ...gary, level: 10, xp: 900 })[9].current,
    true,
  );
  assert.equal(cardLevelStats({ ...gary, type: "item" }).length, 0);
});

const require = createRequire(import.meta.url);
const componentSandbox = vm.createContext({
  exports: {},
  require: (name) =>
    name.endsWith(".css")
      ? {}
      : ({
          "./levelProgress": sandbox.exports,
          "./Art": {},
          "./campaign": {},
          "./cardText": {},
        }[name] ?? require(name)),
});
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/Card.tsx", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText,
  componentSandbox,
);
const { CardLevelStats } = componentSandbox.exports;

test("card details label the current level, total XP, and the level with no stat increase", () => {
  const markup = renderToStaticMarkup(
    React.createElement(CardLevelStats, { card: gary }),
  );
  assert.match(markup, /Stats by level/);
  assert.match(markup, /11 more XP to level 6/);
  assert.match(markup, /lifetime total/);
  assert.equal((markup.match(/class="is-current"/g) ?? []).length, 1);
  assert.match(markup, /<th scope="row">5<span[^>]+>Current<\/span>/);
  assert.match(markup, /No stat change/);
  assert.match(markup, /attack cost stays 1 energy/);
  const item = renderToStaticMarkup(
    React.createElement(CardLevelStats, { card: { type: "item" } }),
  );
  assert.match(item, /Items do not gain XP or levels/);
  assert.doesNotMatch(item, /<table/);
  const catalog = renderToStaticMarkup(
    React.createElement(CardLevelStats, {
      card: { ...gary, xp: undefined, level: undefined },
    }),
  );
  assert.doesNotMatch(catalog, />Current</);
  const chapterCatalog = renderToStaticMarkup(
    React.createElement(CardLevelStats, { card: catalogCard(gary) }),
  );
  assert.doesNotMatch(chapterCatalog, />Current<|more XP to level/);
});
