import {describe} from './describe';

test('keeps every loss and amount in the country record', () => {
  const entry = {
    id: 1,
    tribe_id: 1,
    user_id: 1,
    username: 'maya',
    text: 'Gathered 12 wheat; lost 7 because storage was full.',
    created_at: '2026-12-10T00:00:00Z',
  };
  expect(describe(entry)).toEqual({
    text: 'gathered 12 wheat; lost 7 because storage was full.',
    topic: 'work',
  });
});
test('keeps system notices as complete sentences', () => {
  const entry = {
    id: 1,
    tribe_id: 1,
    user_id: null,
    username: '',
    text: 'Election closed. Maya is the leader.',
    created_at: '2026-12-10T00:00:00Z',
  };
  expect(describe(entry)).toEqual({text: entry.text, topic: 'tribe'});
});
