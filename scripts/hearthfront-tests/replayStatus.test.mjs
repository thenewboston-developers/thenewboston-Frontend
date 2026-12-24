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
const { LaneReplayBadge, replayStatus, ReplayStatusBar } = loadModule(
  "BattleReplayEffects.tsx",
  {
    "./attackPresentation": loadModule("attackPresentation.ts"),
    "./HitAura": loadModule("HitAura.tsx"),
  },
);

const card = (id, order) => ({
  id,
  name: id,
  type: "character",
  element: "fire",
  health: 3,
  max_health: 5,
  attack: 2,
  order,
});
const board = (lanes) => ({
  fort: 25,
  lanes,
  hand: [],
  bench: [],
  fallen: [],
  spent: [],
  deck_count: 0,
});
const frame = (phase, lanes, details = {}) => ({
  id: phase,
  round: 1,
  phase,
  title: "",
  description: "",
  durationMs: 1000,
  events: [],
  enteringIds: [],
  retreatingIds: [],
  dyingIds: [],
  sides: { player: board(lanes), opponent: board([null, null, null, null]) },
  ...details,
});
const render = (props) =>
  renderToStaticMarkup(React.createElement(LaneReplayBadge, props));
const status = (current, target, lane = 0) =>
  replayStatus(current, target, "player", lane);

test("siege status has a distinct fire icon, explanation, and accessible skip control", () => {
  const current = frame("siege", [card("guard", "guard")], {
    title: "Siege damage",
    description:
      "The siege deals 3 damage to both forts. Defenders cannot block siege damage.",
  });
  const markup = renderToStaticMarkup(
    React.createElement(ReplayStatusBar, {
      frame: current,
      onSkip() {},
    }),
  );
  assert.match(markup, /battle-replay-status is-siege/);
  assert.match(markup, /lucide-flame/);
  assert.match(markup, /Siege damage/);
  assert.match(markup, /3 damage to both forts/);
  assert.match(markup, /Defenders cannot block siege damage/);
  assert.match(markup, /aria-live="polite"/);
  assert.match(markup, /aria-label="Skip remaining round animations"/);
  assert.equal(status(current, current.sides.player.lanes[0]), null);
});

test("every status pairs its word with a matching icon", () => {
  const guard = card("guard", "guard");
  const cases = [
    [frame("reveal", [card("a", "attack")]), "Attack", "swords"],
    [frame("reveal", [guard]), "Guard", "shield"],
    [frame("reveal", [card("r", "rest")]), "Rest", "heart"],
    [frame("reveal", [card("q", "retreat")]), "Retreat", "log-out"],
    [
      frame("deployment", [card("n", "attack")], { enteringIds: ["n"] }),
      "Arriving",
      "sparkles",
    ],
    [
      frame("deployment", [card("q", "retreat")], { retreatingIds: ["q"] }),
      "Retreating",
      "log-out",
    ],
    [
      frame("death", [card("d", "attack")], { dyingIds: ["d"] }),
      "Fallen",
      "skull",
    ],
  ];
  for (const [current, label, icon] of cases) {
    const target = current.sides.player.lanes[0];
    assert.equal(status(current, target).label, label);
    const markup = render({
      frame: current,
      card: target,
      side: "player",
      lane: 0,
    });
    assert.match(
      markup,
      new RegExp(`lucide-${icon}`),
      `${label} shows ${icon}`,
    );
    assert.match(markup, new RegExp(`<span>${label}</span>`));
  }
});

test("orders only show while plans are revealed, when attacking, or guarding a hit", () => {
  const attacker = card("a", "attack");
  const resting = card("r", "rest");
  const guard = card("g", "guard");
  const attack = frame("attack", [attacker, resting], {
    attack: { type: "attack", side: "opponent", card_id: "x", target_id: "g" },
  });
  assert.equal(status(attack, attacker), null);
  assert.equal(status(attack, resting, 1), null);
  assert.equal(status(attack, guard).label, "Guard");
  assert.equal(
    status({ ...attack, attack: { type: "attack", card_id: "a" } }, attacker)
      .label,
    "Attack",
  );
});

test("deployment shows arrivals and retreats without advertising combat orders", () => {
  const stationed = [
    card("a", "attack"),
    card("g", "guard"),
    card("r", "rest"),
  ];
  const arrival = card("new", "attack");
  const lanes = [...stationed, arrival];
  const deployment = frame("deployment", lanes, { enteringIds: ["new"] });
  for (const [lane, target] of stationed.entries())
    assert.equal(status(deployment, target, lane), null);
  assert.equal(status(deployment, arrival, 3).label, "Arriving");
  assert.equal(status(frame("reveal", lanes), arrival, 3).label, "Attack");
});

test("a status carried into the next frame stays; an ending one leaves on time", () => {
  const attacker = card("a", "attack");
  const reveal = frame("reveal", [attacker]);
  const props = { frame: reveal, card: attacker, side: "player", lane: 0 };
  const preparation = frame("preparation", [attacker]);
  assert.doesNotMatch(
    render({ ...props, nextFrame: preparation }),
    /is-leaving/,
  );
  const otherLane = frame("attack", [attacker], {
    attack: { type: "attack", card_id: "someone-else" },
  });
  const leaving = render({ ...props, nextFrame: otherLane });
  assert.match(leaving, /is-leaving/);
  assert.match(leaving, /--leave-delay:740ms/);
  assert.match(
    render({ ...props, nextFrame: otherLane, elapsedMs: 300 }),
    /--leave-delay:440ms/,
  );
  // A different status for the same card replaces the old one.
  const arriving = frame("deployment", [attacker], { enteringIds: ["a"] });
  assert.match(render({ ...props, nextFrame: arriving }), /is-leaving/);
  // So does the end of the replay.
  assert.match(render(props), /is-leaving/);
});

test("revealed plans cascade across the lanes", () => {
  const lanes = [null, null, card("c", "guard"), null];
  const props = { card: lanes[2], side: "player", lane: 2 };
  assert.match(
    render({ ...props, frame: frame("reveal", lanes) }),
    /--status-delay:120ms/,
  );
  assert.doesNotMatch(
    render({ ...props, frame: frame("preparation", lanes) }),
    /--status-delay/,
  );
});

test("reduced-motion attacks immediately explain the actor, target, actual loss and defenses", () => {
  const attack = {
    type: "attack",
    side: "opponent",
    card_id: "frank",
    card_name: "Frank the Tank",
    target_side: "player",
    target_id: "gary",
    target_name: "Gary the Gnome",
    target_type: "character",
    lane: 0,
    raw_damage: 7,
    amount: 4,
    health_lost: 2,
    health_before: 2,
    health_after: 0,
    guard_prevented: 2,
    shield_absorbed: 1,
  };
  const current = frame("attack", [card("gary", "rest")], {
    attack,
    activeLane: 0,
    reducedMotion: true,
  });
  const markup = renderToStaticMarkup(
    React.createElement(ReplayStatusBar, {
      frame: current,
      elapsedMs: 0,
      onSkip() {},
    }),
  );
  assert.match(
    markup,
    /Enemy Frank the Tank attacks your Gary the Gnome: 2 health lost/,
  );
  assert.match(markup, /Guard blocked 2/);
  assert.match(markup, /Ward absorbed 1/);
  assert.match(markup, /Reduced motion/);
  assert.match(markup, /Continue/);
  assert.match(markup, /aria-label="Skip remaining round recap"/);
  assert.doesNotMatch(markup, /0 of 7|strikes landed/);
  assert.match(markup, /aria-live="polite"/);
});

test("a resting defender retains a visible Rest label when attacked", () => {
  const resting = card("resting", "rest");
  const current = frame("attack", [resting], {
    attack: {
      type: "attack",
      side: "opponent",
      card_id: "enemy",
      target_side: "player",
      target_id: "resting",
    },
  });
  assert.equal(status(current, resting).label, "Rest");
});

test("stationary reduced-motion target marker includes damage and mitigation without animations", () => {
  const { ReducedMotionAttackImpact } = loadModule("BattleReplayEffects.tsx", {
    "./attackPresentation": loadModule("attackPresentation.ts"),
    "./HitAura": loadModule("HitAura.tsx"),
  });
  const markup = renderToStaticMarkup(
    React.createElement(
      "svg",
      null,
      React.createElement(ReducedMotionAttackImpact, {
        attack: {
          type: "attack",
          raw_damage: 7,
          amount: 4,
          health_lost: 2,
          health_before: 2,
          guard_prevented: 2,
          shield_absorbed: 1,
        },
        box: { x: 25, y: 20, width: 90, height: 130, radius: 5 },
        arenaWidth: 400,
      }),
    ),
  );
  assert.match(markup, /−2 HP/);
  assert.match(markup, /Guard 2 · Ward 1/);
  assert.match(markup, /replay-still-target/);
  assert.doesNotMatch(markup, /animate|projectile|hit-aura/);
});
