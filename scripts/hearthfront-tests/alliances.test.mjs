import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
const require = createRequire(import.meta.url);
function load(name, dependencies = {}) {
  const sandbox = vm.createContext({
    exports: {},
    Date,
    document: { body: {}, getElementById: () => ({}) },
    Map,
    require: (id) =>
      id.endsWith(".css")
        ? {}
        : (dependencies[id] ?? (id === "./host" ? {gameScrollElement: () => ({style: {overflow: ""}})} : undefined) ??
          (id === "./AsyncButton" ? load("AsyncButton.tsx") : require(id))),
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
const helpers = load("alliances.ts");
const {
  battleEndpoint,
  timeRemaining,
  quantity,
  projectProgress,
  craftingBlock,
  settleAllianceMutation,
} = helpers;
const recipe = {
  id: "ward",
  name: "Ward",
  scope: "alliance",
  output_definition_id: "ward",
  ingredients: { ore: 3, essence: 2 },
  required_balance: 1000,
  duration_seconds: 900,
};
const project = {
  id: "project",
  recipe_id: "ward",
  output_definition_id: "ward",
  status: "active",
  progress_seconds: 200,
  duration_seconds: 900,
  remaining_seconds: 700,
  required_balance: 1000,
  created_at: "2030-01-01T00:00:00Z",
};
test("war routes remain separate from ordinary match endpoints", () => {
  assert.equal(battleEndpoint({ id: "ordinary-id" }), "matches/ordinary-id");
  assert.equal(
    battleEndpoint({ id: "war/id", mode: "war" }),
    "war-battles/war%2Fid",
  );
});
test("countdown never produces a negative time or sixty-minute remainder", () => {
  const now = Date.parse("2030-01-01T00:00:00Z");
  assert.equal(timeRemaining(undefined, now), "—");
  assert.equal(timeRemaining("bad timestamp", now), "—");
  assert.equal(
    timeRemaining(new Date(now - 1).toISOString(), now),
    "Updating…",
  );
  assert.equal(
    timeRemaining(new Date(now + 7199000).toISOString(), now),
    "1h 59m",
  );
  assert.equal(
    timeRemaining(new Date(now + 61500).toISOString(), now),
    "1m 2s",
  );
});
test("economic quantity only accepts positive safe whole numbers", () => {
  for (const value of ["0", "-1", "1.5", "1e3", "", "9007199254740992", "NaN"])
    assert.equal(quantity(value), null);
  assert.equal(quantity(" 42 "), 42);
});
test("craft display advances only eligible projects and waits for authoritative completion", () => {
  assert.equal(projectProgress(project, 1000, 61000).remaining, 640);
  assert.equal(
    projectProgress(
      { ...project, paused_reason: "Bank needs coins" },
      1000,
      61000,
    ).remaining,
    700,
  );
  assert.equal(projectProgress(project, 61000, 1000).remaining, 700);
  assert.equal(projectProgress(project, 0, 10000000).percent, 100);
  assert.equal(projectProgress(project, 0, 10000000).remaining, 0);
  assert.equal(project.status, "active");
});
test("new craft eligibility follows readiness, bank tier, slots, and supplies", () => {
  const supplies = { ore: 3, essence: 2 };
  assert.equal(
    craftingBlock(recipe, [], supplies, 1000, "peaceful", 2),
    "Become Ready for war",
  );
  assert.equal(
    craftingBlock(recipe, [], supplies, 1000, "war", 2),
    "Forge paused during war",
  );
  assert.match(
    craftingBlock(recipe, [], supplies, 999, "ready", 1),
    /Requires 1,000 bank coins/,
  );
  assert.equal(
    craftingBlock(recipe, [project], supplies, 1000, "ready", 1),
    "All forge slots are busy",
  );
  assert.equal(
    craftingBlock(recipe, [], { ore: 3 }, 1000, "ready", 2),
    "More supplies needed",
  );
  assert.equal(
    craftingBlock(recipe, [project], supplies, 1000, "ready", 2),
    null,
  );
  const personal = { ...recipe, scope: "personal", required_balance: 0 };
  assert.equal(
    craftingBlock(personal, [project], supplies, 0),
    "Finish your current project",
  );
  assert.equal(craftingBlock(personal, [], supplies, 0), null);
});
test("a committed transaction stays successful when refreshing fails", async () => {
  let mutations = 0,
    warnings = 0;
  const result = await settleAllianceMutation(
    async () => {
      mutations++;
      return { id: "committed" };
    },
    async () => {
      throw new Error("offline");
    },
    () => warnings++,
  );
  assert.equal(result.id, "committed");
  assert.equal(mutations, 1);
  assert.equal(warnings, 1);
});
test("a rejected transaction never triggers a success refresh", async () => {
  let refreshes = 0,
    warnings = 0;
  await assert.rejects(
    settleAllianceMutation(
      async () => {
        throw new Error("insufficient coins");
      },
      async () => refreshes++,
      () => warnings++,
    ),
    /insufficient coins/,
  );
  assert.equal(refreshes, 0);
  assert.equal(warnings, 0);
});
const worldSceneArt = load("WorldSceneArt.tsx", {
  "./worldImageSources": load("worldImageSources.ts", {
    "./worldImageManifest": load("worldImageManifest.ts"),
  }),
});
const craftingView = { data: null };
const craftingDependencies = {
  "./WorldSceneArt": worldSceneArt,
  "./alliances": helpers,
  "./cardText": load("cardText.ts"),
  "./Art": { CharacterArt: () => null },
  "./CoinIcon": { CoinIcon: () => null },
  "./CoinEarningPanel": load("CoinEarningPanel.tsx", {
    "./CoinIcon": { CoinIcon: () => null },
  }),
  "./AllianceUi": {
    useClock: () => 1000,
    assetName: (id) => id,
    SupplyArt: () => null,
    useLiveData: () => ({
      data: craftingView.data,
      error: "",
      load: async () => {},
      updatedAt: 1000,
    }),
    useAllianceAction: () => ({ busy: false, run: async () => ({}) }),
  },
};
const {
  default: CraftingPage,
  Workshop,
  RecipeBook,
  RecipeBookPage,
} = load("CraftingPage.tsx", craftingDependencies);

test("workshop renders blocked starts and explains paused progress without promising completion", () => {
  const props = {
    recipes: [recipe],
    projects: [{ ...project, paused_reason: "Crafting pauses during war." }],
    materials: { ore: 8, essence: 5 },
    balance: 1200,
    loadedAt: 1000,
    slots: 2,
    busy: false,
    alliance: true,
    state: "war",
    onCraft() {},
  };
  const html = renderToStaticMarkup(React.createElement(Workshop, props));
  assert.match(html, /disabled=""[^>]*>Forge paused during war/);
  assert.match(html, /Crafting pauses during war/);
  assert.match(html, /Ingredients are spent when you start/);
  assert.doesNotMatch(html, /Starts paused/);
});

test("craft durations use singular and plural labels", () => {
  assert.equal(helpers.craftingDuration(60), "1 minute");
  assert.equal(helpers.craftingDuration(300), "5 minutes");
  assert.equal(helpers.craftingDuration(3600), "1 hour");
});

test("recipe output shows separate catalog lore and the actual item ability", () => {
  const output = {
    name: "Ward",
    type: "item",
    item_type: "shield",
    amount: 7,
    play_cost: 2,
    description: "A charm from the catalog.",
  };
  const html = renderToStaticMarkup(
    React.createElement(Workshop, {
      recipes: [{ ...recipe, output }],
      projects: [],
      materials: { ore: 8, essence: 5 },
      balance: 1200,
      loadedAt: 1000,
      slots: 2,
      busy: false,
      alliance: true,
      state: "ready",
      onCraft() {},
    }),
  );
  assert.match(html, /recipe-lore[^>]*>A charm from the catalog/);
  assert.match(html, /Absorb 7 damage this round, after Guard/);
  assert.match(html, /2 energy to play/);
});

const membershipView = { overview: null, busy: false, pendingPath: null };
const allianceIdentity = load("AllianceIdentity.tsx", {
  "./PlayerAvatar": load("PlayerAvatar.tsx"),
});
const {
  default: AlliancePage,
  SharedDeckPanel,
  ForgeTierProgress,
} = load("AlliancePage.tsx", {
  "./WorldSceneArt": worldSceneArt,
  "./api": {},
  "./Art": { CharacterArt: () => null },
  "./PlayerAvatar": { default: () => null },
  "./alliances": helpers,
  "./CoinIcon": { CoinIcon: () => null },
  "./CraftingPage": { Workshop: () => null },
  "./AllianceIdentity": allianceIdentity,
  "./AllianceUi": {
    useClock: () => Date.parse("2030-01-01T00:00:00Z"),
    useLiveData: () => ({
      data: membershipView.overview,
      error: "",
      updatedAt: 0,
      load: async () => {},
    }),
    useAllianceAction: () => ({
      busy: membershipView.busy,
      pendingPath: membershipView.pendingPath,
      run: async () => ({}),
    }),
    AssetList: () => null,
    ConfirmDialog: () => null,
    assetName: (id) => id,
  },
});
const emptyAlliance = {
  id: "empty-alliance",
  name: "The Empty Keep",
  description: "A company worth returning to.",
  state: "peaceful",
  bank_coins: 300,
  materials: {},
  items: {},
  member_count: 0,
  peace_at: null,
  cooldown_until: null,
  active_war_id: null,
  forge_slots: 1,
  minimum_bank: 200,
  mine: false,
  can_rejoin: false,
};
const pendingMembership = {
  id: "pending-request",
  alliance_id: emptyAlliance.id,
  alliance_name: emptyAlliance.name,
  username: "Returning-player",
  kind: "request",
  status: "pending",
  created_at: "2030-01-01T00:00:00Z",
  can_rejoin: false,
  alliance_empty: true,
};
function renderMembership(
  alliances,
  invitations = [],
  busy = false,
  pendingPath = null,
) {
  membershipView.overview = {
    player_id: 1,
    mine: null,
    alliances,
    invitations,
    settings: {
      minimum_bank: 200,
      forge_tiers: [200, 1000, 3000],
      ready_exit_seconds: 3600,
    },
  };
  membershipView.busy = busy;
  membershipView.pendingPath = pendingPath;
  return renderToStaticMarkup(
    React.createElement(AlliancePage, {
      me: { user: { username: "Returning-player" }, account: { balance: 0 } },
      cards: [],
      onBattle: async () => {},
      onProfile() {},
      onRefresh: async () => {},
      notify() {},
    }),
  );
}
function buttonTags(html, label) {
  return [...html.matchAll(/<button\b([^>]*)>(.*?)<\/button>/gs)]
    .filter(([, , text]) => text === label)
    .map(([, attributes]) => attributes);
}
test("last member can rejoin from the directory despite an existing pending request", () => {
  const html = renderMembership(
    [{ ...emptyAlliance, can_rejoin: true }],
    [{ ...pendingMembership, can_rejoin: true }],
  );
  const rejoin = buttonTags(html, "Rejoin alliance");
  assert.equal(
    rejoin.length,
    2,
    "directory and pending-request recovery are both available",
  );
  for (const attributes of rejoin) assert.doesNotMatch(attributes, /disabled/);
  assert.equal(buttonTags(html, "Pending").length, 0);
  assert.match(html, /You can rejoin as its last member/);
});
test("pending request recovery remains available when the alliance is outside the directory page", () => {
  const html = renderMembership(
    [],
    [{ ...pendingMembership, can_rejoin: true }],
  );
  const rejoin = buttonTags(html, "Rejoin alliance");
  assert.equal(rejoin.length, 1);
  assert.doesNotMatch(rejoin[0], /disabled/);
});
test("outsiders cannot request an empty alliance with nobody available to approve", () => {
  const html = renderMembership([emptyAlliance]);
  assert.equal(buttonTags(html, "Rejoin alliance").length, 0);
  const unavailable = buttonTags(html, "Awaiting reopening");
  assert.equal(unavailable.length, 1);
  assert.match(unavailable[0], /disabled/);
  assert.match(html, /no members can approve requests/);
  assert.match(html, /Its last member must rejoin to reopen it/);
});
test("an outsider's pending empty-alliance request explains the approval wait", () => {
  const html = renderMembership([], [pendingMembership]);
  assert.equal(buttonTags(html, "Rejoin alliance").length, 0);
  assert.match(html, /No members are available to approve your request/);
  assert.match(html, /Waiting for the last member to reopen the alliance/);
});
test("ordinary pending requests stay disabled and existing invitations can still be accepted", () => {
  const pendingHtml = renderMembership(
    [{ ...emptyAlliance, member_count: 2 }],
    [{ ...pendingMembership, alliance_empty: false }],
  );
  assert.match(buttonTags(pendingHtml, "Pending")[0], /disabled/);
  const inviteHtml = renderMembership(
    [],
    [{ ...pendingMembership, kind: "invitation" }],
  );
  assert.equal(buttonTags(inviteHtml, "Accept").length, 1);
  assert.doesNotMatch(buttonTags(inviteHtml, "Accept")[0], /disabled/);
  assert.equal(buttonTags(inviteHtml, "Decline").length, 1);
  assert.doesNotMatch(buttonTags(inviteHtml, "Decline")[0], /disabled/);
});
test("rejoin buttons respect the in-flight mutation lock", () => {
  const html = renderMembership(
    [{ ...emptyAlliance, can_rejoin: true }],
    [{ ...pendingMembership, can_rejoin: true }],
    true,
  );
  for (const attributes of buttonTags(html, "Rejoin alliance"))
    assert.match(attributes, /disabled/);
});

test("players can withdraw their own pending applications, including empty alliances", () => {
  const pending = renderMembership([], [pendingMembership]);
  assert.equal(buttonTags(pending, "Withdraw application").length, 1);
  assert.doesNotMatch(
    buttonTags(pending, "Withdraw application")[0],
    /disabled/,
  );
  const locked = renderMembership([], [pendingMembership], true);
  assert.match(buttonTags(locked, "Withdraw application")[0], /disabled/);
  const invitation = renderMembership(
    [],
    [{ ...pendingMembership, kind: "invitation" }],
  );
  assert.equal(buttonTags(invitation, "Withdraw application").length, 0);
  assert.equal(buttonTags(invitation, "Decline").length, 1);
});

test("create alliance advertises pending work with a spinner and accessible status", () => {
  const html = renderMembership([], [], true, "alliances");
  assert.match(
    html,
    /<button[^>]*disabled=""[^>]*aria-busy="true"[^>]*>[\s\S]*?async-button-spinner[\s\S]*?Creating alliance…/,
  );
  assert.match(html, /role="status">Please wait/);
});

test("directory cards show the alliance emblem, member portraits and shared resources", () => {
  const html = renderMembership([
    {
      ...emptyAlliance,
      name: "The Mossy Fellowship",
      emblem_url: "/api/hearthfront/alliances/moss/emblem/image?v=2",
      member_count: 7,
      member_preview: [
        { player_id: 1, username: "Mary", avatar_url: "/avatars/mary.webp" },
        { player_id: 2, username: "Dave", avatar_url: null },
        { player_id: 3, username: "Eve", avatar_url: null },
        { player_id: 4, username: "Rose", avatar_url: null },
      ],
    },
  ]);
  assert.match(html, /alt="The Mossy Fellowship emblem"/);
  assert.match(html, /src="\/avatars\/mary.webp"/);
  assert.match(html, /aria-label="Dave&#x27;s avatar"/);
  assert.match(html, /alliance-avatar-overflow">\+3/);
  assert.match(html, /300<\/strong> bank coins/);
  assert.match(html, /1 forge slot/);
});

test("activity preserves former member portraits and uses a neutral icon for system events", () => {
  const html = renderToStaticMarkup(
    React.createElement(allianceIdentity.AllianceActivityLog, {
      events: [
        {
          id: 1,
          actor: "Mary",
          actor_avatar_url: "/avatars/mary.webp",
          message: "Mary rejoined the empty alliance.",
          created_at: "2030-01-01T00:00:00Z",
        },
        {
          id: 2,
          actor: "Dave",
          actor_avatar_url: null,
          message: "Dave left.",
          created_at: "2030-01-01T00:00:00Z",
        },
        {
          id: 3,
          actor: null,
          message: "Peace began.",
          created_at: "2030-01-01T00:00:00Z",
        },
      ],
    }),
  );
  assert.match(html, /src="\/avatars\/mary.webp"/);
  assert.match(html, /aria-label="Dave&#x27;s avatar"/);
  assert.match(html, /aria-label="Alliance activity"/);
  assert.match(html, /<time dateTime="2030-01-01T00:00:00Z"/);
});

test("one deck stays editable during peace, readiness, and war without another setup step", () => {
  for (const state of ["peaceful", "ready", "war"]) {
    const html = renderToStaticMarkup(
      React.createElement(SharedDeckPanel, {
        alliance: { ...emptyAlliance, state, current_deck_size: 24 },
      }),
    );
    assert.match(html, /ONE DECK FOR EVERY BATTLE/);
    assert.match(html, /24\/24 cards/);
    assert.match(html, /href="#collection"[^>]*>[\s\S]*?Edit deck/);
    assert.match(html, /Changes apply to your next/);
    assert.match(html, /battles already in progress keep their starting cards/);
    assert.match(html, /Campaign battles consume played items/);
    assert.doesNotMatch(html, /Copy your|locked|save-war-deck|war-deck/);
  }
});

const tierRecipes = [
  { ...recipe, id: "amber-edge", name: "Amber Edge", required_balance: 200 },
  {
    ...recipe,
    id: "moonwell-flask",
    name: "Moonwell Flask",
    required_balance: 1000,
  },
  {
    ...recipe,
    id: "moonweave-mantle",
    name: "Moonweave Mantle",
    required_balance: 3000,
  },
].map((entry) => ({
  ...entry,
  output_definition_id: entry.id,
  output: {
    name: entry.name,
    type: "item",
    item_type: "shield",
    amount: 6,
    play_cost: 2,
  },
}));
const tierThresholds = [200, 1000, 3000];
test("craft tier progress handles thresholds, withdrawals, and a fully funded bank", () => {
  const below = helpers.forgeTierProgress(150, tierThresholds, tierRecipes);
  assert.equal(below.remaining, 50);
  assert.equal(below.percent, 75);
  assert.equal(below.next.recipes[0].name, "Amber Edge");
  const first = helpers.forgeTierProgress(200, tierThresholds, tierRecipes);
  assert.equal(first.next.balance, 1000);
  assert.equal(first.remaining, 800);
  assert.equal(first.next.slots, 2);
  assert.equal(
    helpers.forgeTierProgress(999, tierThresholds, tierRecipes).next.balance,
    1000,
  );
  assert.equal(
    helpers.forgeTierProgress(1000, tierThresholds, tierRecipes).next.balance,
    3000,
  );
  for (const bank of [3000, 4500]) {
    const funded = helpers.forgeTierProgress(bank, tierThresholds, tierRecipes);
    assert.equal(funded.next, null);
    assert.equal(funded.remaining, 0);
    assert.equal(funded.percent, 100);
  }
});

test("alliance craft progress names the new items and distinguishes funding from craft readiness", () => {
  const render = (bank_coins, state) =>
    renderToStaticMarkup(
      React.createElement(ForgeTierProgress, {
        alliance: { ...emptyAlliance, bank_coins, state, recipes: tierRecipes },
        thresholds: tierThresholds,
      }),
    );
  const peaceful = render(800, "peaceful");
  assert.match(peaceful, /200 coins to your next crafting tier/);
  assert.match(
    peaceful,
    /role="progressbar"[^>]*aria-valuemax="1000"[^>]*aria-valuenow="800"/,
  );
  for (const recipe of tierRecipes) assert.ok(peaceful.includes(recipe.name));
  assert.match(peaceful, /Become Ready for war to craft funded recipes/);
  assert.match(peaceful, /Coins stay in the bank/);
  assert.match(
    render(1500, "ready"),
    /Craft funded recipes below with bank supplies/,
  );
  assert.match(render(3000, "war"), /Forge paused during war/);
  const complete = render(3500, "ready");
  assert.match(complete, /All crafting tiers funded/);
  assert.match(complete, /aria-valuemax="3000"[^>]*aria-valuenow="3000"/);
  assert.doesNotMatch(complete, /coins to your next crafting tier/);
});

const personalRecipes = [
  "healing-potion",
  "field-bandage",
  "trail-rations",
  "whetstone",
  "bark-buckler",
].map((id, index) => ({
  ...recipe,
  id,
  scope: "personal",
  required_balance: 0,
  output_definition_id: id,
  ingredients: { herbs: index + 1 },
  duration_seconds: 60,
  output: {
    name: id,
    type: "item",
    item_type: "heal",
    amount: 3,
    play_cost: 1,
    description: "A well-made item.",
  },
}));
const bookData = {
  recipes: personalRecipes,
  alliance_recipes: [
    { ...recipe, id: "rage-brew", required_balance: 200 },
    recipe,
  ],
  materials: { herbs: 2 },
  projects: [],
  account: { balance: 500 },
  supplies: [],
  alliance: null,
};
function renderBookPage(page, patch = {}, busy = false) {
  return renderToStaticMarkup(
    React.createElement(RecipeBookPage, {
      data: { ...bookData, ...patch },
      page,
      busy,
      onCraft() {},
    }),
  );
}
const bookAlliance = {
  id: "shared-forge",
  name: "Test",
  state: "peaceful",
  bank_coins: 1200,
  materials: { ore: 8, essence: 5 },
  projects: [],
  forge_slots: 2,
};

test("recipe book groups the five personal recipes and both shared reserve tiers", () => {
  const pages = helpers.recipeBookPages(bookData);
  assert.deepEqual(
    Array.from(pages, (page) => page.recipes.length),
    [5, 1, 1],
  );
  assert.deepEqual(
    Array.from(pages, (page) => page.requiredBalance),
    [0, 200, 1000],
  );
  assert.equal(pages[0].recipes[0].scope, "personal");
  assert.equal(pages[2].recipes[0].id, "ward");
  const book = renderToStaticMarkup(
    React.createElement(RecipeBook, {
      data: bookData,
      loadedAt: 1000,
      busy: false,
      onCraft() {},
    }),
  );
  assert.match(book, /aria-label="Recipe book pages"/);
  assert.match(
    book,
    /aria-label="Page 2: The shared forge, locked, view requirements"/,
  );
  assert.match(
    book,
    /aria-label="Page 3: Masterwork recipes, locked, view requirements"/,
  );
  const lockedPageButtons = [
    ...book.matchAll(/<button([^>]*aria-label="Page [23]:[^>]*)>/g),
  ];
  assert.equal(lockedPageButtons.length, 2);
  assert.ok(
    lockedPageButtons.every(
      ([, attributes]) => !attributes.includes("disabled"),
    ),
  );
  assert.match(book, /Page 1 of 3 · 5 recipes/);
});

test("the recipe book gives the 3,000-coin recipes their own tier instead of unlocking at 1,000", () => {
  const pages = helpers.recipeBookPages({
    recipes: personalRecipes,
    alliance_recipes: tierRecipes,
  });
  assert.deepEqual(
    Array.from(pages, (page) => page.requiredBalance),
    [0, 200, 1000, 3000],
  );
  assert.equal(pages[2].recipes.length, 1);
  assert.equal(pages[3].title, "Grandmaster recipes");
  assert.equal(pages[3].recipes[0].id, "moonweave-mantle");
});

function findElement(node, predicate) {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, predicate);
      if (found) return found;
    }
  } else if (React.isValidElement(node)) {
    if (predicate(node)) return node;
    return findElement(node.props.children, predicate);
  }
  return null;
}
function recipeBookHarness(data) {
  let selectedPage = 0;
  const { RecipeBook: InteractiveBook } = load("CraftingPage.tsx", {
    ...craftingDependencies,
    react: {
      ...React,
      useState: () => [
        selectedPage,
        (next) => {
          selectedPage = typeof next === "function" ? next(selectedPage) : next;
        },
      ],
    },
  });
  const props = { data, loadedAt: 1000, busy: false, onCraft() {} };
  const render = () => InteractiveBook(props);
  return {
    html: () => renderToStaticMarkup(render()),
    button: (label) =>
      findElement(render(), (node) => node.props["aria-label"] === label),
  };
}

test("recipe book navigation reaches the fourth tier, stops at the last page, and goes back", () => {
  const book = recipeBookHarness({
    ...bookData,
    alliance_recipes: tierRecipes,
  });
  assert.match(book.html(), /8 recipes · 4 pages/);
  for (let page = 1; page <= 4; page++) {
    assert.match(book.html(), new RegExp(`Page ${page} of 4`));
    assert.equal(
      book.button("Previous recipe page").props.disabled,
      page === 1,
    );
    assert.equal(book.button("Next recipe page").props.disabled, page === 4);
    if (page < 4) book.button("Next recipe page").props.onClick();
  }
  assert.match(book.html(), /Moonweave Mantle/);
  assert.match(book.html(), /3,000 bank coins/);
  book.button("Previous recipe page").props.onClick();
  assert.match(book.html(), /Page 3 of 4/);
  assert.equal(
    book.button("Page 3: Masterwork recipes, locked, view requirements").props[
      "aria-current"
    ],
    "page",
  );
});

test("a personal-only recipe book disables both navigation buttons", () => {
  const book = recipeBookHarness({ ...bookData, alliance_recipes: [] });
  assert.match(book.html(), /5 recipes · 1 page/);
  assert.match(book.html(), /Page 1 of 1/);
  assert.equal(book.button("Previous recipe page").props.disabled, true);
  assert.equal(book.button("Next recipe page").props.disabled, true);
});

test("personal recipe cards expose effect, energy, owned ingredients, missing amounts and direct craft eligibility", () => {
  const html = renderBookPage(0);
  assert.equal((html.match(/class="book-recipe"/g) || []).length, 5);
  assert.match(html, /Restore 3 health/);
  assert.match(html, /1 energy to play/);
  assert.match(html, /1 minute/);
  assert.match(html, /aria-label="2 owned, 1 required"/);
  assert.match(html, /Need 3 more/);
  assert.match(html, /aria-label="Craft healing-potion"/);
  assert.doesNotMatch(
    html.match(/<button[^>]*aria-label="Craft healing-potion"[^>]*>/)[0],
    /disabled/,
  );
  assert.match(
    html.match(/<button[^>]*aria-label="Craft bark-buckler"[^>]*>/)[0],
    /disabled/,
  );
  assert.match(html, /More supplies needed/);
  assert.match(
    renderBookPage(0, { projects: [{ ...project, scope: "personal" }] }),
    /Finish your current project/,
  );
  assert.match(
    renderBookPage(0, {}, true).match(
      /<button[^>]*aria-label="Craft healing-potion"[^>]*>/,
    )[0],
    /disabled/,
  );
});

test("locked shared pages remain readable and explain membership, readiness and reserve requirements", () => {
  const missing = renderBookPage(2);
  assert.match(missing, /Ready for war \+/);
  assert.match(missing, /1,000 bank coins/);
  assert.match(missing, /Join an alliance to use its shared forge/);
  assert.match(missing, /Find an alliance/);
  assert.match(missing, /Join an alliance to craft/);
  assert.match(missing, /In bank \/ needed/);
  assert.match(
    missing.match(/<button[^>]*aria-label="Craft ward"[^>]*>/)[0],
    /disabled/,
  );
  const peaceful = renderBookPage(2, { alliance: bookAlliance });
  assert.match(peaceful, /must become Ready for war/);
  assert.match(peaceful, /Manage your alliance/);
  assert.match(peaceful, /Find an alliance/);
  const shortBank = renderBookPage(2, {
    alliance: { ...bookAlliance, state: "ready", bank_coins: 900 },
  });
  assert.match(shortBank, /Add 100 more coins/);
  assert.match(shortBank, /Requires 1,000 bank coins/);
  assert.match(
    renderBookPage(2, { alliance: { ...bookAlliance, state: "war" } }),
    /Forge paused during war/,
  );
  assert.doesNotMatch(
    missing,
    /random recipe|recipe drop|recipes to discover/i,
  );
});

test("shared crafting uses bank supplies, all shared slots and readiness instead of personal inventory", () => {
  const ready = { ...bookAlliance, state: "ready" };
  const html = renderBookPage(2, { alliance: ready, materials: {} });
  assert.match(html, /This page is unlocked/);
  assert.match(html, /aria-label="8 owned, 3 required"/);
  assert.doesNotMatch(
    html.match(/<button[^>]*aria-label="Craft ward"[^>]*>/)[0],
    /disabled/,
  );
  const missing = renderBookPage(2, {
    materials: { ore: 100, essence: 100 },
    alliance: { ...ready, materials: {} },
  });
  assert.match(missing, /More supplies needed/);
  const busy = renderBookPage(2, {
    alliance: { ...ready, forge_slots: 1, projects: [project] },
  });
  assert.match(busy, /All forge slots are busy/);
  assert.equal(
    helpers.recipeCraftTarget(personalRecipes[0], "shared/forge"),
    "crafting/projects",
  );
  assert.equal(
    helpers.recipeCraftTarget(recipe, "shared/forge"),
    "alliances/shared%2Fforge/craft",
  );
  assert.equal(helpers.recipeCraftTarget(recipe), null);
});

test("recipe book keeps active, paused and delivered project status visible beside its recipes", () => {
  const html = renderToStaticMarkup(
    React.createElement(RecipeBook, {
      data: {
        ...bookData,
        projects: [
          {
            ...project,
            id: "personal",
            output_definition_id: "healing-potion",
          },
        ],
        alliance: {
          ...bookAlliance,
          projects: [
            {
              ...project,
              id: "paused",
              paused_reason: "Crafting pauses during war.",
            },
            { ...project, id: "done", status: "completed" },
          ],
        },
      },
      loadedAt: 1000,
      busy: false,
      onCraft() {},
    }),
  );
  assert.match(html, /At the workbench/);
  assert.match(html, /2 in progress · 2 shared slots/);
  assert.match(html, /Crafting pauses during war/);
  assert.match(html, /aria-label="ward crafting progress"/);
  assert.match(html, /Recently delivered/);
  assert.match(html, /to the alliance bank/);
  assert.match(html, /Ingredients are spent when you start/);
  assert.match(html, /Projects cannot be cancelled/);
});

test("workshop retains supply guidance and renders a single recipe book without the battle CTA", () => {
  craftingView.data = bookData;
  const html = renderToStaticMarkup(
    React.createElement(CraftingPage, {
      onRefresh: async () => {},
      notify() {},
    }),
  );
  assert.match(html, /Bring something back from battle/);
  assert.match(html, /50% chance/);
  assert.doesNotMatch(html, /Find a battle/);
  assert.equal((html.match(/class="recipe-book"/g) || []).length, 1);
  assert.doesNotMatch(
    html,
    /recipe-guide|personal-forge|Make your next advantage/,
  );
  assert.match(html, /workshop-forge-v1/);
});

const { default: BattleResult } = load("BattleResult.tsx", {
  "react-dom": { createPortal: (element) => element },
  "./Art": { CharacterArt: () => null },
  "./CoinIcon": { CoinIcon: () => null },
  "./EditionCrest": { default: () => null },
  "./levelProgress": load("levelProgress.ts"),
});
test("battle result celebrates authoritative supply drops only for ordinary victories", () => {
  const match = {
    id: "match",
    status: "finished",
    winner: "player",
    round: 5,
    sides: { player: { fort: 30, fallen: [] }, opponent: { fort: 0 } },
    supply_rewards: [{ material_id: "ore", name: "Ore", amount: 1 }],
  };
  const render = (extra = {}) =>
    renderToStaticMarkup(
      React.createElement(BattleResult, {
        match: { ...match, ...extra },
        returnFocus: { current: null },
        onReview() {},
        onExit() {},
      }),
    );
  assert.match(render(), /\+1 Ore/);
  assert.match(render(), /Supply found · added to your workshop/);
  assert.match(render(), /ore-v1-256.webp/);
  for (const extra of [
    { mode: "war" },
    { winner: "opponent" },
    { winner: "draw" },
    { supply_rewards: [] },
    { supply_rewards: undefined },
  ]) {
    assert.doesNotMatch(render(extra), /result-supply-reward/);
  }
});

test("compact result summarizes earned XP while preserving optional character detail and next action", () => {
  const award = {
    card_id: "gary", name: "Gary", element: "nature", xp_before: 0,
    xp_after: 2, xp_gained: 2, level_before: 1, level_after: 1, fallen: false,
  };
  const html = renderToStaticMarkup(React.createElement(BattleResult, {
    match: {
      id: "victory", status: "finished", winner: "player", round: 7,
      sides: { player: { fort: 12, fallen: [{}] }, opponent: { fort: 0 } },
      coin_reward: { amount: 10 },
      xp_awards: { player: [
        award,
        { ...award, card_id: "dale", name: "Dale", xp_after: 3, xp_gained: 3, level_after: 2 },
        { ...award, card_id: "steve", name: "Steve", xp_after: 0, xp_gained: 0, fallen: true },
      ] },
      next_stage: { stage_number: 2, stage_name: "The meadow", opponent_name: "Dale" },
    },
    returnFocus: { current: null }, onReview() {}, onExit() {}, onContinue() {},
  }));
  assert.match(html, /\+5 XP/);
  assert.match(html, /1 level up/);
  assert.match(html, /Continue to stage 2/);
  assert.match(html, /Final fort health/);
  assert.match(html, /<details class="result-xp-details">/);
  assert.match(html, /Gary/);
  assert.match(html, /Dale/);
  assert.match(html, /1 fallen character earned no XP/);
});
