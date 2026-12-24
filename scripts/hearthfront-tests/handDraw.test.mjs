import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(name) {
  const sandbox = vm.createContext({ exports: {}, structuredClone });
  vm.runInContext(
    ts.transpileModule(
      readFileSync(new URL(`../../src/pages/Hearthfront/${name}.ts`, import.meta.url), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText,
    sandbox,
  );
  return sandbox.exports;
}
const { newestHandFirst, roundDrawIds, createHandDrawTracker } =
  load("handDraw");
const { buildReplay } = load("battleReplay");
const plain = (value) => JSON.parse(JSON.stringify(value));
const card = (id, type = "character") => ({ id, type, health: 3, attack: 2 });

function state() {
  const side = () => ({
    fort: 25,
    hand: [card("opening-a"), card("opening-b")],
    hand_count: 2,
    lanes: [null, null, null, null],
    bench: [],
    fallen: [],
    spent: [],
    deck_count: 16,
  });
  return {
    id: "battle",
    round: 1,
    status: "active",
    log: [],
    sides: { player: side(), opponent: side() },
  };
}
function nextRound(previous, draw = card("new-draw")) {
  const next = structuredClone(previous);
  next.round++;
  next.sides.player.hand.push(draw);
  next.sides.player.hand_count++;
  next.sides.player.deck_count--;
  return next;
}

test("new draws appear first without mutating server hand order or card data", () => {
  const next = nextRound(state());
  const before = structuredClone(next);
  assert.deepEqual(
    plain(newestHandFirst(next.sides.player.hand)).map((c) => c.id),
    ["new-draw", "opening-b", "opening-a"],
  );
  assert.deepEqual(next, before);
});

test("only a live adjacent round and a real deck draw qualify", () => {
  const previous = state();
  const next = nextRound(previous);
  assert.deepEqual(plain(roundDrawIds(previous, next)), ["new-draw"]);
  for (const changed of [
    { ...next, id: "other-battle" },
    { ...next, round: previous.round },
    { ...next, round: previous.round + 2 },
    { ...next, status: "finished" },
  ])
    assert.deepEqual(plain(roundDrawIds(previous, changed)), []);
  assert.deepEqual(
    plain(roundDrawIds({ ...previous, status: "finished" }, next)),
    [],
  );
  next.sides.player.deck_count = previous.sides.player.deck_count;
  assert.deepEqual(plain(roundDrawIds(previous, next)), []);
});

test("returning cards from any public zone are not mistaken for draws", () => {
  for (const zone of ["lanes", "bench", "fallen", "spent"]) {
    const previous = state();
    previous.sides.player[zone].push(card("returning"));
    const next = nextRound(previous);
    next.sides.player.hand.push(card("returning"));
    assert.deepEqual(plain(roundDrawIds(previous, next)), ["new-draw"], zone);
  }
  const previous = state();
  const next = nextRound(previous, card("new-item", "item"));
  assert.deepEqual(plain(roundDrawIds(previous, next)), ["new-item"]);
});

test("arrival waits until combat replay exposes the next-round hand", () => {
  const previous = state();
  const next = nextRound(previous);
  const reveal = {
    round: previous.round,
    type: "reveal",
    message: "Plans revealed",
    plans: {
      player: { placements: [], items: [], orders: {} },
      opponent: { placements: [], items: [], orders: {} },
    },
  };
  next.log = [reveal];
  next.replay = {
    round: previous.round,
    before: structuredClone(previous),
    cards: {},
    events: [reveal],
    duration_ms: 0,
  };
  const frames = buildReplay(previous, next);
  assert.ok(frames.length > 1);
  const tracker = createHandDrawTracker();
  tracker.receive(previous, next);
  for (const frame of frames.slice(0, -1))
    assert.deepEqual(plain(tracker.reveal(next, frame.sides.player.hand)), []);
  assert.equal(frames.at(-1).phase, "summary");
  assert.deepEqual(
    plain(tracker.reveal(next, frames.at(-1).sides.player.hand)),
    ["new-draw"],
  );
  assert.deepEqual(plain(tracker.reveal(next, next.sides.player.hand)), []);
});

test("polls, duplicate transitions, unplay/undo and remounts never repeat an arrival", () => {
  const previous = state();
  const next = nextRound(previous);
  const tracker = createHandDrawTracker();
  tracker.receive(previous, next);
  assert.deepEqual(plain(tracker.reveal(next, next.sides.player.hand)), [
    "new-draw",
  ]);
  tracker.receive(next, structuredClone(next));
  tracker.receive(previous, next);
  assert.deepEqual(plain(tracker.reveal(next, [])), []);
  assert.deepEqual(plain(tracker.reveal(next, next.sides.player.hand)), []);
  const remounted = createHandDrawTracker();
  assert.deepEqual(plain(remounted.reveal(next, next.sides.player.hand)), []);
  assert.deepEqual(
    plain(
      remounted.reveal({ ...next, status: "finished" }, next.sides.player.hand),
    ),
    [],
  );
  const later = nextRound(next, card("later-draw"));
  tracker.receive(next, later);
  assert.deepEqual(plain(tracker.reveal(later, later.sides.player.hand)), [
    "later-draw",
  ]);
});

test("skipping a replay reveals its draw once when the final hand appears", () => {
  const previous = state();
  const next = nextRound(previous);
  const tracker = createHandDrawTracker();
  tracker.receive(previous, next);
  assert.deepEqual(plain(tracker.reveal(next, previous.sides.player.hand)), []);
  assert.deepEqual(plain(tracker.reveal(next, next.sides.player.hand)), [
    "new-draw",
  ]);
  assert.deepEqual(plain(tracker.reveal(next, next.sides.player.hand)), []);
});
