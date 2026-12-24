import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({
  exports: {},
  Date,
  Map,
  Set,
  Promise,
  Error,
});
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/liveDataStore.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { createLiveDataStore } = sandbox.exports;
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

test("concurrent page mounts, preloads and slow polls share one request", async () => {
  const store = createLiveDataStore();
  const pending = deferred();
  let calls = 0;
  const read = () => {
    calls++;
    return pending.promise;
  };
  const first = store.load("crafting", read);
  assert.equal(store.load("crafting", read), first);
  assert.equal(store.load("crafting", read, true), first);
  await Promise.resolve();
  assert.equal(calls, 1);
  pending.resolve({ materials: { herbs: 2 } });
  await first;
  assert.equal(store.snapshot("crafting").data.materials.herbs, 2);
});

test("revisits reuse recent data and preserve it during background refresh", async () => {
  let now = 1000;
  const store = createLiveDataStore(() => now);
  const first = { bank_coins: 200 };
  await store.load("alliances", async () => first);
  const snapshot = store.snapshot("alliances");
  await store.load("alliances", () => {
    throw new Error("should be cached");
  });
  assert.equal(store.snapshot("alliances"), snapshot);
  now += 5001;
  const next = deferred();
  const refresh = store.load("alliances", () => next.promise);
  assert.equal(store.snapshot("alliances"), snapshot);
  next.resolve({ bank_coins: 1000 });
  await refresh;
  assert.equal(store.snapshot("alliances").updatedAt, now);
  assert.equal(store.snapshot("alliances").data.bank_coins, 1000);
});

test("mutation invalidation rejects a pre-mutation response even after a new read", async () => {
  const store = createLiveDataStore();
  const stale = deferred();
  const first = store.load("crafting", () => stale.promise);
  store.invalidate();
  await store.load("crafting", async () => ({ herbs: 0 }));
  stale.resolve({ herbs: 2 });
  await first;
  assert.equal(store.snapshot("crafting").data.herbs, 0);
});

test("account changes clear visible data and reject previous-account responses", async () => {
  const store = createLiveDataStore();
  let notifications = 0;
  const unsubscribe = store.subscribe("crafting", () => notifications++);
  await store.load("crafting", async () => ({ owner: "A" }));
  const stale = deferred();
  const first = store.load("crafting", () => stale.promise, true);
  store.clear();
  assert.equal(store.snapshot("crafting").data, null);
  await store.load("crafting", async () => ({ owner: "B" }));
  stale.resolve({ owner: "A" });
  await first;
  assert.equal(store.snapshot("crafting").data.owner, "B");
  assert.equal(notifications, 3);
  unsubscribe();
});

test("failed refreshes retain inventory, report errors and can retry immediately", async () => {
  const store = createLiveDataStore();
  await store.load("crafting", async () => ({ herbs: 3 }));
  await assert.rejects(
    store.load(
      "crafting",
      async () => {
        throw new Error("offline");
      },
      true,
    ),
    /offline/,
  );
  assert.equal(store.snapshot("crafting").data.herbs, 3);
  assert.equal(store.snapshot("crafting").error, "offline");
  await store.load("crafting", async () => ({ herbs: 4 }));
  assert.equal(store.snapshot("crafting").data.herbs, 4);
  assert.equal(store.snapshot("crafting").error, "");
});
