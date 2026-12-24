import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
const now = Date.parse("2030-01-01T12:00:00Z");
class TestDate extends Date {
  static now() {
    return now;
  }
}
function loadModule(name, dependencies = {}) {
  const sandbox = vm.createContext({
    exports: {},
    Date: TestDate,
    structuredClone,
    require: (id) =>
      id.endsWith(".css") ? {} : dependencies[id] || require(id),
  });
  vm.runInContext(
    ts.transpileModule(
      readFileSync(new URL(`../../src/pages/Hearthfront/${name}`, import.meta.url), "utf8"),
      {
        fileName: name,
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
const siege = loadModule("siege.ts");
const { siegeStatus, siegeHealthLost } = siege;
const notice = loadModule("SiegeNotice.tsx", { "./siege": siege });
const fort = loadModule("BattleFort.tsx", {
  "./worldImageSources": loadModule("worldImageSources.ts", {
    "./worldImageManifest": loadModule("worldImageManifest.ts"),
  }),
});
const replay = loadModule("battleReplay.ts");
const { CombatRecap } = loadModule("CombatHistory.tsx", {
  "./attackPresentation": loadModule("attackPresentation.ts"),
  "./siege": siege,
});
const Noop = () => null;
// Leave the battle, replay selection, notice, and forts real. Unrelated panels
// and browser side effects do not need to participate in these render checks.
const { default: Battle } = loadModule("Battle.tsx", {
  "./AsyncButton": loadModule("AsyncButton.tsx"),
  "./Card": { GameCard: Noop },
  "./Art": { CharacterArt: Noop },
  "./BattleFort": fort,
  "./ElementMatchups": { default: Noop },
  "./RemainingDeckModal": { default: Noop },
  "./SiegeNotice": notice,
  "./siege": siege,
  "./BattleResult": { default: Noop },
  "./HandResizeHandle": { default: Noop },
  "./CombatHistory": { default: Noop, CombatRecap: Noop },
  "./api": {},
  "./alliances": loadModule("alliances.ts"),
  "./bossAbility": loadModule("bossAbility.ts"),
  "./productAnalytics": {},
  "./gameplayAnalytics": {},
  "./sound": {},
  "./attackPresentation": loadModule("attackPresentation.ts"),
  "./battle-sounds": {},
  "./battleReplay": replay,
  "./battleDrop": loadModule("battleDrop.ts"),
  "./battleOrders": loadModule("battleOrders.ts"),
  "./battleTeaching": loadModule("battleTeaching.ts"),
  "./draftPlanning": loadModule("draftPlanning.ts"),
  "./handDraw": loadModule("handDraw.ts"),
  "./battleResultState": loadModule("battleResultState.ts"),
  "./BattleReplayEffects": {
    ReplayStatusBar: Noop,
    AttackEffect: Noop,
    LaneReplayBadge: Noop,
  },
});
const render = (Component, props) =>
  renderToStaticMarkup(React.createElement(Component, props));
const renderNotice = (props) => render(notice.default, props);
const renderBattle = (match) =>
  render(Battle, {
    match,
    setMatch() {},
    onExit() {},
    refresh: async () => {},
    notify() {},
  });
const plain = (value) => JSON.parse(JSON.stringify(value));

function state(round, overrides = {}) {
  const side = () => ({
    fort: 25,
    hand: [],
    lanes: [null, null, null, null],
    bench: [],
    fallen: [],
    spent: [],
    deck_count: 16,
  });
  return {
    id: "siege-battle",
    round,
    status: "active",
    sides: { player: side(), opponent: side() },
    log: [],
    ...overrides,
  };
}

function replayingRound(round, phase = "reveal") {
  const before = state(round);
  const events = [
    { type: "reveal", round, message: "Orders revealed" },
    ...(round >= 10
      ? [{ type: "fatigue", round, amount: round - 9, message: "Siege" }]
      : []),
  ];
  const match = state(round + 1, {
    log: events,
    replay: { round, before, cards: {}, events, duration_ms: 0 },
  });
  const frames = replay.buildReplay(before, match);
  const duration = frames.reduce((total, frame) => total + frame.durationMs, 0);
  const chosen = frames.findIndex((frame) => frame.phase === phase);
  assert.ok(chosen >= 0, `${phase} frame exists`);
  const elapsed =
    frames
      .slice(0, chosen)
      .reduce((total, frame) => total + frame.durationMs, 0) + 1;
  match.replay.duration_ms = duration;
  match.planning_starts_at = new Date(now + duration - elapsed).toISOString();
  return match;
}

test("siege warnings begin two rounds early and escalate from the start round", () => {
  assert.equal(siegeStatus(7), null);
  assert.deepEqual(plain(siegeStatus(8)), { roundsUntil: 2, damage: 0 });
  assert.deepEqual(plain(siegeStatus(9)), { roundsUntil: 1, damage: 0 });
  assert.deepEqual(plain(siegeStatus(10)), { roundsUntil: 0, damage: 1 });
  assert.deepEqual(plain(siegeStatus(11)), { roundsUntil: 0, damage: 2 });
  assert.equal(siegeStatus(4, 7), null);
  assert.deepEqual(plain(siegeStatus(5, 7)), { roundsUntil: 2, damage: 0 });
  assert.deepEqual(plain(siegeStatus(8, 7)), { roundsUntil: 0, damage: 2 });
});

test("notice explains the countdown, singular round, and unblocked escalating damage", () => {
  assert.equal(renderNotice({ round: 7 }), "");
  assert.match(renderNotice({ round: 8 }), /Siege begins in 2 rounds/);
  const lastWarning = renderNotice({ round: 9 });
  assert.match(lastWarning, /Siege begins in 1 round</);
  assert.doesNotMatch(lastWarning, /1 rounds/);
  assert.match(lastWarning, /Defenders cannot block it/);
  assert.match(lastWarning, /role="status".*aria-live="polite"/);
  for (const [round, damage] of [
    [10, 1],
    [11, 2],
  ]) {
    const markup = renderNotice({ round });
    assert.match(
      markup,
      new RegExp(`both forts take ${damage} damage this round`),
    );
    assert.match(markup, /At round end, even with every lane defended/);
    assert.match(markup, /Increases by 1 each round/);
  }
  const customized = renderNotice({ round: 6, startRound: 7 });
  assert.match(customized, /Siege begins in 1 round</);
  assert.match(customized, /Round 7: 1 damage to both forts/);
});

test("fort cues use each side's recorded loss, including explicit zero and lethal caps", () => {
  const event = {
    type: "fatigue",
    amount: 8,
    health_lost_by_side: { player: 0, opponent: 2 },
    targets: [
      { target_side: "player", health_before: 5, health_after: 0 },
      { target_side: "opponent", health_before: 2, health_after: 0 },
    ],
  };
  assert.equal(siegeHealthLost(event, "player"), 0);
  assert.equal(siegeHealthLost(event, "opponent"), 2);
  for (const [side, expected] of [
    ["player", 0],
    ["opponent", 2],
  ]) {
    const markup = render(fort.default, {
      side,
      health: 0,
      deckCount: 0,
      handCount: 0,
      siegeDamage: siegeHealthLost(event, side),
    });
    assert.match(markup, new RegExp(`fort lost ${expected} health to siege`));
    assert.match(markup, new RegExp(`Siege −${expected}`));
    assert.doesNotMatch(markup, /Siege −8/);
  }
  assert.doesNotMatch(
    render(fort.default, {
      side: "player",
      health: 25,
      deckCount: 4,
      handCount: 3,
    }),
    /health to siege|Siege −/,
  );
});

test("historical siege uses target health deltas before falling back to nominal strength", () => {
  const event = {
    type: "fatigue",
    amount: 6,
    targets: [
      { target_side: "opponent", health_before: 2, health_after: 0 },
      { target_side: "player", health_before: 0, health_after: 0 },
    ],
  };
  assert.equal(siegeHealthLost(event, "player"), 0);
  assert.equal(siegeHealthLost(event, "opponent"), 2);
  assert.equal(siegeHealthLost({ type: "fatigue", amount: 3 }, "player"), 3);
  assert.equal(siegeHealthLost({ type: "fatigue" }, "opponent"), 0);
  assert.equal(
    siegeHealthLost(
      { type: "fatigue", health_lost_by_side: { player: -1 } },
      "player",
    ),
    0,
  );
});

test("resolved recap preserves capped and zero siege loss in target-only historical logs", () => {
  const match = state(12, {
    log: [
      {
        type: "fatigue",
        round: 11,
        amount: 2,
        message: "Siege deals 2 damage to both forts",
        targets: [
          { target_side: "player", health_before: 0, health_after: 0 },
          { target_side: "opponent", health_before: 1, health_after: 0 },
        ],
      },
    ],
  });
  const markup = render(CombatRecap, { match, onOpenHistory() {} });
  assert.match(markup, /Your fort −0 · Enemy fort −1/);
  assert.match(markup, /Includes siege/);
  assert.doesNotMatch(markup, /Your fort −2|Enemy fort −2/);
});

test("battle uses the replayed round for warnings, then the new planning round", () => {
  const replaying = renderBattle(replayingRound(9));
  assert.match(replaying, /Siege begins in 1 round</);
  assert.doesNotMatch(replaying, /both forts take 1 damage this round/);
  const planning = renderBattle(state(10));
  assert.match(planning, /both forts take 1 damage this round/);
  assert.doesNotMatch(planning, /Siege begins in/);
  assert.match(
    renderBattle(state(6, { siege_start_round: 7 })),
    /Siege begins in 1 round</,
  );
});

test("siege replay labels damage as resolved and completed battles show no impending siege", () => {
  const duringSiege = renderBattle(replayingRound(10, "siege"));
  assert.match(duringSiege, /Siege dealt 1 damage to both forts this round/);
  assert.match(duringSiege, /Your fort lost 1 health to siege/);
  assert.match(duringSiege, /Enemy fort lost 1 health to siege/);
  const completed = renderBattle(
    state(11, { status: "finished", winner: "player" }),
  );
  assert.doesNotMatch(
    completed,
    /siege-notice|health to siege|Siege begins in|both forts take/,
  );
});

test("war plans become read-only while waiting for the other player", () => {
  const html = renderBattle(
    state(3, { mode: "war", submitted: true, opponent_name: "Other player" }),
  );
  assert.match(html, /Waiting for opponent/);
  assert.match(html, /Back to the alliance/);
  assert.match(html, /awaiting opponent/);
  assert.doesNotMatch(html, /Used items are consumed/);
  const ordinary = renderBattle(state(3));
  assert.match(ordinary, /> Engage/);
  assert.doesNotMatch(ordinary, /Waiting for opponent/);
});

test("an empty board with an unaffordable hand connects the Engage button to actionable guidance", () => {
  const match = state(1);
  match.sides.player.hand = [
    { id: "costly", type: "character", play_cost: 3, attack_cost: 1 },
  ];
  const markup = renderBattle(match);
  assert.match(markup, /aria-describedby="no-playable-cards"/);
  assert.match(markup, /id="no-playable-cards" role="status"/);
  assert.match(markup, /No cards to play this round/);
  assert.match(markup, /cheapest character costs 3 energy; you have 1/);
  assert.match(markup, /Engage to reach round 2 with 2 energy/);
  const waiting = renderBattle({ ...match, mode: "war", submitted: true });
  assert.doesNotMatch(waiting, /id="no-playable-cards"/);
});

test("battle presents the opposing fort above its lanes and your fort below your lanes", () => {
  const html = renderBattle(state(1));
  assert.ok(
    html.indexOf('data-fort-side="opponent"') <
      html.indexOf('aria-label="Enemy lane 1"'),
  );
  assert.ok(
    html.indexOf('data-fort-side="player"') >
      html.indexOf('aria-label="Your lane 4"'),
  );
  assert.ok(
    html.indexOf('data-fort-side="player"') <
      html.indexOf('aria-label="Your hand"'),
  );
  assert.match(html, /1 energy left/);
  assert.match(html, /Both sides choose in secret\. Plans reveal together/);
});

test("only draft placements expose Move and Return while existing characters retain their orders", () => {
  const current = state(5);
  const card = {
    id: "gary",
    name: "Gary",
    type: "character",
    attack_cost: 1,
    play_cost: 1,
    attack: 2,
    health: 4,
    max_health: 4,
  };
  current.sides.player.hand = [card];
  current.sides.player.lanes[1] = { ...card, id: "steve", name: "Steve" };
  current.sides.opponent.lanes[0] = { ...card, id: "brenda", name: "Brenda" };
  current.draft_plan = {
    placements: [{ card_id: "gary", lane: 0 }],
    orders: { gary: "attack", steve: "guard" },
    items: [],
  };
  const html = renderBattle(current);
  assert.match(
    html,
    /aria-label="Move Gary to another empty lane before Engage"/,
  );
  assert.match(
    html,
    /aria-label="Return Gary to your hand and refund its planned energy"/,
  );
  assert.doesNotMatch(html, /aria-label="Move Steve|aria-label="Return Steve/);
  assert.match(html, /Lane 1 at reveal: Brenda if still there/);
  assert.match(html, /Guard: half of each hit, rounded up. Ward absorbs next/);
  assert.match(html, /planned-attack-target/);
});
