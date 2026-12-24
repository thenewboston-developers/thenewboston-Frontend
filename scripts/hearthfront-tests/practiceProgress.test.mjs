import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(
      new URL("../../src/pages/Hearthfront/practiceProgress.ts", import.meta.url),
      "utf8",
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  sandbox,
);
const { readPracticeStatus, savePracticeStatus } = sandbox.exports;
const storage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
};

test("practice completion follows the player on a shared browser without skipping another player's first lesson", () => {
  const store = storage();
  assert.equal(readPracticeStatus("Gary", store), "new");
  savePracticeStatus("Gary", "completed", store);
  assert.equal(readPracticeStatus("Gary", store), "completed");
  assert.equal(readPracticeStatus("Steve", store), "new");
  savePracticeStatus("Steve", "skipped", store);
  assert.equal(readPracticeStatus("Steve", store), "skipped");
  assert.equal(readPracticeStatus("Gary", store), "completed");
});

test("leaving a replay does not erase completion", () => {
  const store = storage();
  savePracticeStatus("Gary", "completed", store);
  assert.equal(savePracticeStatus("Gary", "skipped", store), "completed");
  assert.equal(readPracticeStatus("Gary", store), "completed");
});

test("storage failure leaves practice available and returns a usable session status", () => {
  const unavailable = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  assert.equal(readPracticeStatus("Gary", unavailable), "new");
  assert.equal(
    savePracticeStatus("Gary", "completed", unavailable),
    "completed",
  );
});
