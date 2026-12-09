import reducer, {ChatBubble, hideChatBubble, hideChatBubblesOf, showChatBubble, updateChatBubble} from './chatBubbles';

const bubble = (key: string, notificationId = 1, shownAt = 1) =>
  ({key, notificationId, payload: {message_preview: key}, shownAt}) as unknown as ChatBubble;
const keys = (state: {bubbles: ChatBubble[]}) => state.bubbles.map((entry) => entry.key);
const showAll = (...bubbles: ChatBubble[]) =>
  bubbles.reduce((state, entry) => reducer(state, showChatBubble(entry)), reducer(undefined, {type: 'init'}));

test('moves a conversation that brings news to the front, with one bubble each', () => {
  const state = showAll(bubble('a'), bubble('b'), bubble('a', 1, 2));

  expect(keys(state)).toEqual(['b', 'a']);
  expect(state.bubbles[1].shownAt).toBe(2);
});

test('keeps the newest six', () => {
  const state = showAll(...'abcdefgh'.split('').map((key) => bubble(key)));

  expect(keys(state)).toEqual(['c', 'd', 'e', 'f', 'g', 'h']);
});

test('rewrites a bubble in place without bringing it forward', () => {
  const edited = {message_preview: 'edited'} as unknown as ChatBubble['payload'];
  const state = reducer(showAll(bubble('a'), bubble('b')), updateChatBubble({key: 'a', payload: edited}));

  expect(keys(state)).toEqual(['a', 'b']);
  expect(state.bubbles[0]).toEqual({...bubble('a'), payload: edited});
  // A conversation without a bubble gets none
  expect(reducer(state, updateChatBubble({key: 'c', payload: edited}))).toEqual(state);
});

test('hides a bubble, or every bubble of a withdrawn notification', () => {
  const state = showAll(bubble('a', 1), bubble('b', 2), bubble('c', 2));

  expect(keys(reducer(state, hideChatBubble('b')))).toEqual(['a', 'c']);
  expect(keys(reducer(state, hideChatBubblesOf(2)))).toEqual(['a']);
});
