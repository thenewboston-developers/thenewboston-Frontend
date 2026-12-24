import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(
      new URL("../../src/pages/Hearthfront/attackPresentation.ts", import.meta.url),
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
const { buildAttackStrikes, getAttackImpactSummary, getLandedDamage } =
  sandbox.exports;
const plain = (value) => JSON.parse(JSON.stringify(value));
const attack = (details = {}) => ({
  type: "attack",
  round: 1,
  message: "Attack",
  ...details,
});

test("four attack points produce four separate impacts and incremental HP loss", () => {
  const event = attack({ raw_damage: 4, amount: 4, health_lost: 4 });
  const untouched = structuredClone(event);
  const strikes = buildAttackStrikes(event);
  assert.equal(strikes.length, 4);
  assert.deepEqual(
    plain(strikes.map((strike) => strike.impactMs)),
    [360, 510, 660, 810],
  );
  for (const [index, strike] of strikes.entries()) {
    assert.equal(strike.index, index);
    assert.equal(strike.kind, "damage");
    assert.equal(strike.impactMs - strike.launchMs, 300);
    assert.equal(getLandedDamage(event, strike.impactMs - 1), index);
    assert.equal(getLandedDamage(event, strike.impactMs), index + 1);
  }
  assert.equal(getLandedDamage(event, 1100), 4);
  assert.deepEqual(event, untouched);
});

test("one point stays one projectile, while zero raw damage stays empty", () => {
  assert.deepEqual(plain(buildAttackStrikes(attack({ amount: 1 }))), [
    { index: 0, launchMs: 60, impactMs: 360, kind: "damage" },
  ]);
  const zero = attack({ raw_damage: 0, amount: 0, health_lost: 0 });
  assert.equal(buildAttackStrikes(zero).length, 0);
  assert.equal(getLandedDamage(zero, 1100), 0);
  assert.equal(
    buildAttackStrikes(attack({ raw_damage: 0, amount: 4 })).length,
    0,
  );
  assert.equal(
    buildAttackStrikes({ ...zero, type: "guard", amount: 1 }).length,
    0,
  );
});

test("Guard then Ward consume separate points before actual damage lands", () => {
  const event = attack({
    raw_damage: 8,
    guard_prevented: 4,
    shield_absorbed: 3,
    amount: 1,
    health_lost: 1,
  });
  const strikes = buildAttackStrikes(event);
  assert.deepEqual(plain(strikes.map((strike) => strike.kind)), [
    "guard",
    "guard",
    "guard",
    "guard",
    "shield",
    "shield",
    "shield",
    "damage",
  ]);
  assert.equal(getLandedDamage(event, strikes[6].impactMs), 0);
  assert.equal(getLandedDamage(event, strikes[7].impactMs), 1);
  assert.deepEqual(plain(getAttackImpactSummary(event, 1100)), {
    total: 8,
    landed: 8,
    damage: 1,
    barrier: 0,
    guard: 4,
    shield: 3,
    overkill: 0,
  });

  const wardOnly = attack({ raw_damage: 4, shield_absorbed: 4, amount: 0 });
  assert.equal(buildAttackStrikes(wardOnly).length, 4);
  assert.equal(getAttackImpactSummary(wardOnly, 1100).shield, 4);
  assert.equal(getLandedDamage(wardOnly, 1100), 0);

  const guardOnly = attack({ raw_damage: 5, guard_prevented: 2, amount: 3 });
  assert.equal(getAttackImpactSummary(guardOnly, 1100).guard, 2);
  assert.equal(getLandedDamage(guardOnly, 1100), 3);
});

test("a boss barrier stops its points before Guard, Ward, and damage", () => {
  const event = attack({
    raw_damage: 5,
    barrier_prevented: 2,
    guard_prevented: 1,
    amount: 2,
    health_lost: 2,
  });
  assert.deepEqual(plain(buildAttackStrikes(event).map((strike) => strike.kind)), [
    "barrier",
    "barrier",
    "guard",
    "damage",
    "damage",
  ]);
  const summary = getAttackImpactSummary(event, 1100);
  assert.equal(summary.barrier, 2);
  assert.equal(summary.damage, 2);
  // Without a recorded amount, the barrier still removes its own points.
  const legacy = attack({ raw_damage: 4, barrier_prevented: 2 });
  assert.equal(getLandedDamage(legacy, 1100), 2);
});

test("overkill cannot remove extra HP and health snapshots support older events", () => {
  for (const health of [
    { health_before: 2, health_after: 0 },
    { health_before: 2, health_lost: 2 },
    { health_before: 2 },
  ]) {
    const event = attack({ raw_damage: 5, amount: 5, ...health });
    const strikes = buildAttackStrikes(event);
    assert.deepEqual(plain(strikes.map((strike) => strike.kind)), [
      "damage",
      "damage",
      "overkill",
      "overkill",
      "overkill",
    ]);
    assert.equal(getLandedDamage(event, 1100), 2);
    assert.equal(getAttackImpactSummary(event, 1100).overkill, 3);
  }
  // An explicitly zero loss wins over amount or a stale health delta.
  const noLoss = attack({
    amount: 4,
    health_lost: 0,
    health_before: 4,
    health_after: 0,
  });
  assert.equal(getLandedDamage(noLoss, 1100), 0);
  // A legacy amount-only count must not let incomplete mitigation hide HP loss.
  const legacy = attack({ amount: 2, guard_prevented: 2, health_lost: 2 });
  assert.equal(buildAttackStrikes(legacy).length, 2);
  assert.equal(getLandedDamage(legacy, 1100), 2);
});

test("large attacks retain every distinct strike inside the replay budget", () => {
  for (const count of [1, 4, 5, 64, 128]) {
    for (const duration of [1100, 700, 100]) {
      const event = attack({
        raw_damage: count,
        amount: count,
        health_lost: count,
      });
      const strikes = buildAttackStrikes(event, duration);
      assert.equal(strikes.length, count);
      assert.equal(getLandedDamage(event, -1, duration), 0);
      for (const [index, strike] of strikes.entries()) {
        assert.ok(strike.launchMs >= 0);
        assert.ok(strike.launchMs < strike.impactMs);
        assert.ok(strike.impactMs < duration);
        assert.ok(strike.impactMs <= 900);
        if (index > 0) assert.ok(strike.impactMs > strikes[index - 1].impactMs);
      }
      assert.equal(getLandedDamage(event, duration, duration), count);
    }
  }
});
