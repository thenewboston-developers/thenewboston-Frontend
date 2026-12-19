import {TribesCareerRules} from 'types/tribes';

import {
  figure,
  figuresLine,
  headline,
  isPeriod,
  isSort,
  levelProgress,
  placing,
  ruleLines,
  SORTS,
  titleAt,
  xp,
  xpLines,
} from './model';

const rules: TribesCareerRules = {
  award_percent: 5,
  finished: 250,
  gather_minutes: 6,
  places: [
    {percent: 15, rank: 1},
    {percent: 10, rank: 2},
    {percent: 5, rank: 3},
  ],
  settle_minutes: 120,
  titles: [
    {level: 1, title: 'Newcomer', xp: 0},
    {level: 2, title: 'Homesteader', xp: 500},
    {level: 4, title: 'Pioneer', xp: 3000},
  ],
  work_minutes_per_xp: 1,
};

test('a level knows how far it is through and what is left', () => {
  expect(levelProgress({ceiling: 3000, floor: 1500, xp: 2100})).toEqual({into: 600, left: 900, span: 1500});
  expect(levelProgress({ceiling: 500, floor: 0, xp: 0})).toEqual({into: 0, left: 500, span: 500});
  // Figures that disagree never push the bar past its ends
  expect(levelProgress({ceiling: 500, floor: 0, xp: 900})).toEqual({into: 500, left: 0, span: 500});
});

test('XP is written whole with its unit', () => {
  expect(xp(1234.4)).toBe('1,234 XP');
  expect(xp(undefined)).toBe('0 XP');
});

test('the XP of a tournament lists its work first, then the bonuses, and leaves out what gave nothing', () => {
  expect(
    xpLines({awards: 250, building: 0, crafting: 40, finished: 250, gathering: 600, placement: 0, total: 1140}),
  ).toEqual([
    {key: 'gathering', label: 'Gathering', value: 600},
    {key: 'crafting', label: 'Crafting', value: 40},
    {key: 'finished', label: 'Finishing the tournament', value: 250},
    {key: 'awards', label: 'Awards', value: 250},
  ]);
  expect(xpLines(null)).toEqual([]);
});

test('a placing says a win, a shared place and an ordinary finish apart', () => {
  const standing = {countries: 5, rank: 1, score: 40, tied: false};
  expect(placing({standing, won: true})).toBe('Won the tournament');
  expect(placing({standing: {...standing, tied: true}, won: true})).toBe('Shared first place');
  // Every country tied on first: nobody finished ahead of anybody, so it is no win
  expect(placing({standing: {...standing, tied: true}, won: false})).toBe('Tied 1st of 5');
  expect(placing({standing: {...standing, rank: 3}, won: false})).toBe('3rd of 5');
  expect(placing({standing: null, won: false})).toBe('Not ranked');
});

test('figures are whole and a tournament lists only the ones above zero', () => {
  expect(figure(1702.495)).toBe('1,702');
  expect(figure(null)).toBe('0');
  expect(figuresLine({built: 3, crafted: 0, gathered: 1030.6, settled: 1, traded: 250})).toBe(
    '1,030 gathered · 3 built · 1 plot settled · 250 TNB traded',
  );
  expect(figuresLine({})).toBe('');
});

test('the headline counts tournaments, wins and awards in the singular and the plural', () => {
  expect(headline({awards: 2, tournaments: 1, wins: 0})).toEqual([
    {label: 'Tournament', value: 1},
    {label: 'Wins', value: 0},
    {label: 'Awards', value: 2},
  ]);
});

test('the rules are told from the figures the server plays by', () => {
  const lines = ruleLines(rules);
  expect(lines.work).toEqual([
    {label: 'Crafting, building, weapons and defenses', value: '60 XP per hour of work'},
    {label: 'Each resource gathered by hand', value: '6 XP'},
    {label: 'Each plot settled (worth 2 hours of work)', value: '120 XP'},
  ]);
  expect(lines.bonuses).toEqual([
    {label: 'Finishing a tournament as a citizen', value: '250 XP'},
    {label: 'Your country places 1st', value: '15% of your work XP'},
    {label: 'Your country places 2nd', value: '10% of your work XP'},
    {label: 'Your country places 3rd', value: '5% of your work XP'},
    {label: 'Each award you win or share', value: '5% of your work XP'},
  ]);
  expect(titleAt(rules, 3)).toBe('Homesteader');
  expect(titleAt(rules, 9)).toBe('Pioneer');
});

test('only rankings the server knows are taken from an address', () => {
  expect(isSort('wins')).toBe(true);
  expect(isSort('podiums')).toBe(false);
  expect(isSort(null)).toBe(false);
  expect(isPeriod('recent')).toBe(true);
  expect(isPeriod('week')).toBe(false);
  expect(SORTS.map((sort) => sort.key)).toEqual([
    'xp',
    'tournaments',
    'wins',
    'awards',
    'gathered',
    'crafted',
    'built',
    'settled',
    'firepower',
    'defense',
    'traded',
  ]);
});
