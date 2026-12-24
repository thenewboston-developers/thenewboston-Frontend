import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/packOpening.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { initialPackReveal, packRevealReducer, createPackPurchaseGate } =
  sandbox.exports;
const plain = (value) => JSON.parse(JSON.stringify(value));

test("a reveal cannot begin before server success and advances one purchased card at a time", () => {
  let state = initialPackReveal;
  assert.equal(packRevealReducer(state, { type: "next" }), state);
  assert.equal(packRevealReducer(state, { type: "all" }), state);
  state = packRevealReducer(state, {
    type: "ready",
    total: 5,
    reducedMotion: false,
  });
  assert.deepEqual(plain(state), { total: 5, revealed: 0, ready: true });
  for (let count = 1; count <= 5; count++) {
    const previous = state;
    state = packRevealReducer(state, { type: "next" });
    assert.equal(state.revealed, count);
    assert.equal(previous.revealed, count - 1);
  }
  assert.equal(packRevealReducer(state, { type: "next" }), state);
});

test("rerenders or duplicate ready events cannot reset a purchased pack", () => {
  const ready = packRevealReducer(initialPackReveal, {
    type: "ready",
    total: 5,
    reducedMotion: false,
  });
  const revealing = packRevealReducer(ready, { type: "next" });
  assert.equal(
    packRevealReducer(revealing, {
      type: "ready",
      total: 5,
      reducedMotion: false,
    }),
    revealing,
  );
  assert.equal(
    packRevealReducer(revealing, {
      type: "ready",
      total: 99,
      reducedMotion: true,
    }),
    revealing,
  );
});

test("skip and reduced motion expose all owned cards without replaying or exceeding the count", () => {
  let state = packRevealReducer(initialPackReveal, {
    type: "ready",
    total: 5,
    reducedMotion: false,
  });
  state = packRevealReducer(state, { type: "next" });
  const complete = packRevealReducer(state, { type: "all" });
  assert.deepEqual(plain(complete), { total: 5, revealed: 5, ready: true });
  assert.equal(packRevealReducer(complete, { type: "all" }), complete);
  assert.equal(packRevealReducer(complete, { type: "next" }), complete);
  assert.deepEqual(
    plain(
      packRevealReducer(initialPackReveal, {
        type: "ready",
        total: 5,
        reducedMotion: true,
      }),
    ),
    plain(complete),
  );
});

test("rapid purchase calls share one request and one server result", async () => {
  const buy = createPackPurchaseGate();
  let calls = 0;
  let resolve;
  const request = () => {
    calls++;
    return new Promise((done) => {
      resolve = done;
    });
  };
  const first = buy(request);
  const second = buy(request);
  const third = buy(request);
  assert.equal(first, second);
  assert.equal(first, third);
  await Promise.resolve();
  assert.equal(calls, 1);
  const cards = [{ id: "owned-card" }];
  resolve(cards);
  assert.equal(await first, cards);
  assert.equal(await second, cards);
  assert.equal(calls, 1);
});

test("a failed request stays single-flight and a later explicit retry can succeed", async () => {
  const buy = createPackPurchaseGate();
  let calls = 0;
  const request = () => {
    calls++;
    throw new Error("Insufficient coins");
  };
  const first = buy(request);
  assert.equal(buy(request), first);
  await assert.rejects(first, /Insufficient coins/);
  assert.equal(calls, 1);
  const result = await buy(async () => {
    calls++;
    return ["new-card"];
  });
  assert.deepEqual(result, ["new-card"]);
  assert.equal(calls, 2);
});
