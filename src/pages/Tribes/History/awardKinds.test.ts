import {TribesAward} from 'types/tribes';

import {AWARD_KINDS, awardTitle, awardView, knownAwards, ordinal, wonAwards} from './awardKinds';

const row = (rank: number, user_id: number, value: number) => ({rank, tribe_id: 1, user_id, value});

const award = (overrides: Partial<TribesAward> = {}): TribesAward => ({
  contenders: 5,
  key: 'gatherer',
  leaders: [row(1, 7, 90), row(2, 8, 60), row(3, 9, 40)],
  winners: 1,
  you: null,
  ...overrides,
});

test('names every award the server gives', () => {
  expect(Object.keys(AWARD_KINDS)).toEqual([
    'gatherer',
    'crafter',
    'builder',
    'trader',
    'settler',
    'armorer',
    'defender',
  ]);
  expect(awardTitle('trader')).toBe('Top trader');
  expect(awardTitle('diplomat')).toBeUndefined();
  expect(AWARD_KINDS.settler.unit(1)).toBe('plot');
  expect(AWARD_KINDS.settler.unit(3)).toBe('plots');
});

test('leaves out an award this page has no name for', () => {
  expect(knownAwards([award(), award({key: 'diplomat'})]).map((entry) => entry.key)).toEqual(['gatherer']);
  expect(knownAwards(undefined)).toEqual([]);
});

test('finds the awards the reader won or shares', () => {
  const awards = [
    award({you: {rank: 1, value: 90}}),
    award({key: 'crafter', you: {rank: 2, value: 60}}),
    award({key: 'settler', winners: 2, you: {rank: 1, value: 3}}),
    award({key: 'trader', you: {rank: null, value: 0}}),
    award({key: 'builder'}),
  ];
  expect(wonAwards(awards).map((entry) => entry.key)).toEqual(['gatherer', 'settler']);
});

test('splits the citizens of an award into its winners and those placed behind them', () => {
  const shared = award({leaders: [row(1, 7, 90), row(1, 8, 90), row(3, 9, 40)], winners: 2});
  const view = awardView(shared, 5);
  expect(view.winners.map((entry) => entry.user_id)).toEqual([7, 8]);
  expect(view.others.map((entry) => entry.user_id)).toEqual([9]);
  expect(view.moreWinners).toBe(0);
  // A tie wider than the list is counted in full
  expect(awardView(award({leaders: [row(1, 7, 1), row(1, 8, 1)], winners: 14})).moreWinners).toBe(12);
  expect(awardView(award({leaders: [], winners: 0})).winners).toEqual([]);
});

test('gives the reader a line of their own only when they are placed and not already listed', () => {
  expect(awardView(award({you: {rank: 4, value: 12}}), 5).you).toEqual({rank: 4, value: 12});
  // Listed among the first three places: their row says it
  expect(awardView(award({you: {rank: 2, value: 60}}), 8).you).toBeNull();
  // Nothing to show for this award
  expect(awardView(award({you: {rank: null, value: 0}}), 5).you).toBeNull();
  // A reader who is a citizen of no country
  expect(awardView(award(), null).you).toBeNull();
});

test('writes places as ordinals', () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(ordinal)).toEqual([
    '1st',
    '2nd',
    '3rd',
    '4th',
    '11th',
    '12th',
    '13th',
    '21st',
    '22nd',
    '103rd',
  ]);
});
