import {TribesAttack, TribesStanding} from 'types/tribes';

import {ordinal} from './awardKinds';

export const signed = (score: number) => `${score > 0 ? '+' : ''}${score.toLocaleString()}`;

// Every weapon one country aimed at another, added up. A country aims many weapons at the same enemy, and a line for
// each weapon buries what happened between the two.
export interface Clash {
  controller_id: number | null;
  landed: number;
  raw: number;
  target_id: number;
  tribe_id: number;
  weapons: number;
}

// The reader's own country comes first: what it did, then what was done to it. Everything else follows, the heaviest
// blow first.
export const clashes = (attacks: TribesAttack[], ownId?: number | null): Clash[] => {
  const pairs = new Map<string, Clash>();
  attacks.forEach((attack) => {
    const key = `${attack.tribe_id}:${attack.target_id}`;
    const clash = pairs.get(key) ?? {
      controller_id: attack.controller_id,
      landed: 0,
      raw: 0,
      target_id: attack.target_id,
      tribe_id: attack.tribe_id,
      weapons: 0,
    };
    clash.landed += attack.effective_damage;
    clash.raw += attack.raw_damage;
    clash.weapons += 1;
    pairs.set(key, clash);
  });
  const order = (clash: Clash) => {
    if (ownId !== null && ownId !== undefined && clash.tribe_id === ownId) return 0;
    if (ownId !== null && ownId !== undefined && clash.target_id === ownId) return 1;
    return 2;
  };
  return [...pairs.values()].sort(
    (a, b) =>
      order(a) - order(b) ||
      b.landed - a.landed ||
      b.raw - a.raw ||
      a.tribe_id - b.tribe_id ||
      a.target_id - b.target_id,
  );
};

const list = (names: string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? '');

// Up to three countries by name, a larger group by its size
const group = (rows: TribesStanding[]) =>
  rows.length > 3 ? `${rows.length.toLocaleString()} countries` : list(rows.map((row) => row.name));

// The headline of the results: how the reader's own country did, or who won for a reader with no country in it
export const verdict = (standings: TribesStanding[], own?: TribesStanding) => {
  const first = standings.filter((row) => row.rank === 1);
  const score = first[0] ? signed(first[0].score) : '0';
  const champions =
    first.length > 1
      ? `${group(first)} share first place at ${score} net.`
      : `${first[0]?.name ?? 'Nobody'} won the Great War with a net score of ${score}.`;
  const field = `${standings.length.toLocaleString()} ${standings.length === 1 ? 'country' : 'countries'}`;
  if (!own) {
    const title = first.length > 1 ? `${group(first)} share first place` : `${first[0]?.name ?? 'Nobody'} won`;
    return {note: `${field} fought the Great War. The best net score was ${score}.`, title};
  }
  const level = standings.filter((row) => row.rank === own.rank && row.tribe_id !== own.tribe_id);
  if (own.rank === 1 && !level.length) {
    return {
      note: `First of ${field}, with a net score of ${signed(own.score)}.`,
      title: `${own.name} won the Great War`,
    };
  }
  if (own.rank === 1) {
    return {
      note: `Level with ${group(level)} at ${signed(own.score)} net. Nobody finished above them.`,
      title: `${own.name} shares first place`,
    };
  }
  return {
    note: champions,
    title: `${own.name} ${level.length ? 'tied for' : 'finished'} ${ordinal(own.rank)} of ${standings.length.toLocaleString()}`,
  };
};

// What became of the damage a country's weapons were aimed with. `aimed` is that damage before any defense.
export const offense = (result: TribesStanding, aimed: number) => {
  if (!aimed) return 'Your country aimed no weapon at another country, so it dealt no damage.';
  const start = `Your weapons aimed ${aimed.toLocaleString()} damage at other countries`;
  if (result.outgoing >= aimed) return `${start}, and all of it landed.`;
  if (!result.outgoing) return `${start}. Their defenses blocked all of it.`;
  return `${start}. ${result.outgoing.toLocaleString()} of it landed, and their defenses blocked the rest.`;
};

// What became of the damage other countries aimed at this one
export const defense = (result: TribesStanding) => {
  if (!result.raw_incoming) {
    return result.defense
      ? `No country attacked yours, so its ${result.defense.toLocaleString()} defense was never tested.`
      : 'No country attacked yours.';
  }
  const start = `Other countries aimed ${result.raw_incoming.toLocaleString()} damage at yours`;
  if (!result.blocked) return `${start}, and all of it landed. Your country had no defense.`;
  if (result.blocked >= result.raw_incoming) return `${start}, and your defenses blocked all of it.`;
  return `${start}. Your defenses blocked ${result.blocked.toLocaleString()} of it.`;
};
