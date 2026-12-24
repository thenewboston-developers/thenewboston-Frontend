import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {}, structuredClone });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/battleReplay.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { buildReplay, prefersReducedReplayMotion } = sandbox.exports;
const plain = (value) => JSON.parse(JSON.stringify(value));

function card(id, overrides = {}) {
  return {
    id,
    definition_id: "gary-the-gnome",
    name: id,
    type: "character",
    element: "nature",
    play_cost: 1,
    attack_cost: 1,
    attack: 3,
    effective_attack: 3,
    health: 3,
    max_health: 3,
    level: 1,
    xp: 0,
    starter: false,
    rarity: "common",
    ...overrides,
  };
}
function state() {
  const side = () => ({
    fort: 25,
    hand: [],
    hand_count: 4,
    deck_count: 16,
    lanes: [null, null, null, null],
    bench: [],
    fallen: [],
    spent: [],
  });
  return {
    id: "battle",
    round: 8,
    status: "active",
    sides: { player: side(), opponent: side() },
    log: [{ round: 8, type: "round", message: "Round 8" }],
  };
}
function event(type, details = {}) {
  return { round: 8, type, message: type, ...details };
}
function reveal(player = {}, opponent = {}) {
  return event("reveal", {
    plans: {
      player: { placements: [], items: [], orders: player },
      opponent: { placements: [], items: [], orders: opponent },
    },
  });
}
function transition(before, after, events, cards = {}) {
  const next = structuredClone(after);
  next.round = next.status === "finished" ? before.round : before.round + 1;
  next.log = [...before.log, ...events];
  if (next.status === "active")
    next.log.push({ round: next.round, type: "round", message: "Next round" });
  next.replay = {
    round: before.round,
    before: structuredClone(before),
    cards,
    events,
    duration_ms: 0,
  };
  return next;
}

test("a lethally hit card still retaliates, then both disappear after the death frame", () => {
  const before = state();
  before.sides.player.lanes[0] = card("left", { attack: 999 });
  before.sides.opponent.lanes[0] = card("right", { attack: 999 });
  const after = structuredClone(before);
  for (const side of ["player", "opponent"]) {
    after.sides[side].fallen.push({ ...after.sides[side].lanes[0], health: 0 });
    after.sides[side].lanes[0] = null;
  }
  const events = [
    reveal({ left: "attack" }, { right: "attack" }),
    event("attack", {
      side: "player",
      card_id: "left",
      target_side: "opponent",
      target_id: "right",
      lane: 0,
      amount: 3,
      health_lost: 3,
    }),
    event("attack", {
      side: "opponent",
      card_id: "right",
      target_side: "player",
      target_id: "left",
      lane: 0,
      amount: 3,
      health_lost: 3,
    }),
    event("death", { side: "player", card_id: "left", lane: 0 }),
    event("death", { side: "opponent", card_id: "right", lane: 0 }),
  ];
  const next = transition(before, after, events);
  const original = JSON.stringify({ before, next });
  const frames = buildReplay(before, next);
  assert.deepEqual(plain(frames.map((frame) => frame.phase)), [
    "reveal",
    "attack",
    "attack",
    "death",
    "summary",
  ]);
  assert.equal(frames[1].sides.opponent.lanes[0].health, 0);
  assert.equal(frames[2].attack.card_id, "right");
  assert.equal(frames[2].sides.player.lanes[0].health, 0);
  assert.deepEqual(plain(frames[3].dyingIds), ["left", "right"]);
  assert.ok(frames[3].sides.player.lanes[0]);
  assert.equal(frames[4].sides.player.lanes[0], null);
  assert.equal(
    frames.reduce((total, frame) => total + frame.durationMs, 0),
    5500,
  );
  assert.equal(JSON.stringify({ before, next }), original);
  frames[1].sides.player.fort = 0;
  assert.equal(frames[2].sides.player.fort, 25);
  assert.equal(next.sides.player.fort, 25);
});

test("placement and retreat animate before bench healing without exposing hidden cards", () => {
  const before = state();
  before.sides.opponent.hand = [card("SECRET-UNPLAYED")];
  before.sides.player.deck = [card("SECRET-DECK-ORDER")];
  const recruit = card("recruit", { max_health: 4 });
  const potion = card("potion", { type: "item", item_type: "heal", amount: 3 });
  const after = structuredClone(before);
  after.sides.opponent.bench = [{ ...recruit, health: 4 }];
  after.sides.opponent.spent = [potion];
  const events = [
    reveal({}, { recruit: "retreat" }),
    event("place", {
      side: "opponent",
      card_id: "recruit",
      lane: 2,
      health_after: 3,
    }),
    event("retreat", { side: "opponent", card_id: "recruit", lane: 2 }),
    event("item", {
      side: "opponent",
      card_id: "potion",
      target_id: "recruit",
      target_side: "opponent",
      item_type: "heal",
      amount: 1,
      health_before: 3,
      health_after: 4,
      lane: 2,
    }),
  ];
  const next = transition(before, after, events, {
    recruit,
    potion,
    ignored: card("SECRET-INDEX-UNPLAYED"),
  });
  const frames = buildReplay(before, next);
  const deploy = frames.find((frame) => frame.phase === "deployment");
  const prepare = frames.find((frame) => frame.phase === "preparation");
  assert.equal(deploy.sides.opponent.lanes[2].health, 3);
  assert.equal(deploy.sides.opponent.lanes[2].order, "retreat");
  assert.deepEqual(plain(deploy.enteringIds), ["recruit"]);
  assert.deepEqual(plain(deploy.retreatingIds), ["recruit"]);
  assert.equal(prepare.sides.opponent.lanes[2], null);
  assert.equal(prepare.sides.opponent.bench[0].health, 4);
  assert.equal(prepare.sides.opponent.spent[0].id, "potion");
  assert.equal(prepare.sides.opponent.hand_count, 2);
  assert.ok(!JSON.stringify(frames).includes("SECRET"));
});

test("new cards on both sides arrive before plans and attacks are presented", () => {
  const before = state();
  const recruit = card("recruit");
  const defender = card("defender");
  before.sides.player.lanes[0] = card("veteran");
  before.sides.player.hand = [recruit];
  const after = structuredClone(before);
  after.sides.player.hand = [];
  after.sides.player.lanes[1] = recruit;
  after.sides.opponent.lanes[1] = { ...defender, health: 2 };
  const events = [
    reveal({ veteran: "rest", recruit: "attack" }, { defender: "guard" }),
    event("place", { side: "player", card_id: "recruit", lane: 1 }),
    event("place", { side: "opponent", card_id: "defender", lane: 1 }),
    event("guard", { side: "opponent", card_id: "defender", lane: 1 }),
    event("attack", {
      side: "player",
      card_id: "recruit",
      lane: 1,
      target_side: "opponent",
      target_id: "defender",
      amount: 1,
      health_lost: 1,
    }),
  ];
  const next = transition(before, after, events, { recruit, defender });
  const original = JSON.stringify({ before, next });
  const frames = buildReplay(before, next);
  assert.deepEqual(plain(frames.map((current) => current.phase)), [
    "deployment",
    "reveal",
    "preparation",
    "attack",
    "summary",
  ]);
  assert.deepEqual(plain(frames[0].enteringIds), ["recruit", "defender"]);
  assert.equal(frames[0].sides.opponent.lanes[1].health, 3);
  assert.equal(frames[1].sides.player.lanes[1].order, "attack");
  assert.equal(frames[1].sides.opponent.lanes[1].order, "guard");
  assert.deepEqual(plain(frames[1].enteringIds), []);
  assert.equal(frames[3].sides.opponent.lanes[1].health, 2);
  assert.equal(
    frames.reduce((total, current) => total + current.durationMs, 0),
    5700,
  );
  assert.equal(JSON.stringify({ before, next }), original);
});

test("lane reordering conserves logged fort losses instead of jumping to absolute old HP", () => {
  const before = state();
  before.sides.opponent.fort = 20;
  before.sides.player.lanes[1] = card("one");
  before.sides.player.lanes[3] = card("three");
  before.sides.opponent.lanes[0] = card("zero");
  const after = structuredClone(before);
  after.sides.opponent.fort = 8;
  after.sides.player.fort = 21;
  const events = [
    reveal({ one: "attack", three: "attack" }, { zero: "attack" }),
    event("attack", {
      side: "player",
      card_id: "three",
      lane: 3,
      target_side: "opponent",
      target_type: "fort",
      target_id: null,
      amount: 99,
      health_before: 20,
      health_after: 13,
      health_lost: 7,
    }),
    event("attack", {
      side: "player",
      card_id: "one",
      lane: 1,
      target_side: "opponent",
      target_type: "fort",
      target_id: null,
      amount: 99,
      health_before: 13,
      health_after: 8,
      health_lost: 5,
    }),
    event("attack", {
      side: "opponent",
      card_id: "zero",
      lane: 0,
      target_side: "player",
      target_type: "fort",
      target_id: null,
      amount: 4,
      health_lost: 4,
    }),
  ];
  const frames = buildReplay(before, transition(before, after, events));
  const attacks = frames.filter((frame) => frame.phase === "attack");
  assert.deepEqual(plain(attacks.map((frame) => frame.activeLane)), [0, 1, 3]);
  assert.equal(attacks[0].sides.player.fort, 21);
  assert.equal(attacks[1].sides.opponent.fort, 15);
  assert.equal(attacks[2].sides.opponent.fort, 8);
  assert.equal(attacks[2].sides.player.fort, 21);
});

test("preparation shows heals, wards, boosts and Rest, using only logged mitigated damage", () => {
  const before = state();
  before.sides.player.lanes[0] = card("attacker", {
    health: 1,
    max_health: 6,
    attack: 2,
    effective_attack: 2,
  });
  before.sides.player.lanes[1] = card("resting", { health: 3, max_health: 6 });
  before.sides.player.lanes[2] = card("warded", { health: 4, max_health: 4 });
  before.sides.opponent.lanes[0] = card("guard", { health: 9, max_health: 9 });
  before.sides.opponent.lanes[2] = card("striker", { attack: 5 });
  const items = {
    heal: card("heal", { type: "item" }),
    ward: card("ward", { type: "item" }),
    boost: card("boost", { type: "item" }),
  };
  before.sides.player.hand = Object.values(items);
  const after = structuredClone(before);
  after.sides.player.lanes[0].health = 4;
  after.sides.player.lanes[1].health = 5;
  after.sides.player.lanes[2].health = 2;
  after.sides.opponent.lanes[0].health = 7;
  const events = [
    reveal(
      { attacker: "attack", resting: "rest" },
      { guard: "guard", striker: "attack" },
    ),
    event("guard", { side: "opponent", card_id: "guard", lane: 0 }),
    event("item", {
      side: "player",
      card_id: "heal",
      target_id: "attacker",
      item_type: "heal",
      amount: 3,
      health_after: 4,
    }),
    event("item", {
      side: "player",
      card_id: "ward",
      target_id: "warded",
      item_type: "shield",
      amount: 3,
      health_after: 4,
    }),
    event("item", {
      side: "player",
      card_id: "boost",
      target_id: "attacker",
      item_type: "boost",
      amount: 2,
      health_after: 4,
    }),
    event("rest", {
      side: "player",
      card_id: "resting",
      amount: 2,
      health_after: 5,
    }),
    event("attack", {
      side: "player",
      card_id: "attacker",
      target_id: "guard",
      target_side: "opponent",
      lane: 0,
      amount: 2,
      raw_damage: 4,
      guard_prevented: 2,
      health_lost: 2,
    }),
    event("attack", {
      side: "opponent",
      card_id: "striker",
      target_id: "warded",
      target_side: "player",
      lane: 2,
      amount: 2,
      raw_damage: 5,
      shield_absorbed: 3,
      health_lost: 2,
    }),
  ];
  const frames = buildReplay(before, transition(before, after, events, items));
  const prepare = frames.find((frame) => frame.phase === "preparation");
  assert.equal(prepare.sides.player.lanes[0].health, 4);
  assert.equal(prepare.sides.player.lanes[0].effective_attack, 4);
  assert.equal(prepare.sides.player.lanes[2].round_shield, 3);
  assert.equal(prepare.sides.player.lanes[1].health, 5);
  assert.equal(prepare.sides.opponent.lanes[0].order, "guard");
  const attacks = frames.filter((frame) => frame.phase === "attack");
  assert.equal(attacks[0].sides.opponent.lanes[0].health, 7);
  assert.equal(attacks[1].sides.player.lanes[2].health, 2);
  assert.equal(attacks[1].sides.player.lanes[2].round_shield, 0);
  assert.equal(frames.at(-1).sides.player.lanes[0].effective_attack, 2);
  assert.equal(frames.at(-1).sides.player.lanes[0].round_boost, undefined);
});

test("abilities clear temporary boosts before a distinct siege phase changes fort health", () => {
  const before = state();
  before.round = 10;
  before.sides.player.fort = 18;
  before.sides.opponent.fort = 12;
  before.sides.player.lanes[0] = card("Linda", {
    health: 6,
    max_health: 6,
    attack: 3,
    effective_attack: 5,
    match_attack_bonus: 2,
  });
  before.sides.opponent.lanes[0] = card("Steve", { health: 1, max_health: 1 });
  const boost = card("brew", { type: "item" });
  before.sides.player.hand = [boost];
  const after = structuredClone(before);
  after.sides.player.lanes[0].health = 3;
  after.sides.player.lanes[0].effective_attack = 6;
  after.sides.player.lanes[0].match_attack_bonus = 3;
  after.sides.opponent.fallen = [
    { ...after.sides.opponent.lanes[0], health: 0 },
  ];
  after.sides.opponent.lanes[0] = null;
  after.sides.player.fort = 17;
  after.sides.opponent.fort = 11;
  after.sides.player.hand = [];
  after.sides.player.spent = [boost];
  const events = [
    reveal({ Linda: "attack" }, { Steve: "attack" }),
    event("item", {
      side: "player",
      card_id: "brew",
      target_id: "Linda",
      item_type: "boost",
      amount: 2,
    }),
    event("attack", {
      side: "player",
      card_id: "Linda",
      target_id: "Steve",
      lane: 0,
      health_lost: 1,
      amount: 7,
    }),
    event("attack", {
      side: "opponent",
      card_id: "Steve",
      target_id: "Linda",
      lane: 0,
      health_lost: 3,
    }),
    event("death", { side: "opponent", card_id: "Steve", lane: 0 }),
    event("ability", { side: "player", card_id: "Linda", lane: 0, amount: 1 }),
    event("fatigue", {
      amount: 1,
      health_lost_by_side: { player: 1, opponent: 1 },
    }),
  ].map((entry) => ({ ...entry, round: 10 }));
  const frames = buildReplay(
    before,
    transition(before, after, events, { brew: boost }),
  );
  const prep = frames.find((frame) => frame.phase === "preparation");
  const finale = frames.find((frame) => frame.phase === "finale");
  const siege = frames.find((frame) => frame.phase === "siege");
  assert.equal(prep.sides.player.lanes[0].effective_attack, 7);
  assert.equal(finale.sides.player.lanes[0].effective_attack, 6);
  assert.equal(finale.sides.player.lanes[0].round_boost, undefined);
  assert.equal(finale.sides.player.lanes[0].health, 3);
  assert.equal(finale.sides.player.fort, 18);
  assert.equal(finale.sides.opponent.fort, 12);
  assert.equal(finale.sides.opponent.lanes[0], null);
  assert.deepEqual(plain(finale.events.map((entry) => entry.type)), [
    "ability",
  ]);
  assert.equal(finale.durationMs, 900);
  assert.equal(siege.durationMs, 1600);
  assert.equal(siege.title, "Siege damage");
  assert.match(siege.description, /1 damage to both forts/);
  assert.match(siege.description, /Defenders cannot block siege damage/);
  assert.equal(siege.sides.player.fort, 17);
  assert.equal(siege.sides.opponent.fort, 11);
  assert.deepEqual(plain(frames.slice(-3).map((entry) => entry.phase)), [
    "finale",
    "siege",
    "summary",
  ]);
  assert.equal(
    frames.reduce((total, frame) => total + frame.durationMs, 0),
    8900,
  );
});

test("siege respects each fort's capped loss after attacks and ignores defending characters", () => {
  for (const payload of [
    { health_lost_by_side: { player: 1, opponent: 5 } },
    {
      targets: [
        { target_side: "player", health_before: 1, health_after: 0 },
        { target_side: "opponent", health_before: 8, health_after: 3 },
      ],
    },
    {}, // Old event records only have the raw amount.
  ]) {
    const before = state();
    before.sides.player.fort = 2;
    before.sides.opponent.fort = 8;
    before.sides.player.lanes[0] = card("defender");
    const after = structuredClone(before);
    after.status = "finished";
    after.winner = "opponent";
    after.sides.player.fort = 0;
    after.sides.opponent.fort = 3;
    const events = [
      reveal({ defender: "guard" }),
      event("guard", { side: "player", card_id: "defender", lane: 0 }),
      event("attack", {
        side: "opponent",
        target_side: "player",
        target_type: "fort",
        lane: 3,
        health_lost: 1,
      }),
      event("fatigue", { amount: 5, ...payload }),
      event("finish"),
    ];
    const frames = buildReplay(before, transition(before, after, events));
    assert.equal(
      frames.find((entry) => entry.phase === "attack").sides.player.fort,
      1,
    );
    assert.equal(frames.filter((entry) => entry.phase === "finale").length, 0);
    const siege = frames.find((entry) => entry.phase === "siege");
    assert.equal(siege.sides.player.fort, 0);
    assert.equal(siege.sides.opponent.fort, 3);
    assert.equal(siege.sides.player.lanes[0].health, 3);
    assert.match(siege.description, /5 damage to both forts/);
    assert.equal(frames.at(-1).title, "Defeat");
  }
});

test("shorter saved server allowances fit the explicit siege phases without delaying planning", () => {
  const before = state();
  const events = [reveal(), event("ability"), event("fatigue", { amount: 1 })];
  const next = transition(before, before, events);
  next.replay.duration_ms = 3200; // The older combined aftermath allowance.
  const frames = buildReplay(before, next);
  assert.deepEqual(plain(frames.map((entry) => entry.phase)), [
    "reveal",
    "finale",
    "siege",
    "summary",
  ]);
  assert.equal(
    frames.reduce((total, entry) => total + entry.durationMs, 0),
    3200,
  );
  assert.ok(
    frames.every(
      (entry) => Number.isInteger(entry.durationMs) && entry.durationMs > 0,
    ),
  );
  assert.equal(next.replay.duration_ms, 3200);

  next.replay.duration_ms = 4800;
  const current = buildReplay(before, next);
  assert.equal(
    current.find((entry) => entry.phase === "siege").durationMs,
    1600,
  );
  assert.equal(
    current.reduce((total, entry) => total + entry.durationMs, 0),
    4800,
  );
});

const timingCases = JSON.parse(
  readFileSync(
    new URL("./fixtures/replay-timings.json", import.meta.url),
    "utf8",
  ),
);
test("frontend phases match the backend's shared replay timing cases", () => {
  for (const example of timingCases) {
    const before = state();
    const events = [
      reveal(),
      ...example.types.map((type) =>
        event(
          type,
          type === "place"
            ? { side: "player", lane: 0, card_id: "recruit" }
            : {},
        ),
      ),
      ...Array.from({ length: example.attacks }, (_, index) =>
        event("attack", {
          lane: Math.floor((index % 8) / 2),
          ...(index === 8 ? { source_type: "fort" } : {}),
        }),
      ),
      ...example.death_lanes.map((lane) => event("death", { lane })),
    ];
    const frames = buildReplay(
      before,
      transition(before, before, events, { recruit: card("recruit") }),
    );
    assert.equal(
      frames.reduce((total, entry) => total + entry.durationMs, 0),
      example.duration_ms,
      example.name,
    );
  }
});

test("pre-resolution card metadata prevents XP, level bonuses, and new draws appearing early", () => {
  const before = state();
  const recruit = card("recruit", { xp: 2 });
  const after = structuredClone(before);
  after.status = "finished";
  after.winner = "player";
  after.sides.player.lanes[0] = {
    ...recruit,
    xp: 4,
    level: 2,
    max_health: 4,
    health: 4,
  };
  after.sides.opponent.fort = 0;
  const events = [
    reveal({ recruit: "attack" }),
    event("place", {
      side: "player",
      card_id: "recruit",
      lane: 0,
      health_after: 3,
    }),
    event("attack", {
      side: "player",
      card_id: "recruit",
      target_side: "opponent",
      target_type: "fort",
      lane: 0,
      health_lost: 25,
    }),
    event("finish"),
  ];
  const frames = buildReplay(
    before,
    transition(before, after, events, { recruit }),
  );
  const deployed = frames.find((frame) => frame.phase === "deployment").sides
    .player.lanes[0];
  assert.equal(deployed.xp, 2);
  assert.equal(deployed.level, 1);
  assert.equal(deployed.max_health, 3);
  assert.equal(frames.at(-1).sides.player.lanes[0].level, 2);
  assert.equal(frames.at(-1).title, "Victory");

  const activeAfter = structuredClone(before);
  activeAfter.sides.player.hand = [card("next-round-draw")];
  const activeFrames = buildReplay(
    before,
    transition(before, activeAfter, [reveal()]),
  );
  assert.ok(
    !JSON.stringify(activeFrames.slice(0, -1)).includes("next-round-draw"),
  );
  assert.equal(activeFrames.at(-1).sides.player.hand[0].id, "next-round-draw");
});

test("unchanged polls, skipped rounds and stale concession metadata never replay old attacks", () => {
  const before = state();
  const active = transition(before, before, [reveal()]);
  assert.equal(buildReplay(active, active).length, 0);
  assert.equal(buildReplay(before, { ...active, round: 10 }).length, 0);
  const conceded = structuredClone(active);
  conceded.status = "finished";
  conceded.winner = "opponent";
  conceded.log.push({ round: 9, type: "finish", message: "Conceded" });
  assert.equal(buildReplay(active, conceded).length, 0);
  assert.equal(
    buildReplay({ ...conceded.replay.before, id: conceded.id }, conceded)
      .length,
    0,
  );
  assert.ok(
    buildReplay({ ...active.replay.before, id: active.id }, active).length > 0,
  );
});

test("a database round trip can reorder log keys without suppressing the replay", () => {
  const before = state();
  const next = transition(before, before, [reveal()]);
  const expected = plain(buildReplay(before, next));
  assert.ok(expected.length > 0);

  next.log[0] = {
    type: before.log[0].type,
    round: before.log[0].round,
    message: before.log[0].message,
  };
  assert.notEqual(JSON.stringify(before.log[0]), JSON.stringify(next.log[0]));
  assert.deepEqual(plain(buildReplay(before, next)), expected);
});

function reverseObjectKeys(value) {
  if (Array.isArray(value)) return value.map(reverseObjectKeys);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .reverse()
      .map(([key, item]) => [key, reverseObjectKeys(item)]),
  );
}

function nestedLogTransition() {
  const before = state();
  const known = reveal({ first: "rest", second: "guard" });
  known.plans.player.placements = [
    { card_id: "first", lane: 0 },
    { card_id: "second", lane: 1 },
  ];
  before.log.push(known);
  const next = transition(before, before, [reveal()]);
  next.log = structuredClone(next.log);
  return { before, next };
}

test("log continuity compares nested objects by content rather than key order", () => {
  const { before, next } = nestedLogTransition();
  const expected = plain(buildReplay(before, next));
  assert.ok(expected.length > 0);
  next.log[1] = reverseObjectKeys(next.log[1]);
  assert.notEqual(JSON.stringify(before.log[1]), JSON.stringify(next.log[1]));
  assert.deepEqual(plain(buildReplay(before, next)), expected);
});

test("genuinely changed log content still prevents an unsafe replay", () => {
  const mutations = [
    (known) => {
      known.message = "A different event";
    },
    (known) => {
      known.plans.player.orders.first = "attack";
    },
    (known) => {
      delete known.plans.player.orders.second;
    },
    (known) => {
      known.plans.player.orders.third = "rest";
    },
    (known) => {
      known.plans.player.placements[0].lane = "0";
    },
    (known) => {
      known.plans.player.orders = null;
    },
  ];
  for (const mutate of mutations) {
    const { before, next } = nestedLogTransition();
    assert.ok(buildReplay(before, next).length > 0);
    mutate(next.log[1]);
    assert.equal(buildReplay(before, next).length, 0);
  }
});

test("log continuity preserves event order and nested array order", () => {
  const { before, next } = nestedLogTransition();
  next.log[1].plans.player.placements.reverse();
  assert.equal(buildReplay(before, next).length, 0);

  const reorderedEvents = transition(before, before, [reveal()]);
  [reorderedEvents.log[0], reorderedEvents.log[1]] = [
    reorderedEvents.log[1],
    reorderedEvents.log[0],
  ];
  assert.equal(buildReplay(before, reorderedEvents).length, 0);
});

test("a boss fort strike replays in its target's lane and the Grand Finale gets its own frame", () => {
  const before = state();
  before.sides.player.lanes[1] = card("hero", { attack: 5, health: 4 });
  before.sides.opponent.lanes[2] = card("marshal-guard", { attack: 2 });
  const after = structuredClone(before);
  after.sides.player.lanes[1] = { ...after.sides.player.lanes[1], health: 1 };
  after.sides.opponent.lanes[2] = {
    ...after.sides.opponent.lanes[2],
    match_attack_bonus: 1,
    effective_attack: 3,
  };
  const events = [
    reveal(),
    event("attack", {
      side: "opponent",
      source_type: "fort",
      card_id: null,
      card_name: "Neural Surge",
      target_side: "player",
      target_type: "character",
      target_id: "hero",
      lane: 1,
      raw_damage: 3,
      amount: 3,
      health_before: 4,
      health_after: 1,
      health_lost: 3,
    }),
    event("boss", {
      side: "opponent",
      ability: "grand_finale",
      card_name: "Grand Finale",
      amount: 1,
      card_ids: ["marshal-guard"],
    }),
  ];
  const frames = buildReplay(before, transition(before, after, events));
  assert.deepEqual(plain(frames.map((frame) => frame.phase)), [
    "reveal",
    "attack",
    "boss",
    "summary",
  ]);
  assert.equal(frames[1].activeLane, 1);
  assert.equal(frames[1].title, "Lane 2 · Neural Surge");
  assert.equal(frames[1].sides.player.lanes[1].health, 1);
  assert.equal(frames[2].title, "Grand Finale");
  assert.equal(frames[2].durationMs, 1400);
  assert.equal(frames[2].sides.opponent.lanes[2].match_attack_bonus, 1);
  assert.equal(frames[2].sides.opponent.lanes[2].effective_attack, 3);
  // The attack frame precedes the finale, so the bonus is not shown early.
  assert.equal(frames[1].sides.opponent.lanes[2].match_attack_bonus, undefined);
});

test("characters that join a Grand Finale arrive with its bonus", () => {
  const before = state();
  const arrival = card("late", { attack: 2, effective_attack: 2 });
  const after = structuredClone(before);
  after.sides.opponent.lanes[3] = {
    ...arrival,
    match_attack_bonus: 1,
    effective_attack: 3,
  };
  const events = [
    event("place", {
      side: "opponent",
      card_id: "late",
      lane: 3,
      health_after: 3,
      match_attack_bonus: 1,
    }),
    reveal(),
  ];
  const frames = buildReplay(
    before,
    transition(before, after, events, { late: arrival }),
  );
  assert.equal(frames[0].phase, "deployment");
  assert.equal(frames[0].sides.opponent.lanes[3].match_attack_bonus, 1);
  assert.equal(frames[0].sides.opponent.lanes[3].effective_attack, 3);
});

test("reduced-motion frames keep authoritative outcomes while shortening the recap", () => {
  const before = state();
  before.sides.player.lanes[0] = card("Gary");
  const after = structuredClone(before);
  after.sides.opponent.fort = 22;
  const events = [
    reveal({ Gary: "attack" }),
    event("attack", {
      side: "player",
      card_id: "Gary",
      card_name: "Gary",
      lane: 0,
      target_side: "opponent",
      target_type: "fort",
      target_id: null,
      raw_damage: 3,
      amount: 3,
      health_lost: 3,
      health_before: 25,
      health_after: 22,
    }),
  ];
  const next = transition(before, after, events);
  const original = JSON.stringify({ before, next });
  const normal = buildReplay(before, next, { reducedMotion: false });
  const reduced = buildReplay(before, next, { reducedMotion: true });
  assert.deepEqual(
    plain(reduced.map((frame) => frame.phase)),
    plain(normal.map((frame) => frame.phase)),
  );
  assert.deepEqual(
    plain(reduced.map((frame) => frame.sides)),
    plain(normal.map((frame) => frame.sides)),
  );
  assert.ok(
    reduced.every((frame) => frame.reducedMotion && frame.durationMs > 0),
  );
  assert.ok(
    reduced.reduce((total, frame) => total + frame.durationMs, 0) <
      normal.reduce((total, frame) => total + frame.durationMs, 0),
  );
  assert.equal(reduced.find((frame) => frame.attack).durationMs, 900);
  assert.equal(JSON.stringify({ before, next }), original);
  next.replay.duration_ms = 1200;
  assert.equal(
    buildReplay(before, next, { reducedMotion: true }).reduce(
      (total, frame) => total + frame.durationMs,
      0,
    ),
    1200,
  );
});

test("quiet rounds explain Rest and absent enemy plays without inferring hidden hands", () => {
  const before = state();
  before.sides.player.lanes[0] = card("Gary", { health: 2 });
  before.sides.opponent.hand = [card("SECRET")];
  const after = structuredClone(before);
  after.sides.player.lanes[0].health = 3;
  const next = transition(before, after, [
    reveal({ Gary: "rest" }),
    event("rest", {
      side: "player",
      card_id: "Gary",
      amount: 1,
      health_before: 2,
      health_after: 3,
    }),
  ]);
  const frames = buildReplay(before, next);
  const explanation = frames.find(
    (frame) => frame.phase === "reveal",
  ).description;
  assert.match(explanation, /No enemy card played/);
  assert.match(explanation, /Your characters chose Rest/);
  assert.match(explanation, /no attacks/);
  assert.ok(!JSON.stringify(frames).includes("SECRET"));
  assert.doesNotMatch(explanation, /afford|energy|hand/i);

  const enemy = card("enemy-recruit");
  after.sides.opponent.lanes[0] = enemy;
  const played = transition(
    before,
    after,
    [
      reveal({ Gary: "rest" }, { "enemy-recruit": "rest" }),
      event("place", { side: "opponent", card_id: enemy.id, lane: 0 }),
    ],
    { [enemy.id]: enemy },
  );
  assert.doesNotMatch(
    buildReplay(before, played).find((frame) => frame.phase === "reveal")
      .description,
    /No enemy card played/,
  );
});

test("replay defaults to the operating system's reduced-motion preference", () => {
  assert.equal(prefersReducedReplayMotion(), false);
  const queries = [];
  sandbox.window = {
    matchMedia: (query) => {
      queries.push(query);
      return { matches: true };
    },
  };
  try {
    assert.equal(prefersReducedReplayMotion(), true);
    const before = state();
    const frames = buildReplay(before, transition(before, before, [reveal()]));
    assert.ok(frames.every((frame) => frame.reducedMotion));
    assert.ok(
      queries.every((query) => query === "(prefers-reduced-motion: reduce)"),
    );
    assert.ok(
      buildReplay(before, transition(before, before, [reveal()]), {
        reducedMotion: false,
      }).every((frame) => !frame.reducedMotion),
    );
  } finally {
    delete sandbox.window;
  }
});
