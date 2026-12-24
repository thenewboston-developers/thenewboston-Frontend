import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/battleOrders.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { orderCost, canAffordOrder } = sandbox.exports;

test("switching an already paid attack refunds that character's energy before affordability", () => {
  assert.equal(canAffordOrder(3, "attack", "guard", 0), true);
  assert.equal(canAffordOrder(3, "attack", "attack", 0), true);
  assert.equal(canAffordOrder(3, "guard", "attack", 1), false);
  assert.equal(canAffordOrder(3, "guard", "attack", 2), true);
  const remainingAfterGuard =
    0 + orderCost(3, "attack") - orderCost(3, "guard");
  assert.equal(remainingAfterGuard, 2);
  assert.equal(canAffordOrder(3, "guard", "attack", remainingAfterGuard), true);
});

test("another character's commitment cannot be refunded to pay for a new attack", () => {
  assert.equal(canAffordOrder(2, undefined, "attack", 0), false);
  assert.equal(canAffordOrder(2, "rest", "guard", 0), false);
  assert.equal(canAffordOrder(2, "rest", "attack", 1), false);
  assert.equal(canAffordOrder(2, "rest", "attack", 2), true);
});

test("default Rest and Retreat stay free, including with all energy committed", () => {
  assert.equal(orderCost(3), 0);
  for (const previous of [undefined, "rest", "retreat", "guard", "attack"]) {
    assert.equal(canAffordOrder(3, previous, "rest", 0), true);
    assert.equal(canAffordOrder(3, previous, "retreat", 0), true);
  }
  assert.equal(orderCost(3, "rest"), 0);
  assert.equal(orderCost(3, "retreat"), 0);
});
