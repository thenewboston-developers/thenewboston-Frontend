import {getReactionLabel} from './usePostReactions';

jest.mock('axios', () => ({}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));

const reaction = (usernames: string[], count = usernames.length, firstId = 10) => ({
  count,
  emoji: '🔥',
  user_ids: Array.from({length: count}, (_, index) => firstId + index),
  usernames,
});

describe('who reacted with an emoji', () => {
  it('names everyone when they are few', () => {
    expect(getReactionLabel(reaction(['ada']), null)).toBe('ada reacted with 🔥');
    expect(getReactionLabel(reaction(['ada', 'bo']), 99)).toBe('ada and bo reacted with 🔥');
    expect(getReactionLabel(reaction(['ada', 'bo', 'cy']), 99)).toBe('ada, bo and cy reacted with 🔥');
  });

  it('says "You" for the member, ahead of the others', () => {
    expect(getReactionLabel(reaction(['ada']), 10)).toBe('You reacted with 🔥');
    expect(getReactionLabel(reaction(['ada', 'bo', 'cy']), 11)).toBe('You, ada and cy reacted with 🔥');
  });

  it('counts whoever the API did not name, the member not among them', () => {
    expect(getReactionLabel(reaction(['ada', 'bo'], 3), 99)).toBe('ada, bo and 1 other reacted with 🔥');
    expect(getReactionLabel(reaction(['ada', 'bo'], 1500), 5000)).toBe('ada, bo and 1,498 others reacted with 🔥');
    // The member is one of the many the API left unnamed
    expect(getReactionLabel(reaction(['ada', 'bo'], 40), 30)).toBe('You, ada, bo and 37 others reacted with 🔥');
  });
});
