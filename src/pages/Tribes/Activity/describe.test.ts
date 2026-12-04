import {describe} from './describe';

const entry = {created_at: '2026-12-10T00:00:00Z', id: 1, tribe_id: 1, user_id: 1, username: 'maya'};

test('shows the words of the server as they are and takes its word for what they are about', () => {
  const text = 'lost 10 lumber: the warehouse was full.';
  expect(describe({...entry, text, topic: 'work'})).toEqual({text, topic: 'work'});
  // A country named after a word of another topic is still news of the country
  const letter = 'sent a letter to Iceland.';
  expect(describe({...entry, text: letter, topic: 'tribe'})).toEqual({text: letter, topic: 'tribe'});
});
test('counts an entry without a topic as news of the country', () => {
  const text = 'The tournament began. Every founding citizen has a house and three days of food.';
  expect(describe({...entry, text, user_id: null, username: ''})).toEqual({text, topic: 'tribe'});
});
