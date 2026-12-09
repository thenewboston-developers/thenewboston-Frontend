import {describe, haul, parts, pluralOf, vocabulary} from './describe';

const entry = {created_at: '2026-12-10T00:00:00Z', id: 1, tribe_id: 1, user_id: 1, username: 'maya'};
const words = vocabulary(['animal_hide', 'axe', 'bread', 'iron_ingot', 'quarry', 'stone_block', 'timber', 'wheat']);

test('shows the words of the server as they are and takes its word for what they are about', () => {
  const text = 'lost 10 lumber: the warehouse was full.';
  expect(describe({...entry, text, topic: 'work'})).toEqual({deed: 'loss', text, topic: 'work'});
  // A country named after a word of another topic is still news of the country
  const letter = 'sent a letter to Iceland.';
  expect(describe({...entry, text: letter, topic: 'tribe'})).toEqual({deed: 'move', text: letter, topic: 'tribe'});
});
test('counts an entry without a topic as news of the country', () => {
  const text = 'The tournament began. Every founding citizen has a house and three days of food.';
  expect(describe({...entry, text, user_id: null, username: ''})).toEqual({deed: 'news', text, topic: 'tribe'});
});
test('marks an entry by the verb it starts with', () => {
  expect(describe({...entry, text: 'gathered 10 wheat.'}).deed).toBe('gather');
  expect(describe({...entry, text: 'crafted 151 iron ingots.'}).deed).toBe('craft');
  expect(describe({...entry, text: 'queued a quarry on Land (16, 11).'}).deed).toBe('queue');
  expect(describe({...entry, text: 'shouted at the moon.'}).deed).toBe('news');
});
test('writes plurals the way the server does', () => {
  expect(['timber', 'iron_ingot', 'axe', 'animal_hide', 'stone_block'].map(pluralOf)).toEqual([
    'timber',
    'iron ingots',
    'axes',
    'animal hides',
    'stone blocks',
  ]);
});
test('picks out the goods an entry names, with how many', () => {
  expect(parts('crafted 1,151 iron ingots and an axe from 60 timber.', words)).toEqual([
    'crafted ',
    {item: 'iron_ingot', quantity: 1151, words: '1,151 iron ingots'},
    ' and ',
    {item: 'axe', quantity: 1, words: 'an axe'},
    ' from ',
    {item: 'timber', quantity: 60, words: '60 timber'},
    '.',
  ]);
  expect(parts('queued a quarry on Land (16, 11) and paid 120 TNB.', words)).toEqual([
    'queued ',
    {item: 'quarry', quantity: 1, words: 'a quarry'},
    ' on Land (16, 11) and paid ',
    {item: 'tnb', quantity: 120, words: '120 TNB'},
    '.',
  ]);
  // Words that only start like a good, and goods with no number or article, stay as words
  expect(parts('gathered 10 wheatgrass and some bread.', words)).toEqual(['gathered 10 wheatgrass and some bread.']);
});
test('adds up what came in, leaving out what stayed behind and what was spent', () => {
  const lines = [
    'gathered 10 wheat.',
    'crafted 4 bread.',
    'collected 50 timber from a building into the warehouse. 50 timber stayed in the buildings: the warehouse is full.',
    'gathered 5 wheat.',
    'paid 120 TNB for a quarry.',
  ].map((text, id) => {
    const row = {...entry, id, text};
    return {entry: row, line: describe(row)};
  });
  expect(haul(lines, words)).toEqual([
    {item: 'timber', quantity: 50},
    {item: 'wheat', quantity: 15},
    {item: 'bread', quantity: 4},
  ]);
});
