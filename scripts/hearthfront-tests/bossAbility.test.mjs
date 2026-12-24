import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/bossAbility.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { bossStatus, printedAttack, surgeTargetId } = sandbox.exports;
const card = (id, attack, extra = {}) => ({ id, attack, ...extra });

test("Neural Surge targets printed Attack, leftmost on ties, like the engine", () => {
  const lanes = [
    card("boosted", 2, { round_boost: 2 }),
    card("tiffany", 5),
    null,
    card("priya", 5),
  ];
  assert.equal(surgeTargetId(lanes), "tiffany");
  // A match bonus is printed on the card; this round's Rage Brew is not.
  assert.equal(printedAttack(card("linda", 3, { match_attack_bonus: 3 })), 6);
  assert.equal(
    surgeTargetId([card("gary", 2), card("linda", 3, { match_attack_bonus: 3 })]),
    "linda",
  );
});

test("retreating characters leave before the surge and an empty lineup has no target", () => {
  const lanes = [card("gary", 2), card("tiffany", 5)];
  assert.equal(surgeTargetId(lanes, { tiffany: "retreat" }), "gary");
  assert.equal(surgeTargetId(lanes, { tiffany: "retreat", gary: "retreat" }), null);
  assert.equal(surgeTargetId([null, null, null, null]), null);
});

test("boss status explains each ability's current state", () => {
  assert.equal(
    bossStatus({ ability: "grand_finale", amount: 1, threshold: 12, active: false }),
    "Finale at 12 fort health",
  );
  assert.equal(
    bossStatus({ ability: "grand_finale", amount: 1, threshold: 12, active: true }),
    "Finale underway · +1 Attack",
  );
  assert.equal(
    bossStatus({ ability: "orbital_barrier", amount: 2, lane: 2 }),
    "Barrier on lane 3 · −2 damage",
  );
  assert.equal(
    bossStatus({ ability: "neural_surge", amount: 3, surging: true }),
    "Surging this round · 3 damage",
  );
  assert.equal(
    bossStatus({ ability: "neural_surge", amount: 3, surging: false }),
    "Charging · surges next round",
  );
});
