import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/battleDrop.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { getHandDropAction } = sandbox.exports;
const plain = (value) => JSON.parse(JSON.stringify(value));
const character = (id) => ({ id, type: "character", play_cost: 2, health: 4 });
const item = (id, item_type = "heal") => ({
  id,
  type: "item",
  play_cost: 1,
  item_type,
});
function context() {
  return {
    hand: [
      item("potion-a"),
      item("potion-b"),
      item("ward", "shield"),
      item("brew", "boost"),
      character("newcomer"),
    ],
    board: [character("friendly-a"), character("friendly-b"), null, null],
    plan: { placements: [], items: [], orders: {} },
    remainingEnergy: 5,
    enabled: true,
  };
}

test("an item attaches to an existing or newly placed friendly character", () => {
  const state = context();
  assert.deepEqual(plain(getHandDropAction(state, "potion-a", 0)), {
    type: "attachment",
    card_id: "potion-a",
    target_id: "friendly-a",
  });
  state.plan.placements.push({ card_id: "newcomer", lane: 2 });
  state.board[2] = state.hand.find((card) => card.id === "newcomer");
  state.remainingEnergy -= 2;
  const before = structuredClone(state);
  assert.deepEqual(plain(getHandDropAction(state, "ward", 2)), {
    type: "attachment",
    card_id: "ward",
    target_id: "newcomer",
  });
  assert.deepEqual(state, before);
});

test("items cannot target empty lanes, noncharacters, or targets outside the friendly board", () => {
  const state = context();
  for (const lane of [2, 3, -1, 4, 1.5, NaN])
    assert.equal(getHandDropAction(state, "potion-a", lane).type, "invalid");
  state.board[2] = item("not-a-character");
  assert.equal(getHandDropAction(state, "potion-a", 2).type, "invalid");
  const enemyLane = state.board.findIndex(
    (card) => card?.id === "enemy-character",
  );
  assert.equal(getHandDropAction(state, "potion-a", enemyLane).type, "invalid");
});

test("each item type has one slot per character while different slots and targets remain legal", () => {
  const state = context();
  state.plan.items.push({ card_id: "potion-a", target_id: "friendly-a" });
  state.remainingEnergy -= 1;
  const duplicate = getHandDropAction(state, "potion-b", 0);
  assert.equal(duplicate.type, "invalid");
  assert.match(duplicate.message, /One item of each type/);
  assert.equal(getHandDropAction(state, "potion-b", 1).type, "attachment");
  assert.equal(getHandDropAction(state, "ward", 0).type, "attachment");
  assert.equal(getHandDropAction(state, "brew", 0).type, "attachment");
});

test("an item is single-use and must be in hand with enough uncommitted energy", () => {
  const state = context();
  state.plan.items.push({ card_id: "potion-a", target_id: "friendly-a" });
  assert.equal(getHandDropAction(state, "potion-a", 1).type, "invalid");
  assert.equal(getHandDropAction(state, "foreign-item", 1).type, "invalid");
  state.remainingEnergy = 0;
  assert.match(
    getHandDropAction(state, "ward", 1).message,
    /Not enough energy/,
  );
  state.remainingEnergy = 1;
  assert.equal(getHandDropAction(state, "ward", 1).type, "attachment");
  state.enabled = false;
  assert.equal(getHandDropAction(state, "ward", 1).type, "invalid");
});

test("character drops still require an empty lane and sufficient energy", () => {
  const state = context();
  assert.deepEqual(plain(getHandDropAction(state, "newcomer", 2)), {
    type: "placement",
    card_id: "newcomer",
    lane: 2,
  });
  assert.equal(getHandDropAction(state, "newcomer", 0).type, "invalid");
  state.remainingEnergy = 1;
  assert.equal(getHandDropAction(state, "newcomer", 2).type, "invalid");
  state.remainingEnergy = 2;
  state.plan.placements.push({ card_id: "newcomer", lane: 3 });
  assert.equal(getHandDropAction(state, "newcomer", 2).type, "invalid");
});
