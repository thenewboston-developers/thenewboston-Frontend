import {CurrencyTinySerializer, UserReadSerializer} from 'types';
import {ConversationUser} from 'types/directMessages';
import {PostImage, PostReaction, TipAmount} from 'types/posts';

// Whoever keeps a channel in order: its owner and the moderators the owner appointed
export interface RoomModerator extends ConversationUser {
  role: 'moderator' | 'owner';
}

export type RoomReportReason = 'harassment' | 'inappropriate' | 'other' | 'spam';

// What keeps a user from writing in a channel (mute) or from being in it (ban)
export interface RoomRestriction {
  // Without one it lasts until a moderator lifts it
  expires_date: string | null;
  kind: 'ban' | 'mute';
  reason: string;
}

export interface Room {
  avatar?: string | null;
  description?: string;
  has_unread: boolean;
  id: number;
  is_member: boolean;
  kind: 'channel' | 'group';
  member_count: number;
  // Only the detail of a private group includes the roster.
  members?: ConversationUser[];
  // Only the detail of a channel says who moderates it, and what holds the reader back in it.
  moderators?: RoomModerator[];
  name: string;
  // Reported messages that wait for an answer. Only moderators are told.
  open_report_count?: number;
  owner: number | null;
  restriction?: RoomRestriction | null;
  // What the reader is to the room. The staff of the site moderates every channel.
  viewer_role?: 'member' | 'moderator' | 'owner' | 'staff' | null;
}

export type RoomShortcut = Pick<Room, 'avatar' | 'has_unread' | 'id' | 'kind' | 'name'>;

export interface RoomMessage {
  client_id: string | null;
  comments?: RoomComment[];
  content: string;
  created_date: string;
  edited_date: string | null;
  id: number;
  images?: PostImage[];
  is_liked?: boolean;
  like_count?: number;
  reactions?: PostReaction[];
  sender: ConversationUser;
  tip_amounts?: TipAmount[];
}

export interface RoomComment {
  client_id?: string | null;
  content: string;
  created_date: string;
  edited_date: string | null;
  id: number;
  mentioned_users?: UserReadSerializer[];
  modified_date?: string;
  price_amount?: number | null;
  price_currency?: CurrencyTinySerializer | null;
  sender: UserReadSerializer;
}

export interface RoomModerationAction {
  created_date: string;
  // The reason that was given, or the start of the message that was deleted
  detail: string;
  id: number;
  kind:
    | 'add_moderator'
    | 'ban'
    | 'delete_comment'
    | 'delete_message'
    | 'dismiss_reports'
    | 'mute'
    | 'remove_moderator'
    | 'unban'
    | 'unmute';
  moderator: ConversationUser | null;
  target: ConversationUser | null;
}

export interface RoomReport {
  created_date: string;
  details: string;
  reason: RoomReportReason;
  reporter: ConversationUser | null;
}

/** What the moderators of a channel have to look at: reports, who is muted or banned, and what was done lately. */
export interface RoomModeration {
  log: RoomModerationAction[];
  reports: {message: RoomMessage; reports: RoomReport[]}[];
  restrictions: (RoomRestriction & {
    created_by: ConversationUser | null;
    created_date: string;
    user: ConversationUser;
  })[];
}
