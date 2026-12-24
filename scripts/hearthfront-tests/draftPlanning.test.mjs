import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/draftPlanning.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { moveDraftPlacement, returnDraftPlacement, attackTargetHint } =
  sandbox.exports;
const gary = { id: "gary", name: "Gary" },
  steve = { id: "steve", name: "Steve" };
const plan = {
  placements: [{ card_id: "gary", lane: 0 }],
  orders: { gary: "attack", steve: "guard" },
  items: [
    { card_id: "ward", target_id: "gary" },
    { card_id: "potion", target_id: "steve" },
  ],
};
test("moving a draft character changes only its lane, preserving paid orders and attached items", () => {
  const moved = moveDraftPlacement(plan, [gary, steve, null, null], "gary", 3);
  assert.equal(moved.placements[0].lane, 3);
  assert.equal(moved.orders, plan.orders);
  assert.equal(moved.items, plan.items);
  assert.equal(
    plan.placements[0].lane,
    0,
    "the previous draft remains immutable",
  );
});
test("movement cannot change a previous-round character, enter an occupied lane, or leave the board", () => {
  const board = [gary, steve, null, null];
  assert.equal(moveDraftPlacement(plan, board, "steve", 2), plan);
  for (const lane of [-1, 0, 1, 4, 1.5, NaN])
    assert.equal(moveDraftPlacement(plan, board, "gary", lane), plan);
});
test("returning a new character refunds its placement, order, and target items while preserving other plans", () => {
  const returned = returnDraftPlacement(plan, "gary");
  assert.equal(returned.placements.length, 0);
  assert.equal(returned.orders.gary, undefined);
  assert.equal(returned.orders.steve, "guard");
  assert.deepEqual(
    Array.from(returned.items, (item) => item.card_id),
    ["potion"],
  );
  assert.equal(
    returnDraftPlacement(plan, "steve"),
    plan,
    "existing characters must use Retreat instead",
  );
  assert.equal(plan.items.length, 2);
});
test("attack guidance names the visible opponent without claiming to know its hidden plan", () => {
  assert.match(
    attackTargetHint(1, steve),
    /Lane 2 at reveal: Steve if still there; fort if empty/,
  );
  assert.match(
    attackTargetHint(3, null),
    /Lane 4 at reveal: an enemy played here, or their fort if empty/,
  );
});
