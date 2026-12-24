import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(ts.transpileModule(
  readFileSync(new URL("../../src/pages/Hearthfront/accountData.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText, sandbox);
const { loadAccountData, loadInitialSession } = sandbox.exports;

function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

test("session lookup uses the shared JWT endpoint without a cookie handshake", async () => {
  const calls = [];
  const session = {user: {username: "Player"}};
  const actual = await loadInitialSession((path) => {calls.push(path); return Promise.resolve(session);});
  assert.deepEqual(calls, ["me"]);
  assert.equal(actual, session);
  const denied = Object.assign(new Error("Sign in"), {status: 401});
  await assert.rejects(loadInitialSession(() => Promise.reject(denied)), error => error === denied);
});

test("the first playable screen does not wait for wallet, market, or battle history", async () => {
  const background = deferred();
  const session = { user: { username: "Player" }, account: { balance: 10 } };
  const calls = [];
  const data = loadAccountData((path) => {
    calls.push(path);
    if (["listings", "wallet", "matches"].includes(path)) return background.promise;
    return Promise.resolve({ path });
  }, session);
  let secondaryReady = false;
  const secondary = data.secondary.then(() => { secondaryReady = true; });
  const [me, collection, deck, match] = await data.primary;
  assert.equal(me, session);
  assert.equal(calls.includes("me"), false, "reuse the authenticated session response");
  assert.deepEqual([collection.path, deck.path, match.path], ["collection", "deck", "matches/current"]);
  assert.equal(secondaryReady, false);
  assert.ok(calls.includes("wallet"), "optional reads still start in parallel");
  background.resolve({});
  await secondary;
});

test("normal refreshes still fetch the current account instead of reusing stale balances", async () => {
  const calls = [];
  const data = loadAccountData((path) => { calls.push(path); return Promise.resolve({ path }); });
  const [me] = await data.primary;
  await data.secondary;
  assert.equal(me.path, "me");
  assert.equal(calls.filter((path) => path === "me").length, 1);
});

test("a secondary endpoint failure does not discard core game data", async () => {
  const failure = new Error("Wallet unavailable");
  const data = loadAccountData((path) => path === "wallet"
    ? Promise.reject(failure)
    : Promise.resolve({ path }));
  const failed = assert.rejects(data.secondary, (error) => error === failure);
  const primary = await data.primary;
  assert.equal(primary[3].path, "matches/current");
  await failed;
});
