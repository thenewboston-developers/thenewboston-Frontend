import {TribesAward, TribesAwardRow} from 'types/tribes';

export interface AwardKind {
  // What the award is given for
  deed: string;
  // The item whose picture stands on the medal
  icon: string;
  title: string;
  // What follows the figure: "1,030 gathered", "3 plots"
  unit: (value: number) => string;
}

// The awards this page can show. The server decides who holds each one; an award it adds later is left out until it
// has a name here.
export const AWARD_KINDS: Record<string, AwardKind> = {
  gatherer: {
    deed: 'Gathered the most resources by hand',
    icon: 'pickaxe',
    title: 'Top gatherer',
    unit: () => 'gathered',
  },
  crafter: {
    deed: 'Crafted the most goods',
    icon: 'workshop',
    title: 'Top crafter',
    unit: () => 'crafted',
  },
  builder: {
    deed: 'Built and upgraded the most buildings',
    icon: 'house',
    title: 'Top builder',
    unit: () => 'built',
  },
  trader: {
    deed: 'Traded the most TNB on the market',
    icon: 'treasury',
    title: 'Top trader',
    unit: () => 'TNB',
  },
  settler: {
    deed: 'Claimed the most land and sea',
    icon: 'plains',
    title: 'Top settler',
    unit: (value) => (value === 1 ? 'plot' : 'plots'),
  },
  armorer: {
    deed: 'Built the weapons with the most damage',
    icon: 'trebuchet',
    title: 'Top armorer',
    unit: () => 'damage',
  },
  defender: {
    deed: 'Built the most defense',
    icon: 'fortress',
    title: 'Top defender',
    unit: () => 'defense',
  },
};

const ORDINAL_RULES = new Intl.PluralRules('en', {type: 'ordinal'});
const ORDINAL_SUFFIXES: Record<string, string> = {few: 'rd', one: 'st', other: 'th', two: 'nd'};

export const ordinal = (value: number) => `${value.toLocaleString()}${ORDINAL_SUFFIXES[ORDINAL_RULES.select(value)]}`;

export const awardTitle = (key: string) => AWARD_KINDS[key]?.title;

export const knownAwards = (awards: TribesAward[] | undefined) =>
  (awards ?? []).filter((award) => AWARD_KINDS[award.key]);

// The awards the reader won or shares
export const wonAwards = (awards: TribesAward[] | undefined) =>
  knownAwards(awards).filter((award) => award.you?.rank === 1);

export interface AwardView {
  // How many more citizens share first place than the award lists
  moreWinners: number;
  // The citizens placed behind the winners
  others: TribesAwardRow[];
  winners: TribesAwardRow[];
  // The reader's own line, when they have a place and are not among the citizens listed
  you: {rank: number; value: number} | null;
}

export const awardView = (award: TribesAward, viewerId?: number | null): AwardView => {
  const {leaders} = award;
  const winners = leaders.filter((row) => row.rank === 1);
  const listed = leaders.some((row) => row.user_id === viewerId);
  const {you} = award;
  return {
    moreWinners: Math.max(0, award.winners - winners.length),
    others: leaders.filter((row) => row.rank !== 1),
    winners,
    you: you && you.rank !== null && !listed ? {rank: you.rank, value: you.value} : null,
  };
};
