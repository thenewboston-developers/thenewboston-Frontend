import {NotificationType} from 'enums';
import {CommentReadSerializer} from 'types/api/comments';
import {CurrencyTinySerializer} from 'types/api/tradeHistory';
import {UserReadSerializer} from 'types/api/users';
import {ConnectFiveChallenge} from 'types/connectFive';
import {CreatedModified} from 'types/createdModified';
import {Dict} from 'types/generic';
import {PaginatedResponse, Pagination} from 'types/pagination';

export interface CheckersChallengePayload {
  challenger: Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;
  match_id: number;
  notification_type: NotificationType.CHECKERS_CHALLENGE;
  stake_amount: number;
  time_limit_seconds: number;
}

export interface BattleshipChallengePayload {
  challenger: Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;
  match_id: number;
  notification_type: NotificationType.BATTLESHIP_CHALLENGE;
  stake_amount: number;
  time_limit_seconds: number;
}

export interface BackgammonChallengePayload {
  challenger: Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;
  match_id: number;
  notification_type: NotificationType.BACKGAMMON_CHALLENGE;
  stake_amount: number;
  target_score: number;
  time_limit_seconds: number;
}

export interface ExchangeOrderFilledPayload {
  notification_type: NotificationType.EXCHANGE_ORDER_FILLED;
  order_id: string;
  side: number;
  price: number;
  primary_currency: CurrencyTinySerializer;
  quantity: number;
  secondary_currency: CurrencyTinySerializer;
}

export interface HexChallengePayload {
  board_size: number;
  challenger: Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;
  match_id: number;
  notification_type: NotificationType.HEX_CHALLENGE;
  stake_amount: number;
  time_limit_seconds: number;
}

export interface MancalaChallengePayload {
  challenger: Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;
  match_id: number;
  notification_type: NotificationType.MANCALA_CHALLENGE;
  stake_amount: number;
  time_limit_seconds: number;
}

export interface PostCoinTransferPayload {
  content: string;
  notification_type: NotificationType.POST_COIN_TRANSFER;
  owner: UserReadSerializer;
  post_created: string;
  post_id: number;
  post_image_thumbnail?: string | null;
  post_preview: string;
  price_amount: number;
  price_currency_id: string;
  price_currency_ticker: string;
}

export interface CommentMentionPayload {
  comment: CommentReadSerializer;
  comment_id: number;
  comment_preview: string;
  mentioner: UserReadSerializer;
  notification_type: NotificationType.COMMENT_MENTION;
  post_created: string;
  post_id: number;
  post_image_thumbnail?: string | null;
  // Missing only from notifications that predate it and whose post was deleted before it was filled in
  post_owner?: Pick<UserReadSerializer, 'id' | 'username'>;
  post_preview: string;
}

export interface ConnectFiveChallengePayload {
  challenger: UserReadSerializer;
  challenge?: ConnectFiveChallenge;
  challenge_id: number;
  expires_at: string;
  max_spend_amount: number;
  notification_type: NotificationType.CONNECT_FIVE_CHALLENGE;
  stake_amount: number;
  time_limit_seconds: number;
}

// Notifications created before January 2026 hold only the text of the comment, and the ones created before July 2025
// have no previews
export interface PostCommentPayload {
  comment: CommentReadSerializer | string;
  comment_preview?: string;
  commenter: UserReadSerializer;
  notification_type: NotificationType.POST_COMMENT;
  post_created?: string;
  post_id: number;
  post_image_thumbnail?: string | null;
  post_preview?: string;
}

export interface PostLikePayload {
  liker: UserReadSerializer;
  notification_type: NotificationType.POST_LIKE;
  post_created?: string;
  post_id: number;
  post_image_thumbnail?: string | null;
  post_preview?: string;
}

export interface PostMentionPayload {
  mentioner: UserReadSerializer;
  notification_type: NotificationType.POST_MENTION;
  post_created: string;
  post_id: number;
  post_image_thumbnail?: string | null;
  post_preview: string;
}

export interface ProfileFollowPayload {
  notification_type: NotificationType.PROFILE_FOLLOW;
  follower: UserReadSerializer;
}

export interface ReversiChallengePayload {
  challenger: Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;
  match_id: number;
  notification_type: NotificationType.REVERSI_CHALLENGE;
  stake_amount: number;
  time_limit_seconds: number;
}

export interface DotsAndBoxesChallengePayload {
  board_size: number;
  challenger: Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;
  match_id: number;
  notification_type: NotificationType.DOTS_AND_BOXES_CHALLENGE;
  stake_amount: number;
  time_limit_seconds: number;
}

// A player was tagged in a Tribes conversation: the chat of their own tribe (both tribes are then the same) or a
// letter between two tribes. A tribe that was removed since has no id.
export interface TribesMentionPayload {
  from_tribe: {id: number | null; name: string};
  mentioner: Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;
  message_id: number;
  message_preview: string;
  notification_type: NotificationType.TRIBES_MENTION;
  to_tribe: {id: number | null; name: string};
  tournament_id: number;
  tournament_title: string;
}

export type NotificationPayload =
  | BackgammonChallengePayload
  | BattleshipChallengePayload
  | CheckersChallengePayload
  | CommentMentionPayload
  | ConnectFiveChallengePayload
  | DotsAndBoxesChallengePayload
  | ExchangeOrderFilledPayload
  | HexChallengePayload
  | MancalaChallengePayload
  | PostCoinTransferPayload
  | PostCommentPayload
  | PostLikePayload
  | PostMentionPayload
  | ProfileFollowPayload
  | ReversiChallengePayload
  | TribesMentionPayload;

export interface Notification extends CreatedModified {
  id: number;
  is_read: boolean;
  owner: number;
  payload: NotificationPayload;
}

export type Notifications = Dict<Notification>;

export interface NotificationsState extends Pagination {
  notifications: Notifications;
  totalUnreadCount: number;
}

export interface NotificationPaginatedResponse extends PaginatedResponse<Notification> {
  unread_count: number;
}
