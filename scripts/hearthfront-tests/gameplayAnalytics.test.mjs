import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const sandbox = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(
      new URL("../../src/pages/Hearthfront/gameplayAnalytics.ts", import.meta.url),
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
const {
  planAnalyticsProperties,
  completedBattleAnalyticsProperties,
  cardAnalyticsProperties,
} = sandbox.exports;
const plain = (value) => JSON.parse(JSON.stringify(value));
const active = {
  id: "7d461c14-55e1-4f77-b431-66a37fc3c613",
  chapter_id: "oddwick",
  stage_number: 2,
  round: 4,
  plan_seconds: 180,
  planning_starts_at: "2026-09-25T12:00:00Z",
  sides: {
    player: {
      lanes: [{ id: "private-fighter" }, { id: "private-guard" }, null, null],
      hand: [{ id: "private-newcomer" }],
      fallen: [],
      spent: [],
    },
  },
};

test("plan telemetry counts effective orders and never includes private card IDs or targets", () => {
  const summary = plain(
    planAnalyticsProperties(
      active,
      {
        placements: [{ card_id: "private-newcomer", lane: 2 }],
        items: [{ card_id: "private-potion", target_id: "private-fighter" }],
        orders: { "private-fighter": "attack", "private-guard": "guard" },
      },
      4,
      Date.parse("2026-09-25T12:00:31Z"),
    ),
  );
  assert.deepEqual(summary, {
    battle_id: active.id,
    mode: "campaign",
    edition_id: "oddwick",
    stage_number: 2,
    round_count: 4,
    placement_count: 1,
    item_count: 1,
    attack_count: 1,
    guard_count: 1,
    rest_count: 1,
    retreat_count: 0,
    energy_spent: 4,
    planning_seconds: 31,
  });
  assert.equal(JSON.stringify(summary).includes("private-"), false);
});

test("planning time uses the server window, survives resume, and excludes invalid clocks", () => {
  const plan = { placements: [], items: [], orders: {} };
  const summarize = (match, time) =>
    planAnalyticsProperties(match, plan, 0, time);
  assert.equal(
    summarize(active, Date.parse("2026-09-25T12:02:00Z")).planning_seconds,
    120,
  );
  assert.equal(
    summarize(active, Date.parse("2026-09-25T11:59:59Z")).planning_seconds,
    0,
  );
  assert.equal(
    summarize(active, Date.parse("2026-09-25T12:05:00Z")).planning_seconds,
    180,
  );
  assert.equal(
    summarize(
      {
        ...active,
        planning_starts_at: undefined,
        deadline: "2026-09-25T12:03:00Z",
      },
      Date.parse("2026-09-25T12:01:00Z"),
    ).planning_seconds,
    60,
  );
  assert.equal(
    "planning_seconds" in
      summarize({ ...active, planning_starts_at: "bad-date" }, Date.now()),
    false,
  );
});

test("battle telemetry counts all defeated player characters without implying permanent loss", () => {
  const completed = {
    ...active,
    status: "finished",
    winner: "player",
    destroyed_ids: ["both-sides-mixed"],
    sides: {
      player: {
        ...active.sides.player,
        fallen: [
          { id: "protected", starter: true },
          { id: "defeated", starter: false },
        ],
        spent: [{ id: "consumed-item" }],
      },
      opponent: {
        fallen: [{ id: "opponent-one" }, { id: "opponent-two" }],
        spent: [{ id: "opponent-item" }],
      },
    },
  };
  const summary = plain(completedBattleAnalyticsProperties(completed));
  assert.equal(summary.coin_amount, 0);
  assert.equal(summary.xp_earned, 0);
  assert.equal(summary.level_up_count, 0);
  const rewarded = plain(
    completedBattleAnalyticsProperties({
      ...completed,
      coin_reward: { amount: 10 },
      xp_awards: {
        player: [
          { xp_gained: 2, level_before: 2, level_after: 3 },
          { xp_gained: 2, level_before: 1, level_after: 1 },
          { xp_gained: 0, level_before: 4, level_after: 4, fallen: true },
        ],
      },
    }),
  );
  assert.equal(rewarded.coin_amount, 10);
  assert.equal(rewarded.xp_earned, 4);
  assert.equal(rewarded.level_up_count, 1);
  assert.equal(summary.defeated_card_count, 2);
  assert.equal("destroyed_card_count" in summary, false);
  assert.equal(summary.consumed_card_count, 1);
  assert.equal(summary.outcome, "victory");
  assert.equal(JSON.stringify(summary).includes("protected"), false);
  for (const [winner, reason, expected] of [
    ["opponent", "conceded", "conceded"],
    ["opponent", "fort_destroyed", "defeat"],
    ["draw", "fort_destroyed", "draw"],
  ]) {
    assert.equal(
      completedBattleAnalyticsProperties({
        ...completed,
        winner,
        finish_reason: reason,
      }).outcome,
      expected,
    );
  }
});

test("card economy metadata contains public categories without a card or owner identity", () => {
  assert.deepEqual(
    plain(
      cardAnalyticsProperties({
        id: "private-card-id",
        name: "Free text must not be included",
        owner: "private-player",
        type: "item",
        rarity: "common",
      }),
    ),
    { edition_id: "hearthlands", card_type: "item", rarity: "common" },
  );
});
