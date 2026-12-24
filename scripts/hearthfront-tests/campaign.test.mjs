import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
const context = vm.createContext({ exports: {} });
vm.runInContext(
  ts.transpileModule(
    readFileSync(new URL("../../src/pages/Hearthfront/campaign.ts", import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
  context,
);
const {
  stageAction,
  canOwnEdition,
  catalogCard,
  editionName,
  chapterRoute,
  chapterRouteEdition,
  recommendedChapter,
  recommendedStage,
  keepBattleAction,
  selectedChapterEdition,
} = context.exports;
const chapter = { id: "oddwick", unlocked: true };
const stage = { number: 2, completed: false, unlocked: true, is_boss: false };
test("ownership is restricted to earned crests, including legacy Old Boston cards", () => {
  assert.equal(canOwnEdition("oddwick", ["hearthlands"]), false);
  assert.equal(canOwnEdition("oddwick", ["hearthlands", "oddwick"]), true);
  assert.equal(canOwnEdition(undefined, ["hearthlands"]), true);
  assert.equal(canOwnEdition(undefined, []), false);
  assert.equal(editionName("hearthlands"), "Old Boston");
  assert.equal(editionName(undefined), "Old Boston");
});
test("resume is only offered for the exact active chapter and stage", () => {
  const active = { status: "active", chapter_id: "oddwick", stage_number: 2 };
  assert.equal(stageAction(chapter, stage, active).resume, true);
  for (const match of [
    { ...active, stage_number: 1 },
    { ...active, chapter_id: "starfall" },
    { status: "active" },
  ]) {
    assert.equal(stageAction(chapter, stage, match).disabled, true);
    assert.equal(stageAction(chapter, stage, match).resume, false);
  }
});
test("locked chapters and future stages cannot start; completed stages can replay", () => {
  assert.equal(
    stageAction({ ...chapter, unlocked: false }, stage).disabled,
    true,
  );
  assert.equal(
    stageAction(chapter, { ...stage, unlocked: false }).disabled,
    true,
  );
  assert.equal(stageAction(chapter, stage).label, "Begin stage");
  assert.equal(
    stageAction(chapter, { ...stage, completed: true }).label,
    "Replay stage",
  );
  assert.equal(
    stageAction(chapter, { ...stage, number: 5, is_boss: true }).label,
    "Challenge the boss",
  );
});
test("catalog previews have synthetic IDs and never imply starter protection or ownership", () => {
  const original = {
    definition_id: "harry-the-hot-dog",
    max_health: 8,
    edition_id: "oddwick",
    starter: true,
    xp: 900,
    level: 5,
  };
  const preview = catalogCard(original);
  assert.equal(preview.id, "catalog-harry-the-hot-dog");
  assert.equal(preview.edition_id, "oddwick");
  assert.equal(preview.starter, false);
  assert.equal(preview.level, 1);
  assert.equal(preview.health, 8);
  assert.equal(original.level, 5);
});

const chapterIds = ["oddwick", "starfall", "neon-nexus"];
const editions = ["hearthlands", ...chapterIds].map((id) => ({ id }));
function campaignAt(completedStages) {
  return {
    chapters: chapterIds.map((id, index) => ({
      id,
      edition_id: id,
      order: index + 1,
      unlocked: index === 0 || completedStages[index - 1] === 5,
      completed: completedStages[index] === 5,
      completed_stages: completedStages[index],
      next_stage:
        completedStages[index] === 5 ? null : completedStages[index] + 1,
      stages: Array.from({ length: 5 }, (_, stageIndex) => ({
        number: stageIndex + 1,
        completed: stageIndex < completedStages[index],
        unlocked:
          (index === 0 || completedStages[index - 1] === 5) &&
          stageIndex <= completedStages[index],
      })),
    })),
    crests: [],
  };
}

test("generic chapter navigation opens the first unlocked unfinished chapter", () => {
  for (const [progress, expected] of [
    [[0, 0, 0], "oddwick"],
    [[3, 0, 0], "oddwick"],
    [[5, 0, 0], "starfall"],
    [[5, 3, 0], "starfall"],
    [[5, 5, 0], "neon-nexus"],
    [[5, 5, 4], "neon-nexus"],
    [[5, 5, 5], "neon-nexus"],
  ]) {
    const campaign = campaignAt(progress);
    const requested = chapterRouteEdition(chapterRoute().slice(1));
    assert.equal(
      selectedChapterEdition(campaign, editions, requested).id,
      expected,
    );
  }
});

test("recommendations use campaign order without mutating it and skip locked chapters", () => {
  const campaign = campaignAt([5, 2, 0]);
  campaign.chapters.reverse();
  assert.equal(recommendedChapter(campaign).id, "starfall");
  assert.equal(campaign.chapters[0].id, "neon-nexus");
  campaign.chapters.find((entry) => entry.id === "starfall").unlocked = false;
  assert.equal(recommendedChapter(campaign).id, "oddwick");
  assert.equal(recommendedChapter(null), undefined);
  assert.equal(recommendedChapter({ chapters: [] }), undefined);
});

test("generic routes wait for campaign data and follow newly completed chapters", () => {
  const requested = chapterRouteEdition("chapters/");
  assert.equal(requested, "");
  assert.equal(selectedChapterEdition(null, editions, requested), undefined);
  assert.equal(
    selectedChapterEdition(campaignAt([5, 4, 0]), editions, requested).id,
    "starfall",
  );
  assert.equal(
    selectedChapterEdition(campaignAt([5, 5, 0]), editions, requested).id,
    "neon-nexus",
  );
});

test("explicit chapter links preserve completed, locked, and founding edition browsing", () => {
  const campaign = campaignAt([5, 2, 0]);
  for (const id of ["oddwick", "starfall", "neon-nexus", "hearthlands"]) {
    const requested = chapterRouteEdition(chapterRoute(id).slice(1));
    assert.equal(requested, id);
    assert.equal(selectedChapterEdition(campaign, editions, requested).id, id);
  }
  assert.equal(
    selectedChapterEdition(campaign, editions, "unknown").id,
    "starfall",
  );
  assert.equal(chapterRouteEdition("chapters/%broken"), "");
  assert.equal(chapterRouteEdition("collection"), null);
});

test("generic chapters resume an active replay while explicit edition browsing stays put", () => {
  const campaign = campaignAt([5, 5, 2]);
  const match = { status: "active", chapter_id: "oddwick", stage_number: 2 };
  assert.equal(
    selectedChapterEdition(campaign, editions, "", match).id,
    "oddwick",
  );
  assert.equal(
    selectedChapterEdition(campaign, editions, "neon-nexus", match).id,
    "neon-nexus",
  );
  assert.equal(recommendedStage(campaign.chapters[0], match).number, 2);
  assert.equal(recommendedStage(campaign.chapters[2], match).number, 3);
  assert.equal(
    recommendedChapter(campaign, { ...match, status: "finished" }).id,
    "neon-nexus",
  );
  assert.equal(
    recommendedChapter(campaign, { status: "active" }).id,
    "neon-nexus",
  );
  assert.equal(recommendedStage(campaign.chapters[0]).number, 5);
});

test("the keep starts the next campaign stage, including chapter transitions", () => {
  for (const [progress, chapterId, stageNumber] of [
    [[0, 0, 0], "oddwick", 1],
    [[3, 0, 0], "oddwick", 4],
    [[5, 0, 0], "starfall", 1],
    [[5, 4, 0], "starfall", 5],
    [[5, 5, 0], "neon-nexus", 1],
    [[5, 5, 4], "neon-nexus", 5],
  ]) {
    const campaign = campaignAt(progress);
    campaign.chapters.reverse();
    const action = keepBattleAction(campaign);
    assert.equal(action.kind, "stage");
    assert.equal(action.chapter.id, chapterId);
    assert.equal(action.stage.number, stageNumber);
    assert.equal(campaign.chapters[0].id, "neon-nexus");
  }
});

test("an active skirmish or campaign replay always takes precedence on the keep", () => {
  for (const progress of [
    [0, 0, 0],
    [5, 5, 5],
  ]) {
    for (const chapterId of [undefined, "oddwick"]) {
      const action = keepBattleAction(campaignAt(progress), {
        id: "active-match",
        status: "active",
        chapter_id: chapterId,
        stage_number: 2,
      });
      assert.equal(action.kind, "resume");
      assert.equal(action.matchId, "active-match");
    }
  }
  const campaign = {
    ...campaignAt([0, 0, 0]),
    active_match_id: "server-match",
  };
  assert.equal(keepBattleAction(campaign).matchId, "server-match");
  assert.equal(
    keepBattleAction(campaign, { id: "server-match", status: "finished" }).kind,
    "stage",
  );
});

test("only completing every campaign stage defaults the keep to a skirmish", () => {
  assert.equal(keepBattleAction(campaignAt([5, 5, 5])).kind, "skirmish");
  assert.equal(keepBattleAction(null).kind, "chapters");
  assert.equal(keepBattleAction({ chapters: [], crests: [] }).kind, "chapters");
  const campaign = campaignAt([5, 2, 0]);
  campaign.chapters[1].unlocked = false;
  assert.equal(keepBattleAction(campaign).kind, "chapters");
  campaign.chapters[1].unlocked = true;
  campaign.chapters[1].stages[2].unlocked = false;
  assert.equal(keepBattleAction(campaign).kind, "chapters");
  const inconsistent = campaignAt([5, 5, 5]);
  inconsistent.chapters[2].stages[4].completed = false;
  assert.equal(keepBattleAction(inconsistent).kind, "chapters");
});
