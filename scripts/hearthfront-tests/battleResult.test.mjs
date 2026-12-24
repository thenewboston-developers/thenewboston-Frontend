import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/battleResultState.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { battleResultReducer: reduce, initialBattleResult: initial } =
  sandbox.exports;
const active = { id: "battle-one", round: 8, status: "active" };
const completed = { ...active, status: "finished", winner: "player" };
const receive = (state, previous = active, next = completed) =>
  reduce(state, { type: "received", previous, next });
const replayDone = (state, matchId = active.id) =>
  reduce(state, { type: "replay-complete", matchId });

test("live victory, defeat, and draw wait for the final replay before appearing", () => {
  for (const winner of ["player", "opponent", "draw"]) {
    const waiting = receive(initial, active, { ...completed, winner });
    assert.equal(waiting.phase, "waiting");
    assert.equal(waiting.matchId, active.id);
    assert.equal(replayDone(waiting).phase, "visible");
  }
});

test("skipping replay or conceding without a replay releases the same one-time result", () => {
  const waiting = receive(initial, active, {
    ...completed,
    winner: "opponent",
    replay: undefined,
  });
  const visible = replayDone(waiting);
  assert.equal(visible.phase, "visible");
  assert.strictEqual(replayDone(visible), visible);
});

test("opening a finished battle from history or on a remount never queues a reveal", () => {
  assert.strictEqual(replayDone(initial), initial);
  assert.strictEqual(receive(initial, completed, completed), initial);
  const oldResult = replayDone(receive(initial));
  assert.equal(oldResult.phase, "visible");
  // A fresh Battle mounts with initial state, even for a just-finished match.
  assert.strictEqual(replayDone(initial, completed.id), initial);
});

test("review, Escape, and close dismissals remain dismissed after duplicate responses", () => {
  const dismissed = reduce(replayDone(receive(initial)), {
    type: "dismiss",
    matchId: active.id,
  });
  assert.equal(dismissed.phase, "dismissed");
  assert.strictEqual(receive(dismissed), dismissed);
  assert.strictEqual(replayDone(dismissed), dismissed);
  assert.strictEqual(receive(dismissed, completed, completed), dismissed);
});

test("ordinary rounds, different matches, and older responses cannot trigger a result", () => {
  assert.strictEqual(
    receive(initial, active, { ...active, round: 9 }),
    initial,
  );
  assert.strictEqual(
    receive(initial, active, { ...completed, id: "another" }),
    initial,
  );
  assert.strictEqual(
    receive(initial, active, { ...completed, round: 7 }),
    initial,
  );
  const waiting = receive(initial);
  assert.strictEqual(replayDone(waiting, "another"), waiting);
});

test("a later live battle can celebrate independently of an earlier dismissal", () => {
  const dismissed = reduce(replayDone(receive(initial)), {
    type: "dismiss",
    matchId: active.id,
  });
  const nextActive = { ...active, id: "battle-two" };
  const nextCompleted = { ...completed, id: "battle-two" };
  const queued = receive(dismissed, nextActive, nextCompleted);
  assert.equal(queued.phase, "waiting");
  assert.equal(replayDone(queued, "battle-two").phase, "visible");
});
