import {
  TribesCareerEntry,
  TribesCareerFigure,
  TribesCareerLevel,
  TribesCareerRules,
  TribesCareerSource,
  TribesCareerTotals,
  TribesLeaderboardPeriod,
  TribesLeaderboardSort,
} from 'types/tribes';

import {count, plural} from '../common';
import {ordinal} from '../History/awardKinds';

// How far a career is through its level
export interface LevelProgress {
  // XP earned since the level began
  into: number;
  // XP still needed for the next level
  left: number;
  // The level's whole width in XP
  span: number;
}

export const levelProgress = (level: Pick<TribesCareerLevel, 'ceiling' | 'floor' | 'xp'>): LevelProgress => {
  const span = Math.max(level.ceiling - level.floor, 1);
  const into = Math.min(Math.max(level.xp - level.floor, 0), span);
  return {into, left: Math.max(level.ceiling - level.xp, 0), span};
};

export const xp = (value: number | null | undefined) => `${count(Math.round(value ?? 0))} XP`;

export interface FigureKind {
  // The figure in a few words: "1,030 gathered", "2 plots settled"
  brief: (value: number) => string;
  // The item whose picture stands for the figure
  icon: string;
  key: TribesCareerFigure;
  // What a lifetime tile calls it
  label: string;
  // What a table column calls it
  short: string;
}

// Goods and plots are whole things, so a figure never shows a fraction
const amount = (value: number) => count(Math.floor(value + 1e-6));

// The figures a career adds up, in the order they are shown
export const FIGURES: FigureKind[] = [
  {
    brief: (value) => `${amount(value)} gathered`,
    icon: 'pickaxe',
    key: 'gathered',
    label: 'Resources gathered',
    short: 'Gathered',
  },
  {
    brief: (value) => `${amount(value)} crafted`,
    icon: 'workshop',
    key: 'crafted',
    label: 'Goods crafted',
    short: 'Crafted',
  },
  {
    brief: (value) => `${amount(value)} built`,
    icon: 'house',
    key: 'built',
    label: 'Buildings built',
    short: 'Built',
  },
  {
    brief: (value) => `${amount(value)} ${value === 1 ? 'plot' : 'plots'} settled`,
    icon: 'plains',
    key: 'settled',
    label: 'Plots settled',
    short: 'Settled',
  },
  {
    brief: (value) => `${amount(value)} weapon damage`,
    icon: 'trebuchet',
    key: 'firepower',
    label: 'Weapon damage',
    short: 'Weapons',
  },
  {
    brief: (value) => `${amount(value)} defense`,
    icon: 'fortress',
    key: 'defense',
    label: 'Defense built',
    short: 'Defense',
  },
  {
    brief: (value) => `${amount(value)} TNB traded`,
    icon: 'treasury',
    key: 'traded',
    label: 'TNB traded',
    short: 'Traded',
  },
];

export const figure = (value: number | null | undefined) => amount(value ?? 0);

// The figures of one tournament that are above zero, in a line
export const figuresLine = (figures: Partial<Record<TribesCareerFigure, number>>) =>
  FIGURES.filter(({key}) => (figures[key] ?? 0) > 0)
    .map(({brief, key}) => brief(figures[key] ?? 0))
    .join(' · ');

export const SOURCE_LABELS: Record<TribesCareerSource, string> = {
  awards: 'Awards',
  building: 'Building',
  crafting: 'Crafting',
  finished: 'Finishing the tournament',
  gathering: 'Gathering',
  military: 'Weapons and defenses',
  placement: 'Final placing',
  settling: 'Settling land',
};

// Work first, then the bonuses the end of a tournament adds
export const SOURCE_ORDER: TribesCareerSource[] = [
  'gathering',
  'crafting',
  'building',
  'military',
  'settling',
  'finished',
  'placement',
  'awards',
];

export interface XpLine {
  key: TribesCareerSource;
  label: string;
  value: number;
}

// What the XP of a tournament was earned for. A source that gave nothing is left out.
export const xpLines = (sources: Partial<Record<TribesCareerSource | 'total', number>> | null | undefined): XpLine[] =>
  SOURCE_ORDER.map((key) => ({key, label: SOURCE_LABELS[key], value: Math.round(sources?.[key] ?? 0)})).filter(
    (line) => line.value > 0,
  );

// Where the player's country finished: "Won", "Tied 2nd of 5", "4th of 6"
export const placing = (entry: Pick<TribesCareerEntry, 'standing' | 'won'>) => {
  const {standing} = entry;
  if (!standing) return 'Not ranked';
  if (entry.won) return standing.tied ? 'Shared first place' : 'Won the tournament';
  return `${standing.tied ? 'Tied ' : ''}${ordinal(standing.rank)} of ${count(standing.countries)}`;
};

export const PERIODS: {key: TribesLeaderboardPeriod; label: string}[] = [
  {key: 'all', label: 'All time'},
  {key: 'recent', label: 'Last 30 days'},
];

export interface SortKind {
  key: TribesLeaderboardSort;
  label: string;
  // What the ranking is by, as a sentence would say it
  phrase: string;
}

export const SORTS: SortKind[] = [
  {key: 'xp', label: 'XP', phrase: 'XP earned'},
  {key: 'tournaments', label: 'Played', phrase: 'tournaments finished'},
  {key: 'wins', label: 'Wins', phrase: 'tournaments won'},
  {key: 'awards', label: 'Awards', phrase: 'awards won'},
  ...FIGURES.map(({key, label, short}) => ({key, label: short, phrase: label.toLowerCase()})),
];

export const isSort = (value: string | null): value is TribesLeaderboardSort =>
  SORTS.some((sort) => sort.key === value);

export const isPeriod = (value: string | null): value is TribesLeaderboardPeriod =>
  PERIODS.some((period) => period.key === value);

// The three figures a short summary of a career leads with
export const headline = (totals: Pick<TribesCareerTotals, 'awards' | 'tournaments' | 'wins'>) => [
  {label: totals.tournaments === 1 ? 'Tournament' : 'Tournaments', value: totals.tournaments},
  {label: totals.wins === 1 ? 'Win' : 'Wins', value: totals.wins},
  {label: totals.awards === 1 ? 'Award' : 'Awards', value: totals.awards},
];

export interface RuleLine {
  label: string;
  value: string;
}

const minutes = (value: number) => {
  if (value % 60 === 0) return plural(value / 60, 'hour');
  return plural(value, 'minute');
};

// A bonus that grows with what the player did: "15% of your work XP"
const share = (percent: number) => `${count(percent)}% of your work XP`;

// The rules of XP in plain words, from the figures the server plays by
export const ruleLines = (rules: TribesCareerRules): {bonuses: RuleLine[]; work: RuleLine[]} => {
  const perHour = Math.round(60 / Math.max(rules.work_minutes_per_xp, 1));
  return {
    bonuses: [
      {label: 'Finishing a tournament as a citizen', value: xp(rules.finished)},
      ...rules.places.map((place) => ({
        label: `Your country places ${ordinal(place.rank)}`,
        value: share(place.percent),
      })),
      {label: 'Each award you win or share', value: share(rules.award_percent)},
    ],
    work: [
      {label: 'Crafting, building, weapons and defenses', value: `${xp(perHour)} per hour of work`},
      {label: 'Each resource gathered by hand', value: xp(rules.gather_minutes / rules.work_minutes_per_xp)},
      {
        label: `Each plot settled (worth ${minutes(rules.settle_minutes)} of work)`,
        value: xp(rules.settle_minutes / rules.work_minutes_per_xp),
      },
    ],
  };
};

// The title a level holds, from the ladder the server sends
export const titleAt = (rules: Pick<TribesCareerRules, 'titles'>, level: number) =>
  [...rules.titles].reverse().find((step) => step.level <= level)?.title ?? '';
