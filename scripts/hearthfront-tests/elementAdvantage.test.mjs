import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
function loadModule(name, dependencies = {}) {
  const sandbox = vm.createContext({
    exports: {},
    require: (id) =>
      id.endsWith(".css") ? {} : dependencies[id] || require(id),
  });
  vm.runInContext(
    ts.transpileModule(
      readFileSync(new URL(`../../src/pages/Hearthfront/${name}`, import.meta.url), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      },
    ).outputText,
    sandbox,
  );
  return sandbox.exports;
}
const attacks = loadModule("attackPresentation.ts");
const { getElementAdvantage, getAttackImpactSummary } = attacks;
const { LaneReplayBadge, ReplayStatusBar } = loadModule(
  "BattleReplayEffects.tsx",
  {
    "./attackPresentation": attacks,
    "./HitAura": loadModule("HitAura.tsx"),
  },
);
const { default: CombatHistory, CombatRecap } = loadModule(
  "CombatHistory.tsx",
  {
    "./attackPresentation": attacks,
    "./siege": loadModule("siege.ts"),
  },
);
const render = (Component, props) =>
  renderToStaticMarkup(React.createElement(Component, props));
const { default: ElementMatchups } = loadModule("ElementMatchups.tsx");
const authoritativePairings = JSON.parse(readFileSync(new URL('./fixtures/rules.json', import.meta.url), 'utf8')).ELEMENT_BEATS;
const actor = {
  id: "water-card",
  name: "Nico",
  type: "character",
  element: "water",
  health: 4,
  attack: 4,
  order: "attack",
};
const target = {
  id: "fire-card",
  name: "Tiffany",
  type: "character",
  element: "fire",
  health: 3,
  attack: 5,
  order: "guard",
};
const event = {
  type: "attack",
  round: 1,
  message: "Nico attacks Tiffany",
  side: "player",
  target_side: "opponent",
  card_id: actor.id,
  target_id: target.id,
  card_name: actor.name,
  target_name: target.name,
  target_type: "character",
  lane: 0,
  card_element: "water",
  target_element: "fire",
  raw_damage: 5,
  element_bonus: 1,
  amount: 0,
  health_lost: 0,
  health_before: 3,
  health_after: 3,
  guard_prevented: 2,
  shield_absorbed: 3,
};
const side = (card) => ({
  fort: 25,
  lanes: [card, null, null, null],
  hand: [],
  bench: [],
  fallen: [],
  spent: [],
  deck_count: 0,
});
const match = {
  id: "match",
  round: 2,
  status: "active",
  sides: { player: side(actor), opponent: side(target) },
  log: [event],
};
const frame = {
  id: "frame",
  round: 1,
  phase: "attack",
  title: "Attack",
  description: "Nico attacks",
  durationMs: 1100,
  attack: event,
  events: [event],
  activeLane: 0,
  sides: match.sides,
  enteringIds: [],
  dyingIds: [],
  retreatingIds: [],
};

test("all four authoritative elemental pairings label +1 before defenses", () => {
  for (const [source, target] of Object.entries(authoritativePairings)) {
    const bonus = getElementAdvantage({
      ...event,
      card_element: source,
      target_element: target,
    });
    const capital = (value) => value[0].toUpperCase() + value.slice(1);
    assert.equal(bonus.label, `${capital(source)} > ${capital(target)} +1`);
    assert.equal(
      bonus.calculation,
      "4 attack + 1 advantage = 5 power before Guard and Ward",
    );
  }
});

test("the visible elemental chart matches every engine pairing with accessible strength and weakness labels", () => {
  const markup = render(ElementMatchups);
  const pairs = [...markup.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map(
    ([row]) => {
      const elements = [...row.matchAll(/data-element="([^"]+)"/g)].map(
        ([, element]) => element,
      );
      assert.equal(elements.length, 2);
      const capital = (value) => value[0].toUpperCase() + value.slice(1);
      const [attacker, defender] = elements.map(capital);
      assert.ok(
        row.includes(
          `aria-label="${attacker} is strong against ${defender}; ${defender} is weak to ${attacker}"`,
        ),
      );
      assert.match(row, /aria-label="beats"/);
      return elements;
    },
  );
  assert.equal(pairs.length, Object.keys(authoritativePairings).length);
  assert.deepEqual(Object.fromEntries(pairs), authoritativePairings);
  assert.match(markup, /aria-label="Elemental advantage and weakness"/);
  assert.match(markup, /\+1 damage before Guard &amp; Ward/);
  assert.match(markup, /Other matchups deal normal damage/);
});

test("old logs use public-card elements but never invent an unlogged bonus", () => {
  const legacy = {
    ...event,
    card_element: undefined,
    target_element: undefined,
  };
  assert.equal(
    getElementAdvantage(legacy, actor, target).label,
    "Water > Fire +1",
  );
  assert.equal(getElementAdvantage(legacy).label, "Element advantage +1");
  assert.equal(
    getElementAdvantage({ ...legacy, element_bonus: undefined }, actor, target),
    null,
  );
  assert.equal(
    getElementAdvantage({ ...legacy, element_bonus: 0 }, actor, target),
    null,
  );
  assert.equal(
    getElementAdvantage({ ...legacy, target_type: "fort", target_id: null }),
    null,
  );
  assert.equal(getElementAdvantage({ ...legacy, type: "rest" }), null);
});

test("blocked elemental power changes neither strike count nor HP loss", () => {
  const original = structuredClone(event);
  const bonus = getElementAdvantage(event);
  assert.equal(bonus.bonus, 1);
  const impacts = getAttackImpactSummary(event, 1100);
  assert.equal(impacts.total, 5);
  assert.equal(impacts.guard, 2);
  assert.equal(impacts.shield, 3);
  assert.equal(impacts.damage, 0);
  assert.deepEqual(event, original);
});

test("target cue appears at first impact and replay status teaches the pairing", () => {
  const props = { frame, card: target, side: "opponent", lane: 0 };
  assert.doesNotMatch(
    render(LaneReplayBadge, { ...props, elapsedMs: 359 }),
    /element-advantage-cue/,
  );
  const cue = render(LaneReplayBadge, { ...props, elapsedMs: 360 });
  assert.match(cue, /Water &gt; Fire \+1/);
  assert.match(cue, /Bonus before Guard \/ Ward/);
  assert.doesNotMatch(cue, /−1|1 HP lost/);
  assert.doesNotMatch(
    render(LaneReplayBadge, {
      ...props,
      card: actor,
      side: "player",
      elapsedMs: 1100,
    }),
    /element-advantage-cue/,
  );
  const status = render(ReplayStatusBar, {
    frame,
    onSkip() {},
    elapsedMs: 1100,
  });
  assert.match(status, /Water &gt; Fire \+1/);
  assert.match(status, /0 damage, 2 guarded, 3 absorbed by Ward/);
});

test("history and resolved recap retain elemental explanation after playback", () => {
  const history = render(CombatHistory, { match });
  assert.match(history, /Water &gt; Fire \+1/);
  assert.match(
    history,
    /4 attack \+ 1 advantage = 5 power before Guard and Ward/,
  );
  assert.match(history, /0 HP lost · fully blocked/);
  assert.match(history, /Guard blocked 2 · Ward absorbed 3/);
  assert.doesNotMatch(history, /1 HP lost/);
  const recap = render(CombatRecap, { match, onOpenHistory() {} });
  assert.match(recap, /Water &gt; Fire \+1/);
  assert.match(recap, /Bonus applied before defenses/);
});

test("public battle history identifies the actual player without changing live perspective", () => {
  const publicHistory = render(CombatHistory, {
    match,
    playerName: "bucky",
  });
  assert.match(publicHistory, /bucky&#x27;s Nico/);
  assert.match(publicHistory, /Opponent&#x27;s Tiffany/);
  assert.doesNotMatch(publicHistory, />YOU<|Your Nico|Enemy Tiffany/);
  assert.match(publicHistory, /0 HP lost · fully blocked/);
  const ownHistory = render(CombatHistory, { match });
  assert.match(ownHistory, /Your Nico/);
  assert.match(ownHistory, /Enemy Tiffany/);
  assert.match(ownHistory, />YOU</);
});
