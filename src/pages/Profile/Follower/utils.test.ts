import {FollowerType} from 'enums';
import {FollowerReadSerializer, PaginatedResponse} from 'types';

import {
  appendRows,
  clearRememberedLists,
  getPageSize,
  getRememberedList,
  getRequestKey,
  LIST_CONFIGS,
  MemberList,
  refreshRows,
  rememberList,
  setFollowedByViewer,
} from './utils';

const makeRow = (id: number, row: Partial<FollowerReadSerializer> = {}): FollowerReadSerializer =>
  ({
    follower: {id: id + 100, username: `follower${id}`},
    follower_follows_self: false,
    following: {id: id + 200, username: `following${id}`},
    following_follows_self: false,
    id,
    self_following: false,
    self_follows_following: false,
    ...row,
  }) as unknown as FollowerReadSerializer;
const makeRows = (from: number, to: number) => Array.from({length: to - from + 1}, (_, index) => makeRow(from + index));
const makeList = (rows: FollowerReadSerializer[], list: Partial<MemberList> = {}): MemberList => ({
  count: rows.length,
  key: 'list',
  next: null,
  rows,
  search: '',
  ...list,
});
const makePage = (
  results: FollowerReadSerializer[],
  page: Partial<PaginatedResponse<FollowerReadSerializer>> = {},
): PaginatedResponse<FollowerReadSerializer> => ({count: results.length, next: null, previous: null, results, ...page});
const ids = (list: MemberList) => list.rows.map(({id}) => id);

beforeEach(() => {
  clearRememberedLists();
});

describe('a list of followers', () => {
  const config = LIST_CONFIGS[FollowerType.FOLLOWERS];

  it('is about the follower of each row', () => {
    const row = makeRow(1, {follower_follows_self: true, following_follows_self: false, self_following: true});

    expect(config.getMember(row)).toEqual({
      followsViewer: true,
      isFollowedByViewer: true,
      rowId: 1,
      user: row.follower,
    });
  });

  it('asks for the members who follow the profile, by a part of their username', () => {
    expect(config.getParams(5, '')).toEqual({follower_username: undefined, following: 5});
    expect(config.getParams(5, 'mo')).toEqual({follower_username: 'mo', following: 5});
  });

  it('counts followers', () => {
    expect(config.getNoun(1)).toBe('follower');
    expect(config.getNoun(93)).toBe('followers');
  });
});

describe('a list of followed members', () => {
  const config = LIST_CONFIGS[FollowerType.FOLLOWING];

  it('is about the followed member of each row', () => {
    const row = makeRow(1, {following_follows_self: true, self_following: true, self_follows_following: false});

    expect(config.getMember(row)).toEqual({
      followsViewer: true,
      isFollowedByViewer: false,
      rowId: 1,
      user: row.following,
    });
  });

  it('asks for the members that the profile follows, by a part of their username', () => {
    expect(config.getParams(5, 'mo')).toEqual({follower: 5, following_username: 'mo'});
  });

  it('reads an answer without the newer flags as no relationship', () => {
    const row = {follower: {id: 1}, following: {id: 2}, id: 1} as unknown as FollowerReadSerializer;

    expect(config.getMember(row)).toMatchObject({followsViewer: false, isFollowedByViewer: false});
  });
});

describe('getRequestKey', () => {
  it('tells apart the lists, the members, the searches and who is asking', () => {
    const keys = [
      getRequestKey(FollowerType.FOLLOWERS, 5, null, ''),
      getRequestKey(FollowerType.FOLLOWING, 5, null, ''),
      getRequestKey(FollowerType.FOLLOWERS, 6, null, ''),
      getRequestKey(FollowerType.FOLLOWERS, 5, 9, ''),
      getRequestKey(FollowerType.FOLLOWERS, 5, null, 'mo'),
    ];

    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('getPageSize', () => {
  it('asks for a page of a list that is not on display', () => {
    expect(getPageSize(null, 'list')).toBe(30);
    expect(getPageSize(makeList(makeRows(1, 60), {key: 'other'}), 'list')).toBe(30);
  });

  it('asks for as many rows as are on display, up to what one request may ask for', () => {
    expect(getPageSize(makeList(makeRows(1, 12)), 'list')).toBe(30);
    expect(getPageSize(makeList(makeRows(1, 60)), 'list')).toBe(60);
    expect(getPageSize(makeList(makeRows(1, 140)), 'list')).toBe(100);
  });
});

describe('refreshRows', () => {
  it('takes the fresh rows as the list', () => {
    const page = makePage(makeRows(1, 3), {count: 7, next: '/next'});

    expect(refreshRows(null, page, 'list', 'mo')).toEqual({
      count: 7,
      key: 'list',
      next: '/next',
      rows: page.results,
      search: 'mo',
    });
  });

  it('replaces the rows on display, which also drops a member who is no longer listed', () => {
    const shownList = makeList(makeRows(1, 4), {next: '/old'});
    const list = refreshRows(shownList, makePage([makeRow(9), makeRow(1), makeRow(3)]), 'list', '');

    expect(ids(list)).toEqual([9, 1, 3]);
    expect(list.next).toBeNull();
  });

  it('keeps the rows beyond what one request may ask for, with the page that comes after them', () => {
    const shownList = makeList(makeRows(1, 6), {next: '/page-after-six'});
    // Somebody new (9) came first, which moved the fourth row out of the fresh ones
    const page = makePage([makeRow(9), makeRow(1), makeRow(2), makeRow(3)], {count: 7, next: '/page-after-four'});
    const list = refreshRows(shownList, page, 'list', '');

    expect(ids(list)).toEqual([9, 1, 2, 3, 5, 6]);
    expect(list.count).toBe(7);
    expect(list.next).toBe('/page-after-six');
  });

  it('starts over for another list', () => {
    const shownList = makeList(makeRows(1, 6), {key: 'other', next: '/old'});
    const list = refreshRows(shownList, makePage(makeRows(7, 8), {next: '/next'}), 'list', '');

    expect(ids(list)).toEqual([7, 8]);
    expect(list.next).toBe('/next');
  });
});

describe('appendRows', () => {
  it('adds the next page', () => {
    const list = appendRows(makeList(makeRows(1, 2), {next: '/2'}), makePage(makeRows(3, 4), {count: 9, next: '/3'}));

    expect(ids(list)).toEqual([1, 2, 3, 4]);
    expect(list.count).toBe(9);
    expect(list.next).toBe('/3');
  });

  it('leaves out a row that is already on display', () => {
    const list = appendRows(makeList(makeRows(1, 3)), makePage(makeRows(3, 5)));

    expect(ids(list)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('setFollowedByViewer', () => {
  it('marks the member as followed in a list of followers', () => {
    const list = setFollowedByViewer(makeList(makeRows(1, 2)), FollowerType.FOLLOWERS, 102, true);

    expect(list.rows.map(({self_following}) => self_following)).toEqual([false, true]);
    expect(list.rows.every(({self_follows_following}) => !self_follows_following)).toBe(true);
  });

  it('marks the member as followed in a list of followed members', () => {
    const list = setFollowedByViewer(makeList(makeRows(1, 2)), FollowerType.FOLLOWING, 201, true);

    expect(list.rows.map(({self_follows_following}) => self_follows_following)).toEqual([true, false]);
    expect(list.rows.every(({self_following}) => !self_following)).toBe(true);
  });
});

describe('remembered lists', () => {
  it('returns a list that was shown before', () => {
    expect(getRememberedList('list')).toBeNull();

    rememberList(makeList(makeRows(1, 2)));

    expect(ids(getRememberedList('list')!)).toEqual([1, 2]);
  });

  it('forgets the lists that were opened longest ago', () => {
    for (let index = 0; index < 20; index += 1) rememberList(makeList([], {key: `list-${index}`}));
    // Opening a list again keeps it
    rememberList(makeList([], {key: 'list-0'}));
    rememberList(makeList([], {key: 'list-20'}));

    expect(getRememberedList('list-0')).not.toBeNull();
    expect(getRememberedList('list-1')).toBeNull();
    expect(getRememberedList('list-20')).not.toBeNull();
  });
});
