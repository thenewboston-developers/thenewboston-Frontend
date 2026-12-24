import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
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
const { getElementAttackSound } = sandbox.exports;
const attack = { type: "attack", raw_damage: 4, amount: 4 };

test("each element selects one launch sound, with Lightning synced to first impact", () => {
  for (const element of ["fire", "lightning", "nature", "water"]) {
    const cue = getElementAttackSound(
      { ...attack, card_element: element },
      undefined,
      0,
    );
    assert.equal(cue.element, element);
    assert.equal(cue.delay, element === "lightning" ? 0.36 : 0.06);
    assert.ok(
      cue.delay + cue.duration < 1.1,
      "tail ends before the next frame",
    );
    const filename =
      element === "lightning" ? "lightning-hit" : `${element}-attack`;
    assert.ok(
      statSync(
        new URL(`../../public/static/hearthfront/sounds/attacks/${filename}-v1.mp3`, import.meta.url),
      ).size > 0,
      "the production build must include every selected audio asset",
    );
  }
});

test("logged attacker element wins; legacy attacks use the source card, never the defender", () => {
  const event = { ...attack, card_element: "FIRE", target_element: "water" };
  assert.equal(
    getElementAttackSound(event, { element: "nature" }, 0).element,
    "fire",
  );
  assert.equal(
    getElementAttackSound(
      { ...attack, target_element: "fire" },
      { element: "Water" },
      0,
    ).element,
    "water",
  );
  assert.equal(
    getElementAttackSound({ ...attack, target_element: "fire" }, undefined, 0),
    null,
  );
});

test("rejoining skips passed onsets while preserving upcoming Lightning impacts", () => {
  assert.equal(
    getElementAttackSound({ ...attack, card_element: "fire" }, undefined, 100),
    null,
  );
  const upcoming = getElementAttackSound(
    { ...attack, card_element: "lightning" },
    undefined,
    100,
  );
  assert.equal(upcoming.delay, 0.26);
  assert.equal(upcoming.duration, 0.72);
  assert.equal(
    getElementAttackSound(
      { ...attack, card_element: "lightning" },
      undefined,
      361,
    ),
    null,
  );
});

test("fully blocked and fort attacks still have one element cue; no damage is recalculated", () => {
  const blocked = {
    ...attack,
    card_element: "nature",
    amount: 0,
    guard_prevented: 4,
  };
  assert.equal(getElementAttackSound(blocked, undefined, 0).element, "nature");
  const fort = {
    ...attack,
    card_element: "water",
    target_type: "fort",
    target_id: null,
    raw_damage: 20,
  };
  assert.equal(getElementAttackSound(fort, undefined, 0).delay, 0.06);
});

test("short frames scale onset and tail; zero attacks and invalid timing remain silent", () => {
  const event = { ...attack, card_element: "fire" };
  const short = getElementAttackSound(event, undefined, 0, 550);
  assert.equal(short.delay, 0.03);
  assert.equal(short.duration, 0.5);
  for (const elapsed of [-1, NaN, Infinity, 1101])
    assert.equal(getElementAttackSound(event, undefined, elapsed), null);
  for (const duration of [-1, 0, NaN, Infinity])
    assert.equal(getElementAttackSound(event, undefined, 0, duration), null);
  for (const invalid of [
    { ...event, raw_damage: 0 },
    { ...event, type: "fatigue" },
    { ...event, card_element: "unknown" },
  ])
    assert.equal(getElementAttackSound(invalid, undefined, 0), null);
});
