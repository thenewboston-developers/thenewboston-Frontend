import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/cardText.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { cardLore, cardSkill } = sandbox.exports;

test("a character's lore and ability are independent, including edition cards", () => {
  const healer = {
    name: "Cheese Face",
    type: "character",
    description: "Aged to perfection. In no particular hurry.",
    ability: "rest_two",
  };
  assert.equal(cardLore(healer), healer.description);
  assert.equal(cardSkill(healer), "Rest restores 2 health.");
  assert.match(
    cardSkill({ ...healer, ability: "death_attack" }),
    /While on the board.*\+1 Attack this match per fallen character/,
  );
  assert.equal(cardSkill({ ...healer, ability: null }), null);
});

test("item effects use the actual effect type and amount without replacing lore", () => {
  const item = {
    name: "Repair Gel",
    type: "item",
    description: "Smells like mint. Tastes like a voided warranty.",
    item_type: "heal",
    amount: 5,
  };
  assert.equal(cardLore(item), item.description);
  assert.equal(cardSkill(item), "Restore 5 health during this battle.");
  assert.equal(cardSkill(item, true), "Restore 5 health.");
  assert.equal(
    cardSkill({ ...item, item_type: "boost", amount: 2 }),
    "+2 Attack this round.",
  );
  assert.equal(
    cardSkill({ ...item, item_type: "shield", amount: 3 }),
    "Absorb 3 damage this round, after Guard.",
  );
  assert.equal(
    cardSkill({ ...item, item_type: "shield", amount: 3 }, true),
    "Absorb 3 damage this round.",
  );
  assert.equal(cardSkill({ ...item, item_type: "unknown" }), null);
});

test("missing descriptions do not turn a mechanic into lore", () => {
  const card = {
    name: "Old companion",
    type: "character",
    ability: "rest_two",
  };
  assert.equal(cardLore(card), "Old companion has a story still to tell.");
  assert.equal(cardSkill(card), "Rest restores 2 health.");
});
