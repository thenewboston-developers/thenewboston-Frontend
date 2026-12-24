import type {CardData, Match} from './api';

export interface Crest {
  edition_id: string;
  name: string;
  earned_at?: string;
}
export interface Edition {
  id: string;
  name: string;
  chapter_name: string | null;
  description: string;
  crest_name: string;
  theme: string;
  order: number;
  card_count: number;
  required_crest_id: string | null;
  image_url: string;
  crest_image_url?: string;
  owned: boolean;
  can_buy_packs: boolean;
  unlock_message: string | null;
}
export interface BossAbility {
  id: string;
  name: string;
  summary: string;
  description: string;
}
export interface ChapterStage {
  number: number;
  name: string;
  description: string;
  opponent_name: string;
  completed: boolean;
  unlocked: boolean;
  is_boss: boolean;
  boss_ability?: BossAbility | null;
}
export interface Chapter {
  id: string;
  edition_id: string;
  name: string;
  description: string;
  order: number;
  crest_name: string;
  image_url: string;
  crest_image_url?: string;
  unlocked: boolean;
  completed: boolean;
  completed_stages: number;
  next_stage: number | null;
  stages: ChapterStage[];
}
export interface Campaign {
  chapters: Chapter[];
  crests: Crest[];
  active_match_id?: string | null;
}
/** An empty edition keeps generic navigation tied to current progression. */
export function chapterRoute(editionId = '') {
  return editionId ? `#chapters/${encodeURIComponent(editionId)}` : '#chapters';
}
export function chapterRouteEdition(hash: string): string | null {
  if (hash === 'chapters' || hash === 'chapters/') return '';
  if (!hash.startsWith('chapters/')) return null;
  try {
    return decodeURIComponent(hash.slice('chapters/'.length));
  } catch {
    return '';
  }
}
export function recommendedChapter(campaign: Campaign | null, match?: Match | null) {
  const chapters = [...(campaign?.chapters || [])].sort((a, b) => a.order - b.order);
  // An unfinished replay must be resumed before another stage can start.
  const activeChapter =
    match?.status === 'active' ? chapters.find((chapter) => chapter.id === match.chapter_id) : undefined;
  return (
    activeChapter ||
    chapters.find((chapter) => chapter.unlocked && !chapter.completed) ||
    chapters.filter((chapter) => chapter.unlocked).at(-1) ||
    chapters[0]
  );
}
export function selectedChapterEdition(
  campaign: Campaign | null,
  editions: Edition[],
  requestedId: string,
  match?: Match | null,
) {
  const recommended = recommendedChapter(campaign, match);
  return (
    editions.find((edition) => edition.id === requestedId) ||
    editions.find((edition) => edition.id === recommended?.edition_id) ||
    // Wait for progression before choosing a chapter on a generic route.
    (campaign ? editions.find((edition) => edition.id === 'oddwick') || editions[0] : undefined)
  );
}
export function recommendedStage(chapter?: Chapter, match?: Match | null) {
  return (
    (match?.status === 'active' && match.chapter_id === chapter?.id
      ? chapter?.stages.find((stage) => stage.number === match.stage_number)
      : undefined) ||
    chapter?.stages.find((stage) => stage.number === chapter.next_stage) ||
    chapter?.stages.at(-1)
  );
}
export type KeepBattleAction =
  | {kind: 'resume'; matchId: string}
  | {kind: 'stage'; chapter: Chapter; stage: ChapterStage}
  | {kind: 'skirmish'}
  | {kind: 'chapters'};

export function isCampaignComplete(campaign: Campaign | null) {
  const chapters = campaign?.chapters || [];
  return (
    chapters.length > 0 &&
    chapters.every(
      (chapter) => chapter.completed && chapter.stages.length > 0 && chapter.stages.every((stage) => stage.completed),
    )
  );
}

/** Never silently replace missing campaign progress with a random battle. */
export function keepBattleAction(campaign: Campaign | null, match?: Match | null): KeepBattleAction {
  if (match?.status === 'active') return {kind: 'resume', matchId: match.id};
  if (campaign?.active_match_id && campaign.active_match_id !== match?.id)
    return {kind: 'resume', matchId: campaign.active_match_id};
  const chapters = [...(campaign?.chapters || [])].sort((a, b) => a.order - b.order);
  for (const chapter of chapters) {
    if (!chapter.unlocked || chapter.completed) continue;
    const stage = chapter.stages.find(
      (candidate) => candidate.number === chapter.next_stage && candidate.unlocked && !candidate.completed,
    );
    if (stage) return {kind: 'stage', chapter, stage};
  }
  if (isCampaignComplete(campaign)) return {kind: 'skirmish'};
  return {kind: 'chapters'};
}
export const editionNames: Record<string, string> = {
  hearthlands: 'Old Boston',
  oddwick: 'Oddwick',
  starfall: 'Starfall',
  'neon-nexus': 'Neon Nexus',
};
export function editionName(id?: string) {
  return editionNames[id || 'hearthlands'] || 'Unknown edition';
}
export function canOwnEdition(editionId: string | undefined, unlocked: readonly string[] = []) {
  return unlocked.includes(editionId || 'hearthlands');
}
export function catalogCard(card: CardData): CardData {
  return {
    ...card,
    id: `catalog-${card.definition_id}`,
    level: 1,
    xp: 0,
    starter: false,
    health: card.max_health ?? card.health ?? 0,
  };
}
export function stageAction(chapter: Chapter, stage: ChapterStage, match?: Match | null) {
  if (match?.status === 'active') {
    if (match.chapter_id === chapter.id && match.stage_number === stage.number)
      return {disabled: false, label: 'Resume battle', resume: true};
    return {
      disabled: true,
      label: 'Finish your active battle',
      resume: false,
    };
  }
  if (!chapter.unlocked) return {disabled: true, label: 'Earn the previous crest', resume: false};
  if (!stage.unlocked)
    return {
      disabled: true,
      label: `Complete stage ${stage.number - 1} first`,
      resume: false,
    };
  return {
    disabled: false,
    label: stage.completed ? 'Replay stage' : stage.is_boss ? 'Challenge the boss' : 'Begin stage',
    resume: false,
  };
}
