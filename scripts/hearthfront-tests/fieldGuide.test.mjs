import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(name, dependencies = {}, globals = {}) {
  const sandbox = vm.createContext({
    exports: {},
    ...globals,
    require: (id) =>
      id.endsWith(".css") ? {} : (dependencies[id] ?? require(id)),
  });
  vm.runInContext(
    ts.transpileModule(
      readFileSync(new URL(`../../src/pages/Hearthfront/${name}`, import.meta.url), "utf8"),
      {
        fileName: name,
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
const dependencies = {
  "./Art": { CharacterArt: () => null },
  "./CoinIcon": { CoinIcon: () => null },
  "./ClaimFortCTA": load("ClaimFortCTA.tsx"),
  "./levelProgress": load("levelProgress.ts"),
};
const { default: FieldGuide } = load("FieldGuide.tsx", dependencies);
const settings = {
  pack_cost: 125,
  pack_size: 6,
  marketplace_fee_percent: 7,
  plan_seconds: 150,
  win_reward: 13,
  deck_size: 24,
  max_copies: 2,
  max_level: 10,
};
const noop = () => {};
const render = (props = {}) =>
  renderToStaticMarkup(
    React.createElement(FieldGuide, {
      settings,
      onClose: noop,
      onChapterChange: noop,
      ...props,
    }),
  );
function tabs(html) {
  return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
    .filter(([, attributes]) => attributes.includes('role="tab"'))
    .map(([, attributes, content]) => ({
      id: attributes.match(/\bid="([^"]+)"/)[1],
      selected: attributes.includes('aria-selected="true"'),
      tabIndex: Number(attributes.match(/tabindex="(-?\d+)"/)[1]),
      content,
    }));
}
function assertCurrentChapter(html, chapterId, label) {
  const buttons = tabs(html);
  assert.equal(buttons.length, 7);
  assert.equal(buttons.filter((button) => button.selected).length, 1);
  const selected = buttons.find((button) => button.selected);
  assert.ok(selected.id.endsWith(`-tab-${chapterId}`));
  assert.ok(selected.content.includes(label));
  assert.equal(selected.tabIndex, 0);
  assert.ok(
    buttons
      .filter((button) => !button.selected)
      .every((button) => button.tabIndex === -1),
  );
  const panel = html.match(/<section\b[^>]*role="tabpanel"[^>]*>/)[0];
  assert.ok(panel.includes(`aria-labelledby="${selected.id}"`));
}

test("field guide is a standalone article with an accessible quick start and guest action", () => {
  const html = render({ onClaimFort: noop });
  assert.match(
    html,
    /<article class="field-guide-page" aria-labelledby="[^"]+-title">/,
  );
  assert.match(
    html,
    /<h1[^>]*tabindex="-1"[^>]*>How to play Hearthfront<\/h1>/,
  );
  assert.doesNotMatch(html, /<dialog|role="dialog"|aria-modal/);
  assertCurrentChapter(html, "start", "Quick start");
  for (const step of [
    "Place a character",
    "Choose an order",
    "Engage to reveal both plans",
    "Break through a lane",
  ])
    assert.ok(html.includes(`<h4>${step}</h4>`));
  assert.match(html, /Guard costs 1 and halves incoming damage, rounded up/);
  assert.match(html, /Rest is free and heals 1 before combat/);
  assert.match(html, /24 cards in one deck for every mode/);
  assert.match(html, /Claim your free starter deck/);
  assert.doesNotMatch(html, /Try guided practice/);
  assert.match(html, /aria-label="Back to game"/);
  assert.match(html, /class="field-guide-previous" disabled=""/);
});

test("chapter route selects the matching tab and renders current server settings", () => {
  const round = render({ chapterId: "round" });
  assertCurrentChapter(round, "round", "Plan a round");
  assert.match(round, /Plan for up to 150 sec each round/);
  assert.doesNotMatch(round, /Your first battle in four steps/);
  assert.match(
    render({
      chapterId: "round",
      settings: { ...settings, plan_seconds: 120 },
    }),
    /Plan for up to 2 min each round/,
  );
  const economy = render({ chapterId: "economy" });
  assertCurrentChapter(economy, "economy", "Coins &amp; cards");
  assert.match(economy, /6 random cards/);
  assert.match(economy, /125 coins/);
  assert.match(economy, /7% sale fee/);
  assert.match(economy, /Every victory earns 13 coins/);
  assert.match(economy, /Back to the game/);
});

test("unknown chapter routes fall back to quick start and signed-in players get practice", () => {
  const html = render({ chapterId: "not-a-chapter", onPractice: noop });
  assertCurrentChapter(html, "start", "Quick start");
  assert.match(html, /Try guided practice/);
  assert.doesNotMatch(html, /Claim your free starter deck/);
  const collection = render({ chapterId: "survival" });
  assertCurrentChapter(collection, "survival", "Your collection");
  assert.match(
    collection,
    /automatically refilled with protected starter characters/,
  );
  assert.doesNotMatch(collection, /Restock your deck/);
});

function elements(node, predicate) {
  if (!React.isValidElement(node)) return [];
  return [
    ...(predicate(node) ? [node] : []),
    ...React.Children.toArray(node.props.children).flatMap((child) =>
      elements(child, predicate),
    ),
  ];
}

test("chapter controls route clicks, keyboard navigation, and previous/next without modal behavior", () => {
  const destinations = [];
  let scrolled = 0;
  let prevented = 0;
  let closed = 0;
  const { default: InteractiveGuide } = load(
    "FieldGuide.tsx",
    {
      ...dependencies,
      react: {
        ...React,
        useId: () => "guide-test",
        useRef: (value) => ({ current: value }),
        useEffect: noop,
      },
    },
    { window: { scrollTo: () => scrolled++ } },
  );
  const view = (chapterId) =>
    InteractiveGuide({
      settings,
      chapterId,
      onClose: () => closed++,
      onChapterChange: (id) => destinations.push(id),
    });
  const start = view("start");
  const buttons = elements(start, (node) => node.props.role === "tab");
  buttons[2].props.onClick();
  buttons[0].props.onKeyDown({ key: "End", preventDefault: () => prevented++ });
  buttons[6].props.onKeyDown({
    key: "ArrowRight",
    preventDefault: () => prevented++,
  });
  buttons[0].props.onKeyDown({
    key: "ArrowLeft",
    preventDefault: () => prevented++,
  });
  buttons[6].props.onKeyDown({
    key: "Home",
    preventDefault: () => prevented++,
  });
  assert.deepEqual(destinations, [
    "combat",
    "economy",
    "start",
    "economy",
    "start",
  ]);
  assert.equal(prevented, 4);
  assert.equal(scrolled, 5);
  const round = view("round");
  elements(
    round,
    (node) => node.props.className === "field-guide-previous",
  )[0].props.onClick();
  elements(
    round,
    (node) => node.props.className === "field-guide-next",
  )[0].props.onClick();
  assert.deepEqual(destinations.slice(-2), ["start", "combat"]);
  elements(
    view("economy"),
    (node) => node.props.className === "field-guide-next",
  )[0].props.onClick();
  assert.equal(closed, 1);
});
