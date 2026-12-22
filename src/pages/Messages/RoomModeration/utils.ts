import {Room, RoomModerationAction, RoomReportReason} from 'types/rooms';

interface Duration {
  label: string;
  // In seconds. Without one a ban lasts until a moderator lifts it.
  value: number | null;
}

const DAY = 86400;

export const MUTE_DURATIONS: Duration[] = [
  {label: '1 hour', value: 3600},
  {label: '24 hours', value: DAY},
  {label: '7 days', value: 7 * DAY},
];

export const BAN_DURATIONS: Duration[] = [...MUTE_DURATIONS.slice(1), {label: 'Until lifted', value: null}];

export const REPORT_REASONS: {label: string; value: RoomReportReason}[] = [
  {label: 'Spam', value: 'spam'},
  {label: 'Harassment', value: 'harassment'},
  {label: 'Inappropriate', value: 'inappropriate'},
  {label: 'Something else', value: 'other'},
];

const RANKS = {member: 0, moderator: 1, owner: 2, staff: 3};

export const OWNER_RANK = RANKS.owner;

const getName = (user: {username: string} | null): string => user?.username ?? 'a deleted user';

/** What a moderator did, as one line of the record of a channel. */
export const describeAction = ({kind, moderator, target}: RoomModerationAction): string => {
  const who = getName(target);
  const what = {
    add_moderator: `made ${who} a moderator`,
    ban: `banned ${who}`,
    delete_comment: `deleted a comment of ${who}`,
    delete_message: `deleted a message of ${who}`,
    dismiss_reports: `dismissed the reports of a message of ${who}`,
    mute: `muted ${who}`,
    remove_moderator: `removed ${who} as a moderator`,
    unban: `lifted the ban of ${who}`,
    unmute: `unmuted ${who}`,
  }[kind];
  return `${getName(moderator)} ${what ?? kind}`;
};

/**
 * How much say a user has in a room. Whoever has more of it than another can moderate them. The staff of the site
 * has the most, but only the API knows who that is, so it has the last word on what a moderator can do.
 */
export const getMemberRank = (room: Room, userId: number): number => {
  if (room.owner === userId) return RANKS.owner;
  return room.moderators?.some(({id, role}) => id === userId && role === 'moderator') ? RANKS.moderator : RANKS.member;
};

/** Until when a mute or a ban lasts, to be read after "muted" or "banned". */
export const getRestrictionEnd = (expiresDate: string | null): string => {
  if (!expiresDate) return 'until a moderator lifts it';
  const end = new Date(expiresDate).toLocaleString(undefined, {
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
  });
  return `until ${end}`;
};

/** What a member is to a channel, as it is said next to their name. */
export const getRoleBadge = (room: Room, userId: number): string | undefined => {
  if (room.kind !== 'channel') return undefined;
  const rank = getMemberRank(room, userId);
  if (rank === RANKS.owner) return 'Owner';
  return rank === RANKS.moderator ? 'Mod' : undefined;
};

/** How much say the reader has in a room. Whoever is muted moderates nothing while it lasts. */
export const getViewerRank = (room: Room): number => {
  if (room.restriction) return RANKS.member;
  if (room.kind !== 'channel') return room.viewer_role === 'owner' ? RANKS.owner : RANKS.member;
  return RANKS[room.viewer_role ?? 'member'];
};
