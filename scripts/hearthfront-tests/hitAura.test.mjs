import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
function loadModule(name) {
  const sandbox = vm.createContext({
    exports: {},
    require: (id) => (id.endsWith(".css") ? {} : require(id)),
  });
  vm.runInContext(
    ts.transpileModule(
      readFileSync(new URL(`../../src/pages/Hearthfront/${name}`, import.meta.url), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      },
    ).outputText,
    sandbox,
  );
  return sandbox.exports;
}
const { buildAttackStrikes, getAttackElement } = loadModule(
  "attackPresentation.ts",
);
const { HitAura } = loadModule("HitAura.tsx");

const attack = {
  type: "attack",
  round: 1,
  message: "Attack",
  raw_damage: 4,
  amount: 3,
  health_lost: 2,
  health_before: 2,
  guard_prevented: 1,
};
const strikes = buildAttackStrikes(attack);
const box = { x: 40, y: 20, width: 170, height: 230, radius: 6 };
const render = (props) =>
  renderToStaticMarkup(
    React.createElement(
      "svg",
      null,
      React.createElement(HitAura, {
        id: "effect",
        element: "fire",
        box,
        strikes,
        initialElapsed: 0,
        elapsedMs: 0,
        durationMs: 1100,
        ...props,
      }),
    ),
  );
const count = (markup, pattern) => markup.match(pattern)?.length ?? 0;

test("the recipient's border takes the attacker's element, never the defender's", () => {
  assert.equal(
    getAttackElement(
      { ...attack, card_element: "FIRE", target_element: "water" },
      { element: "nature" },
    ),
    "fire",
  );
  assert.equal(getAttackElement(attack, { element: "Lightning" }), "lightning");
  assert.equal(getAttackElement({ ...attack, target_element: "water" }), null);
  assert.equal(getAttackElement({ ...attack, card_element: "shadow" }), null);
});

test("each element draws its own border around the recipient", () => {
  for (const [element, signature] of [
    ["fire", /class="hit-flame"/g],
    ["lightning", /class="hit-arc"/g],
    ["water", /class="hit-wave"/g],
    ["nature", /class="hit-vine"/g],
  ]) {
    const markup = render({ element });
    assert.match(markup, new RegExp(`data-element="${element}"`));
    assert.ok(count(markup, signature) > 0, `${element} draws its border`);
    assert.match(markup, /transform="translate\(40\.0 20\.0\)"/);
  }
});

test("the border appears with the first impact and fades before the next frame", () => {
  const joinedLate = render({ initialElapsed: 200 });
  assert.match(joinedLate, /--aura-delay:160ms/);
  assert.match(joinedLate, /--aura-out-delay:640ms/);
  assert.match(render({ elapsedMs: 359 }), /data-active="false"/);
  assert.match(render({ elapsedMs: 360 }), /data-active="true"/);
  assert.equal(render({ strikes: [] }), "<svg></svg>");
});

test("every landed strike pulses once, keeping Guard and overkill distinct", () => {
  const markup = render({ element: "water" });
  assert.equal(count(markup, /class="hit-aura-pulse"/g), strikes.length);
  assert.deepEqual(
    [...markup.matchAll(/data-kind="(\w+)"/g)].map((match) => match[1]),
    ["guard", "damage", "damage", "overkill"],
  );
  for (const strike of strikes)
    assert.match(markup, new RegExp(`--impact-delay:${strike.impactMs}ms`));
});

test("shapes stay the same across hit ticks for the same recipient", () => {
  for (const element of ["fire", "lightning", "water", "nature"])
    assert.equal(
      render({ element, elapsedMs: 500 }).replace(/data-active="\w+"/, ""),
      render({ element, elapsedMs: 900 }).replace(/data-active="\w+"/, ""),
    );
});
