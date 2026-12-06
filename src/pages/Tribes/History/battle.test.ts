import {TribesStanding} from 'types/tribes';

import {clashes, defense, offense, signed, verdict} from './battle';

const attack = (
  unit_id: number,
  tribe_id: number,
  target_id: number,
  raw_damage: number,
  effective_damage: number,
) => ({
  controller_id: tribe_id * 10,
  effective_damage,
  raw_damage,
  target_id,
  tribe_id,
  unit_id,
});

const standing = (tribe_id: number, name: string, score: number, rank: number, rest = {}): TribesStanding => ({
  attacks: [],
  blocked: 0,
  defense: 0,
  incoming: 0,
  name,
  outgoing: 0,
  rank,
  raw_incoming: 0,
  score,
  tribe_id,
  ...rest,
});

test('adds up the weapons one country aimed at another', () => {
  const attacks = [attack(1, 1, 2, 80, 30), attack(2, 1, 2, 200, 75), attack(3, 2, 1, 60, 60), attack(4, 3, 2, 12, 5)];
  expect(clashes(attacks)).toEqual([
    {controller_id: 10, landed: 105, raw: 280, target_id: 2, tribe_id: 1, weapons: 2},
    {controller_id: 20, landed: 60, raw: 60, target_id: 1, tribe_id: 2, weapons: 1},
    {controller_id: 30, landed: 5, raw: 12, target_id: 2, tribe_id: 3, weapons: 1},
  ]);
  expect(clashes([])).toEqual([]);
});

test('puts what the reader’s own country did first, then what was done to it', () => {
  const attacks = [attack(1, 1, 2, 400, 400), attack(2, 3, 1, 80, 10), attack(3, 2, 3, 12, 1), attack(4, 2, 1, 60, 60)];
  const order = (ownId?: number) => clashes(attacks, ownId).map((clash) => `${clash.tribe_id}>${clash.target_id}`);
  expect(order()).toEqual(['1>2', '2>1', '3>1', '2>3']);
  expect(order(3)).toEqual(['3>1', '2>3', '1>2', '2>1']);
  expect(order(2)).toEqual(['2>1', '2>3', '1>2', '3>1']);
});

describe('the headline of the results', () => {
  const standings = [
    standing(1, 'Canada', 194, 1),
    standing(2, 'China', 140, 2),
    standing(3, 'Brazil', 6, 3),
    standing(4, 'India', 6, 3),
    standing(5, 'Venezuela', -274, 5),
  ];

  it('says where the reader’s country finished and who won', () => {
    expect(verdict(standings, standings[1])).toEqual({
      note: 'Canada won the Great War with a net score of +194.',
      title: 'China finished 2nd of 5',
    });
    expect(verdict(standings, standings[3]).title).toBe('India tied for 3rd of 5');
    expect(verdict(standings, standings[4]).title).toBe('Venezuela finished 5th of 5');
  });

  it('tells a win from a shared first place', () => {
    expect(verdict(standings, standings[0])).toEqual({
      note: 'First of 5 countries, with a net score of +194.',
      title: 'Canada won the Great War',
    });
    const level = [standing(1, 'Canada', 0, 1), standing(2, 'China', 0, 1), standing(3, 'Brazil', -9, 3)];
    expect(verdict(level, level[0])).toEqual({
      note: 'Level with China at 0 net. Nobody finished above them.',
      title: 'Canada shares first place',
    });
    expect(verdict(level, level[2]).note).toBe('Canada and China share first place at 0 net.');
  });

  it('names the winner for a reader with no country in the tournament', () => {
    expect(verdict(standings)).toEqual({
      note: '5 countries fought the Great War. The best net score was +194.',
      title: 'Canada won',
    });
    const level = [1, 2, 3, 4].map((id) => standing(id, `Country ${id}`, 0, 1));
    expect(verdict(level).title).toBe('4 countries share first place');
    expect(verdict(level.slice(0, 3)).title).toBe('Country 1, Country 2 and Country 3 share first place');
  });
});

test('says what became of the damage a country aimed and of the damage aimed at it', () => {
  const result = (rest: Partial<TribesStanding>) => standing(1, 'Canada', 0, 1, rest);
  expect(offense(result({}), 0)).toBe('Your country aimed no weapon at another country, so it dealt no damage.');
  expect(offense(result({outgoing: 560}), 560)).toBe(
    'Your weapons aimed 560 damage at other countries, and all of it landed.',
  );
  expect(offense(result({outgoing: 200}), 1560)).toBe(
    'Your weapons aimed 1,560 damage at other countries. 200 of it landed, and their defenses blocked the rest.',
  );
  expect(offense(result({}), 80)).toBe(
    'Your weapons aimed 80 damage at other countries. Their defenses blocked all of it.',
  );
  expect(defense(result({}))).toBe('No country attacked yours.');
  expect(defense(result({defense: 230}))).toBe('No country attacked yours, so its 230 defense was never tested.');
  expect(defense(result({incoming: 424, raw_incoming: 424}))).toBe(
    'Other countries aimed 424 damage at yours, and all of it landed. Your country had no defense.',
  );
  expect(defense(result({blocked: 230, defense: 230, incoming: 194, raw_incoming: 424}))).toBe(
    'Other countries aimed 424 damage at yours. Your defenses blocked 230 of it.',
  );
  expect(defense(result({blocked: 80, defense: 400, raw_incoming: 80}))).toBe(
    'Other countries aimed 80 damage at yours, and your defenses blocked all of it.',
  );
});

test('writes a score with its sign', () => {
  expect([194, 0, -274, 1240].map(signed)).toEqual(['+194', '0', '-274', '+1,240']);
});
