import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/accountRefresh.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { createAccountRefreshGuard } = sandbox.exports;

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

test("delayed victory refresh credits the wallet without clearing the next stage", async () => {
  const guard = createAccountRefreshGuard();
  let match = { id: "stage-one", status: "finished", round: 10 };
  let balance = 0;
  const response = deferred();
  const snapshot = guard.begin();
  const refreshing = response.promise.then((result) => {
    if (!guard.isCurrent(snapshot)) return;
    balance = result.balance;
    match = guard.refreshedMatch(snapshot, match, result.match);
  });

  // The completion refresh already observed no active match, but another
  // endpoint delays Promise.all while Continue successfully starts stage two.
  guard.changeMatch();
  const nextStage = { id: "stage-two", status: "active", round: 1 };
  match = nextStage;
  response.resolve({ balance: 10, match: null });
  await refreshing;
  assert.equal(balance, 10);
  assert.equal(match, nextStage);
});

test("a pre-start snapshot cannot replace a newly started or resumed skirmish", () => {
  for (const staleIncoming of [
    null,
    { id: "old-battle", status: "active", round: 8 },
  ]) {
    const guard = createAccountRefreshGuard();
    const snapshot = guard.begin();
    guard.changeMatch();
    const current = { id: "new-battle", status: "active", round: 1 };
    assert.equal(
      guard.refreshedMatch(snapshot, current, staleIncoming),
      current,
    );
  }
});

test("direct round and completion updates survive an older refresh of the same battle", () => {
  for (const current of [
    { id: "battle", status: "active", round: 5 },
    { id: "battle", status: "finished", round: 4 },
  ]) {
    const guard = createAccountRefreshGuard();
    const snapshot = guard.begin();
    guard.changeMatch();
    assert.equal(
      guard.refreshedMatch(snapshot, current, {
        id: "battle",
        status: "active",
        round: 4,
      }),
      current,
    );
  }
});

test("an authoritative empty refresh retains a result but clears an unchanged active match", () => {
  const guard = createAccountRefreshGuard();
  const snapshot = guard.begin();
  const completed = {
    id: "battle",
    status: "finished",
    coin_reward: { amount: 10 },
  };
  assert.equal(guard.refreshedMatch(snapshot, completed, null), completed);
  assert.equal(
    guard.refreshedMatch(snapshot, { id: "battle", status: "active" }, null),
    null,
  );
  assert.equal(guard.refreshedMatch(snapshot, null, null), null);
  const active = { id: "other-tab-battle", status: "active", round: 2 };
  assert.equal(guard.refreshedMatch(snapshot, completed, active), active);
});

test("sign-out and a subsequent sign-in invalidate previous-account responses", async () => {
  const guard = createAccountRefreshGuard();
  const response = deferred();
  const old = guard.begin();
  let balance = 0;
  let match = null;
  const refreshing = response.promise.then((result) => {
    if (!guard.isCurrent(old)) return;
    balance = result.balance;
    match = guard.refreshedMatch(old, match, result.match);
  });
  const signedOut = guard.changeAccount();
  const signedIn = guard.changeAccount();
  assert.notEqual(signedOut, signedIn);
  assert.equal(guard.accountVersion(), signedIn);
  const currentAccountMatch = {
    id: "second-account-battle",
    status: "active",
    round: 1,
  };
  match = currentAccountMatch;
  response.resolve({
    balance: 1000,
    match: { id: "first-account-battle", status: "active" },
  });
  await refreshing;
  assert.equal(balance, 0);
  assert.equal(match, currentAccountMatch);
  assert.equal(
    guard.refreshedMatch(old, currentAccountMatch, null),
    currentAccountMatch,
  );
  const fresh = guard.begin();
  assert.equal(guard.isCurrent(fresh), true);
  assert.equal(
    guard.refreshedMatch(fresh, null, currentAccountMatch),
    currentAccountMatch,
  );
});

test("overlapping refreshes cannot restore an older wallet or battle snapshot", () => {
  const guard = createAccountRefreshGuard();
  const older = guard.begin();
  const newer = guard.begin();
  assert.equal(guard.isCurrent(older), false);
  assert.equal(guard.isCurrent(newer), true);
  const current = { id: "battle", status: "active", round: 6 };
  assert.equal(
    guard.refreshedMatch(older, current, {
      id: "battle",
      status: "active",
      round: 5,
    }),
    current,
  );
});
