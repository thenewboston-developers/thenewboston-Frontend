import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/battleTeaching.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const {
  nextRoundEnergy,
  playEnergyMessage,
  plannedOrders,
  deploymentEnergyHint,
} = sandbox.exports;

test("next-round guidance respects the eight-energy cap, even deep into a battle", () => {
  assert.equal(nextRoundEnergy(1), 2);
  assert.equal(nextRoundEnergy(7), 8);
  assert.equal(nextRoundEnergy(8), 8);
  assert.equal(nextRoundEnergy(20), 8);
});

test("unaffordable play explains actual cost, current balance and a fresh next-round allowance", () => {
  assert.equal(
    playEnergyMessage({ name: "Brenda", play_cost: 3 }, 2, 2),
    "Brenda costs 3 energy to play; you have 2. Next round starts with 3 energy. Unused energy does not carry over.",
  );
  assert.match(
    playEnergyMessage({ name: "Brenda", play_cost: 3 }, 0, 10),
    /you have 0\. Next round starts with 8 energy/,
  );
});

test("the plan recap includes default Rest and ignores off-board orders", () => {
  const result = plannedOrders(
    [{ id: "steve" }, null, { id: "brenda" }, { id: "gary" }],
    { brenda: "attack", gary: "guard", removed: "retreat" },
  );
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    attack: 1,
    guard: 1,
    rest: 1,
    retreat: 0,
  });
  assert.equal(plannedOrders([{ id: "steve" }], {}).rest, 1);
});

test("an expensive opening hand explains how to advance, without promising the next round can afford it", () => {
  assert.equal(
    deploymentEnergyHint(
      [{ type: "character", play_cost: 3 }],
      [null, null, null, null],
      1,
      1,
    ),
    "Your cheapest character costs 3 energy; you have 1. Engage to reach round 2 with 2 energy. Unused energy does not carry over.",
  );
  assert.match(
    deploymentEnergyHint([{ type: "character", play_cost: 3 }], [null], 0, 10),
    /round 11 with 8 energy/,
  );
});

test("deployment advice accounts for affordable characters and items needing a target", () => {
  const expensive = { type: "character", play_cost: 3 };
  assert.equal(
    deploymentEnergyHint(
      [expensive, { type: "character", play_cost: 1 }],
      [null],
      1,
      1,
    ),
    null,
  );
  assert.equal(
    deploymentEnergyHint([expensive], [{ id: "steve" }], 1, 1),
    null,
  );
  assert.match(
    deploymentEnergyHint([{ type: "item", play_cost: 2 }], [null], 1, 1),
    /Items need a friendly character.*Engage to reach round 2/,
  );
  assert.match(
    deploymentEnergyHint([], [null], 8, 12),
    /hand and board are empty.*round 13 with 8 energy/,
  );
  assert.ok(
    deploymentEnergyHint(
      [expensive, { type: "item", play_cost: 1 }],
      [null],
      1,
      1,
    ),
  );
});
