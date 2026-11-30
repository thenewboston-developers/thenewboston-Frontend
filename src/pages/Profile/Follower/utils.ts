import {FollowerType} from 'enums';
import {FollowerReadSerializer, GetFollowersParams, PaginatedResponse, UserReadSerializer} from 'types';

// The member that a row of the list is about, and how the signed-in member stands to them
export interface Member {
  followsViewer: boolean;
  isFollowedByViewer: boolean;
  rowId: number;
  user: UserReadSerializer;
}

// The rows that are on display, the request they answer and what was searched for. While the request differs from the
// current one, the rows are kept in place and dimmed, so searching never collapses the list
export interface MemberList {
  count: number;
  key: string;
  next: string | null;
  rows: FollowerReadSerializer[];
  search: string;
}

interface ListConfig {
  getMember(row: FollowerReadSerializer): Member;
  getParams(userId: number, search: string): GetFollowersParams;
  // What the count of the list is a count of, as in "93 followers"
  getNoun(count: number): string;
  searchLabel: string;
  setFollowedByViewer(row: FollowerReadSerializer, isFollowedByViewer: boolean): FollowerReadSerializer;
}

// The members who follow the profile are the `follower` of their rows, the members it follows the `following`
export const LIST_CONFIGS: Record<FollowerType, ListConfig> = {
  [FollowerType.FOLLOWERS]: {
    getMember: (row) => ({
      followsViewer: !!row.follower_follows_self,
      isFollowedByViewer: !!row.self_following,
      rowId: row.id,
      user: row.follower,
    }),
    getNoun: (count) => (count === 1 ? 'follower' : 'followers'),
    getParams: (userId, search) => ({follower_username: search || undefined, following: userId}),
    searchLabel: 'Search followers',
    setFollowedByViewer: (row, isFollowedByViewer) => ({...row, self_following: isFollowedByViewer}),
  },
  [FollowerType.FOLLOWING]: {
    getMember: (row) => ({
      followsViewer: !!row.following_follows_self,
      isFollowedByViewer: !!row.self_follows_following,
      rowId: row.id,
      user: row.following,
    }),
    getNoun: () => 'following',
    getParams: (userId, search) => ({follower: userId, following_username: search || undefined}),
    searchLabel: 'Search following',
    setFollowedByViewer: (row, isFollowedByViewer) => ({...row, self_follows_following: isFollowedByViewer}),
  },
};

// What one request may ask for, which the API also holds visitors to
export const MAX_PAGE_SIZE = 100;
export const PAGE_SIZE = 30;

const MAX_REMEMBERED_LISTS = 20;

// The lists that were shown before, by request. A list that is opened again on the way back from a profile appears at
// once, as long as it was left, and is then brought up to date
const rememberedLists = new Map<string, MemberList>();

// Rows can move to a later page while the list is open (somebody new followed), which would show them twice
export const appendRows = (list: MemberList, page: PaginatedResponse<FollowerReadSerializer>): MemberList => {
  const shownIds = new Set(list.rows.map(({id}) => id));

  return {
    ...list,
    count: page.count,
    next: page.next,
    rows: [...list.rows, ...page.results.filter(({id}) => !shownIds.has(id))],
  };
};

export const clearRememberedLists = () => {
  rememberedLists.clear();
};

// As many rows as are on display, so that bringing a list up to date leaves it as long as it was
export const getPageSize = (list: MemberList | null, key: string): number => {
  const shownCount = list?.key === key ? list.rows.length : 0;
  return Math.min(Math.max(PAGE_SIZE, shownCount), MAX_PAGE_SIZE);
};

export const getRememberedList = (key: string): MemberList | null => rememberedLists.get(key) || null;

export const getRequestKey = (type: FollowerType, userId: number | null, viewerId: number | null, search: string) => {
  // A member and a visitor get different rows for the same list, so who is asking is part of the key
  return JSON.stringify([viewerId || 0, type, userId, search]);
};

// The first rows of a list, fresh from the API, take the place of the rows that were on display. Rows beyond what one
// request may ask for stay as they were, with the page that comes after them
export const refreshRows = (
  list: MemberList | null,
  page: PaginatedResponse<FollowerReadSerializer>,
  key: string,
  search: string,
): MemberList => {
  const freshList = {count: page.count, key, next: page.next, rows: page.results, search};
  if (!list || list.key !== key || !page.next || list.rows.length <= page.results.length) return freshList;

  const freshIds = new Set(page.results.map(({id}) => id));
  const olderRows = list.rows.slice(page.results.length).filter(({id}) => !freshIds.has(id));

  return {...freshList, next: list.next, rows: [...page.results, ...olderRows]};
};

export const rememberList = (list: MemberList) => {
  // Setting a key again moves it to the end, which leaves the list that was opened longest ago in front
  rememberedLists.delete(list.key);
  rememberedLists.set(list.key, list);

  if (rememberedLists.size > MAX_REMEMBERED_LISTS) {
    rememberedLists.delete(rememberedLists.keys().next().value as string);
  }
};

export const setFollowedByViewer = (
  list: MemberList,
  type: FollowerType,
  userId: number,
  isFollowedByViewer: boolean,
): MemberList => {
  const config = LIST_CONFIGS[type];

  return {
    ...list,
    rows: list.rows.map((row) =>
      config.getMember(row).user.id === userId ? config.setFollowedByViewer(row, isFollowedByViewer) : row,
    ),
  };
};
