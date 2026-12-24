import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
const sandbox = vm.createContext({
  exports: {},
  require: (id) => (id.endsWith(".css") ? {} : require(id)),
});
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/AsyncButton.tsx", import.meta.url), "utf8"),
    {
      fileName: "AsyncButton.tsx",
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText,
  sandbox,
);
const AsyncButton = sandbox.exports.default;
const render = (props = {}, children = "Claim your fort") =>
  renderToStaticMarkup(React.createElement(AsyncButton, props, children));

test("a pending form action disables submission and announces progress", () => {
  const markup = render({
    type: "submit",
    loading: true,
    loadingLabel: "Opening the gates…",
    className: "button primary",
  });
  assert.match(markup, /<button[^>]*type="submit"/);
  assert.match(markup, /disabled=""/);
  assert.match(markup, /aria-busy="true"/);
  assert.match(markup, /class="async-button button primary"/);
  assert.match(markup, /class="async-button-spinner" aria-hidden="true"/);
  assert.match(markup, /role="status">Please wait\./);
  assert.match(markup, /Opening the gates…/);
  assert.doesNotMatch(markup, /Claim your fort/);
});

test("pending actions keep their accessible label without a replacement label", () => {
  const markup = render({ loading: true }, "Withdraw application");
  assert.match(markup, /Withdraw application/);
  assert.match(markup, /aria-busy="true"/);
  assert.match(markup, /async-button-spinner/);
});

test("idle and unavailable actions never falsely show network progress", () => {
  const idle = render({ type: "button", loadingLabel: "Opening the gates…" });
  assert.match(idle, /Claim your fort/);
  assert.match(idle, /aria-busy="false"/);
  assert.doesNotMatch(idle, /disabled=|async-button-spinner|role="status"/);
  const unavailable = render({ disabled: true }, "Buy card");
  assert.match(unavailable, /disabled=""/);
  assert.match(unavailable, /aria-busy="false"/);
  assert.doesNotMatch(unavailable, /async-button-spinner|role="status"/);
});

test("form ownership and accessibility attributes reach the native button", () => {
  const markup = render({
    type: "submit",
    form: "create-alliance",
    name: "intent",
    value: "create",
    "aria-describedby": "alliance-help",
    "aria-label": "Create alliance",
  });
  assert.match(markup, /form="create-alliance"/);
  assert.match(markup, /name="intent"/);
  assert.match(markup, /value="create"/);
  assert.match(markup, /aria-describedby="alliance-help"/);
  assert.match(markup, /aria-label="Create alliance"/);
});
