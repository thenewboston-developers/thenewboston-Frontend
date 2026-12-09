import {TribesState} from 'types/tribes';

export type Entry = TribesState['activity'][number];
export type Topic = NonNullable<Entry['topic']>;
// What an entry did, read from the verb it starts with, so the record can mark it at a glance
export type Deed =
  | 'build'
  | 'cancel'
  | 'collect'
  | 'craft'
  | 'gather'
  | 'land'
  | 'loss'
  | 'move'
  | 'news'
  | 'pay'
  | 'people'
  | 'queue'
  | 'remove'
  | 'talk'
  | 'trade'
  | 'upgrade'
  | 'weapon';
export interface Line {
  deed: Deed;
  text: string;
  topic: Topic;
}
// A piece of an entry's words: plain words, or goods the entry names, drawn with their icon
export type Part = string | {item: string; quantity: number; words: string};

const DEEDS: Record<string, Deed> = {
  agreed: 'people',
  aimed: 'weapon',
  applied: 'people',
  bought: 'trade',
  built: 'build',
  cancelled: 'cancel',
  changed: 'talk',
  collected: 'collect',
  could: 'loss',
  crafted: 'craft',
  declined: 'people',
  deleted: 'talk',
  demolished: 'remove',
  deployed: 'weapon',
  edited: 'talk',
  filled: 'trade',
  finished: 'build',
  found: 'loss',
  gathered: 'gather',
  invited: 'people',
  joined: 'people',
  left: 'people',
  listed: 'trade',
  lost: 'loss',
  made: 'craft',
  moved: 'move',
  paid: 'pay',
  pinned: 'talk',
  posted: 'talk',
  put: 'move',
  queued: 'queue',
  removed: 'people',
  sent: 'move',
  settled: 'land',
  sold: 'trade',
  started: 'build',
  stopped: 'cancel',
  took: 'move',
  unpinned: 'talk',
  upgraded: 'upgrade',
  voted: 'people',
  withdrew: 'cancel',
  wrote: 'talk',
};

// The server writes every entry in plain words and says what it is about. What a player did starts with a verb and is
// shown after their name ("queued a barricade."); what nobody did is a sentence of its own ("The tournament began.").
// An entry from before entries carried a topic counts as news of the country.
export const describe = (entry: Entry): Line => {
  const verb = entry.user_id ? entry.text.split(/[\s:.,]/, 1)[0].toLowerCase() : '';
  return {deed: DEEDS[verb] ?? 'news', text: entry.text, topic: entry.topic ?? 'tribe'};
};

// Goods counted like water rather than like apples, as the server words them: "10 lumber", never "10 lumbers"
const MASS = new Set([
  'bread',
  'coal',
  'fish',
  'iron_ore',
  'leather',
  'lumber',
  'oil',
  'smoked_fish',
  'stone',
  'timber',
  'wheat',
]);

const nameOf = (item: string) => item.replace(/_/g, ' ');

// The plural the server writes: "iron ingots", "animal hides", "10 lumber"
export const pluralOf = (item: string) => {
  const word = nameOf(item);
  if (MASS.has(item)) return word;
  if (word.endsWith('y') && !'aeiou'.includes(word[word.length - 2])) return `${word.slice(0, -1)}ies`;
  return /(s|x|ch|sh)$/.test(word) ? `${word}es` : `${word}s`;
};

const escape = (words: string) => words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const either = (words: string[]) =>
  [...words]
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|');

export interface Vocabulary {
  // The goods, buildings and weapons by the words the server writes for them
  byWords: Map<string, string>;
  pattern: RegExp | null;
}

// Every good, building and weapon the record can draw, by the words the server writes for an amount of it: "60
// timber", "151 iron ingots", "a quarry", "an axe". TNB is written as "120 TNB".
export const vocabulary = (items: string[]): Vocabulary => {
  const byWords = new Map<string, string>();
  const singular: string[] = [];
  items.forEach((item) => {
    byWords.set(pluralOf(item), item);
    if (!MASS.has(item)) {
      byWords.set(nameOf(item), item);
      singular.push(nameOf(item));
    }
  });
  if (!byWords.size) return {byWords, pattern: null};
  const counted = either(items.map(pluralOf));
  const one = singular.length ? `|\\b(an?) (${either(singular)})` : '';
  // A number before the name, or "a" or "an" before one thing, and no letter straight after the name
  const pattern = new RegExp(`(?:\\b(\\d[\\d,]*) (${counted}|TNB)${one})(?![a-z])`, 'g');
  return {byWords, pattern};
};

// An entry's words with the goods it names picked out. Words it does not know stay as they are.
export const parts = (text: string, {byWords, pattern}: Vocabulary): Part[] => {
  if (!pattern) return [text];
  const found: Part[] = [];
  let from = 0;
  // The pattern is shared and global, so each reading starts from the beginning
  pattern.lastIndex = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const [words, number, counted, , single] = match;
    const item = counted === 'TNB' ? 'tnb' : byWords.get(counted ?? single);
    if (item) {
      if (match.index > from) found.push(text.slice(from, match.index));
      found.push({item, quantity: number ? Number(number.replace(/,/g, '')) : 1, words});
      from = match.index + words.length;
    }
  }
  if (from < text.length) found.push(text.slice(from));
  return found;
};

// What the country brought in on one day: gathered from the land, made in its buildings and workshops, and
// collected from its production buildings, by good. TNB and things built are left out.
export const haul = (lines: {entry: Entry; line: Line}[], words: Vocabulary) => {
  const totals = new Map<string, number>();
  lines.forEach(({entry, line}) => {
    if (!['collect', 'craft', 'gather'].includes(line.deed)) return;
    // Only what the entry says came in, not what stayed behind after a sentence ends
    const first = entry.text.split(/\.\s/)[0];
    parts(first, words).forEach((part) => {
      if (typeof part === 'string' || part.item === 'tnb') return;
      totals.set(part.item, (totals.get(part.item) ?? 0) + part.quantity);
    });
  });
  return Array.from(totals, ([item, quantity]) => ({item, quantity})).sort((a, b) => b.quantity - a.quantity);
};
