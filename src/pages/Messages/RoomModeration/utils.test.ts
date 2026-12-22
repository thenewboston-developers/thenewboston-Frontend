import {Room, RoomModerationAction} from 'types/rooms';

import {describeAction, getMemberRank, getRestrictionEnd, getRoleBadge, getViewerRank, OWNER_RANK} from './utils';

const person = (id: number) => ({avatar: null, avatar_thumbnail: null, id, username: `person${id}`});

const channel: Room = {
  has_unread: false,
  id: 7,
  is_member: true,
  kind: 'channel',
  member_count: 3,
  moderators: [
    {...person(1), role: 'owner'},
    {...person(2), role: 'moderator'},
  ],
  name: 'games',
  owner: 1,
  restriction: null,
  viewer_role: 'member',
};

describe('getMemberRank', () => {
  it('puts the owner above the moderators and those above everyone else', () => {
    expect([1, 2, 3].map((id) => getMemberRank(channel, id))).toEqual([OWNER_RANK, 1, 0]);
  });
});

describe('getRoleBadge', () => {
  it('says who owns and who moderates a channel', () => {
    expect([1, 2, 3].map((id) => getRoleBadge(channel, id))).toEqual(['Owner', 'Mod', undefined]);
  });

  it('says nothing in a group, whose members are listed with its owner', () => {
    expect(getRoleBadge({...channel, kind: 'group'}, 1)).toBeUndefined();
  });
});

describe('getViewerRank', () => {
  it('follows what the reader is to the channel, with the staff of the site above its owner', () => {
    const ranks = ([null, 'member', 'moderator', 'owner', 'staff'] as const).map((viewer_role) =>
      getViewerRank({...channel, viewer_role}),
    );

    expect(ranks).toEqual([0, 0, 1, OWNER_RANK, 3]);
    expect(getViewerRank({...channel, viewer_role: undefined})).toBe(0);
  });

  it('gives whoever is muted no say while it lasts', () => {
    const restriction = {expires_date: null, kind: 'mute' as const, reason: ''};

    expect(getViewerRank({...channel, restriction, viewer_role: 'owner'})).toBe(0);
  });

  it('gives the owner of a group the say over its messages, and the staff none', () => {
    expect(getViewerRank({...channel, kind: 'group', viewer_role: 'owner'})).toBe(OWNER_RANK);
    expect(getViewerRank({...channel, kind: 'group', viewer_role: 'staff'})).toBe(0);
  });
});

describe('getRestrictionEnd', () => {
  it('says when it ends, or that it takes a moderator to end it', () => {
    expect(getRestrictionEnd(null)).toBe('until a moderator lifts it');
    expect(getRestrictionEnd('2026-12-21T15:30:00Z')).toMatch(/^until .*21.*\d{1,2}:\d{2}/);
  });
});

describe('describeAction', () => {
  const action = (kind: RoomModerationAction['kind'], hasPeople = true): RoomModerationAction => ({
    created_date: '2026-12-20T10:00:00Z',
    detail: '',
    id: 1,
    kind,
    moderator: hasPeople ? person(1) : null,
    target: hasPeople ? person(3) : null,
  });

  it('puts what a moderator did in one line', () => {
    expect(describeAction(action('mute'))).toBe('person1 muted person3');
    expect(describeAction(action('unban'))).toBe('person1 lifted the ban of person3');
    expect(describeAction(action('delete_message'))).toBe('person1 deleted a message of person3');
    expect(describeAction(action('delete_comment'))).toBe('person1 deleted a comment of person3');
    expect(describeAction(action('add_moderator'))).toBe('person1 made person3 a moderator');
  });

  it('still reads once the accounts are gone', () => {
    expect(describeAction(action('ban', false))).toBe('a deleted user banned a deleted user');
  });
});
