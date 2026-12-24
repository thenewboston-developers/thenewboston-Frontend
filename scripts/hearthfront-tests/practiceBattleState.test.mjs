import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(
      new URL("../../src/pages/Hearthfront/practiceBattleState.ts", import.meta.url),
      "utf8",
    ),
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
  PRACTICE_CARDS,
  initialPracticeState,
  practiceReducer,
  practiceTargetLane,
  canLockPractice,
} = sandbox.exports;

function playRoundOne() {
  let state = initialPracticeState();
  state = practiceReducer(state, { type: "select", card: "gary" });
  state = practiceReducer(state, { type: "place", lane: 0 });
  return practiceReducer(state, { type: "lock" });
}

function playRoundTwo() {
  let state = practiceReducer(playRoundOne(), { type: "continue" });
  state = practiceReducer(state, { type: "select", card: "steve" });
  state = practiceReducer(state, { type: "place", lane: 2 });
  state = practiceReducer(state, {
    type: "order",
    card: "gary",
    order: "guard",
  });
  return practiceReducer(state, { type: "lock" });
}

function playRoundThree() {
  let state = practiceReducer(playRoundTwo(), { type: "continue" });
  state = practiceReducer(state, {
    type: "order",
    card: "steve",
    order: "attack",
  });
  state = practiceReducer(state, {
    type: "order",
    card: "gary",
    order: "guard",
  });
  return practiceReducer(state, { type: "lock" });
}

test("practice card stats and starting fort health agree with the game catalog", () => {
  const rules = JSON.parse(readFileSync(new URL('./fixtures/rules.json', import.meta.url), 'utf8'));
  assert.equal(initialPracticeState().enemyHealth, rules.FORT_HEALTH);
  for (const character of Object.values(PRACTICE_CARDS)) {
    const definition = rules.practiceCards[character.definitionId];
    assert.ok(definition, character.definitionId);
    assert.deepEqual([character.name, character.playCost, character.attackCost, character.attack, character.health, character.element], definition);
  }
});

test("round one requires an affordable selection and the highlighted own lane before locking", () => {
  let state = initialPracticeState();
  assert.equal(state.energy, 1);
  assert.equal(practiceTargetLane(state), null);
  assert.equal(canLockPractice(state), false);
  for (const action of [
    { type: "select", card: "steve" },
    { type: "place", lane: 0 },
    { type: "order", card: "gary", order: "attack" },
    { type: "lock" },
  ])
    assert.strictEqual(practiceReducer(state, action), state);

  state = practiceReducer(state, { type: "select", card: "gary" });
  assert.equal(practiceTargetLane(state), 0);
  assert.strictEqual(practiceReducer(state, { type: "place", lane: 1 }), state);
  assert.strictEqual(practiceReducer(state, { type: "place", lane: 4 }), state);
  const unplaced = state;
  state = practiceReducer(state, { type: "place", lane: 0 });
  assert.equal(unplaced.lanes[0], null, "input state is never mutated");
  assert.equal(state.lanes[0], "gary");
  assert.equal(state.energy, 0);
  assert.equal(state.orders.gary, "rest");
  assert.equal(canLockPractice(state), true);
  assert.strictEqual(
    practiceReducer(state, { type: "order", card: "gary", order: "attack" }),
    state,
  );
  state = practiceReducer(state, { type: "lock" });
  assert.equal(state.step, "result-one");
  assert.equal(state.enemyPresent, true);
  assert.equal(state.enemyHealth, 25);
  assert.equal(state.garyHealth, 3);
  assert.strictEqual(
    practiceReducer(state, { type: "lock" }),
    state,
    "a duplicate lock cannot resolve twice",
  );
});

test("a new round grants fresh energy and teaches placement plus Guard within that budget", () => {
  let state = practiceReducer(playRoundOne(), { type: "continue" });
  assert.equal(state.round, 2);
  assert.equal(state.energy, 2);
  assert.equal(state.orders.gary, "rest");
  state = practiceReducer(state, { type: "select", card: "steve" });
  assert.equal(practiceTargetLane(state), 2);
  state = practiceReducer(state, { type: "place", lane: 2 });
  assert.equal(state.energy, 1);
  assert.equal(state.orders.steve, "rest");
  assert.equal(canLockPractice(state), false);
  state = practiceReducer(state, {
    type: "order",
    card: "gary",
    order: "guard",
  });
  assert.equal(state.energy, 0);
  assert.equal(canLockPractice(state), true);
  assert.strictEqual(
    practiceReducer(state, { type: "order", card: "gary", order: "guard" }),
    state,
  );
  state = practiceReducer(state, { type: "lock" });
  assert.equal(
    state.garyHealth,
    2,
    "Guard halves the same-element 2 damage to 1",
  );
  assert.equal(
    state.enemyHealth,
    25,
    "Steve rests unless explicitly ordered to attack",
  );
});

test("round three resets previous Guard and resolves both plans without inventing a victory", () => {
  let state = practiceReducer(playRoundTwo(), { type: "continue" });
  assert.equal(state.energy, 3);
  assert.equal(state.orders.gary, "rest");
  assert.equal(state.orders.steve, "rest");
  state = practiceReducer(state, {
    type: "order",
    card: "steve",
    order: "attack",
  });
  assert.equal(state.energy, 2);
  assert.equal(
    state.enemyHealth,
    25,
    "orders do not cause damage before locking",
  );
  state = practiceReducer(state, {
    type: "order",
    card: "gary",
    order: "guard",
  });
  assert.equal(state.energy, 1, "the lesson permits unspent energy");
  assert.equal(state.garyHealth, 2);
  state = practiceReducer(state, { type: "lock" });
  assert.equal(state.step, "complete");
  assert.equal(
    state.enemyHealth,
    22,
    "an open lane takes Steve's actual 3 attack",
  );
  assert.equal(
    state.garyHealth,
    1,
    "the enemy attacks during the same resolution",
  );
  assert.equal(canLockPractice(state), false);
  assert.strictEqual(practiceReducer(state, { type: "lock" }), state);
  assert.strictEqual(practiceReducer(state, { type: "continue" }), state);
});

test("restart creates a clean lesson after completion or at any intermediate step", () => {
  const completed = playRoundThree();
  for (const state of [completed, playRoundOne(), playRoundTwo()]) {
    const restarted = practiceReducer(state, { type: "restart" });
    assert.deepEqual(restarted, initialPracticeState());
    assert.notStrictEqual(restarted.lanes, state.lanes);
    assert.notStrictEqual(restarted.orders, state.orders);
  }
  assert.equal(
    completed.enemyHealth,
    22,
    "restarting does not mutate the previous state",
  );
});
