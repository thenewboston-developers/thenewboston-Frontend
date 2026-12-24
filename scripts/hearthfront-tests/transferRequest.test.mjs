import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/transferRequest.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { getTransferRequest } = sandbox.exports;
const account = "a1b2c3d4".repeat(8);

function keys() {
  let count = 0;
  return { create: () => `request-${++count}`, count: () => count };
}

test("an uncertain payment keeps its key across retries and equivalent numeric input", () => {
  const ids = keys();
  const first = getTransferRequest(null, account, "20", ids.create);
  assert.equal(first.id, "request-1");
  assert.equal(first.target, account);
  assert.equal(first.amount, 20);
  for (const amount of [20, "020", "20.0", " 20 "]) {
    const retried = getTransferRequest(first, account, amount, ids.create);
    assert.equal(retried, first);
  }
  assert.equal(ids.count(), 1);
});

test("username selection and direct account addressing share a retry key", () => {
  const ids = keys();
  const selectedPlayer = { username: "Recipient", account_number: account };
  const first = getTransferRequest(
    null,
    selectedPlayer.account_number,
    20,
    ids.create,
  );
  const byAccount = getTransferRequest(
    first,
    `  ${account.toUpperCase()}  `,
    "020",
    ids.create,
  );
  const byUsernameAgain = getTransferRequest(
    byAccount,
    selectedPlayer.account_number,
    20,
    ids.create,
  );
  assert.equal(byAccount, first);
  assert.equal(byUsernameAgain, first);
  assert.equal(ids.count(), 1);
});

test("a different actual recipient or amount receives a new request key", () => {
  const ids = keys();
  const first = getTransferRequest(null, account, 20, ids.create);
  Object.freeze(first);
  const anotherRecipient = getTransferRequest(
    first,
    "f".repeat(64),
    20,
    ids.create,
  );
  const anotherAmount = getTransferRequest(first, account, 21, ids.create);
  assert.equal(anotherRecipient.id, "request-2");
  assert.equal(anotherAmount.id, "request-3");
  assert.equal(first.id, "request-1");
  assert.equal(first.amount, 20);
  assert.equal(first.target, account);
  assert.equal(anotherRecipient.target, "f".repeat(64));
  assert.equal(anotherAmount.amount, 21);
  assert.equal(ids.count(), 3);
});
