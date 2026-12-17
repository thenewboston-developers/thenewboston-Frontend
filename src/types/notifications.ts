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

type TribesPerson = Pick<UserReadSerializer, 'id' | 'username' | 'avatar'>;

// What every notification about a country tournament carries: the tournament, and the country it is about. That is
// the country of the player who is told, or the country a request to join is for.
interface TribesNoticePayload {
  tournament_id: number;
  tournament_title: string;
  tribe: {country_code: string; id: number; name: string};
}

// How a request to join stands. It is `pending` until it is answered or taken back.
export type TribesRequestStatus = 'accepted' | 'cancelled' | 'declined' | 'pending' | 'rejected' | 'withdrawn';

// The leader approved or rejected the player's application to join a country
export interface TribesApplicationAnsweredPayload extends TribesNoticePayload {
  application_id: number;
  leader: TribesPerson;
  notification_type: NotificationType.TRIBES_APPLICATION_ANSWERED;
  status: TribesRequestStatus;
}

// A player applied to join the country this player leads. The status follows the application.
export interface TribesApplicationReceivedPayload extends TribesNoticePayload {
  applicant: TribesPerson;
  application_id: number;
  notification_type: NotificationType.TRIBES_APPLICATION_RECEIVED;
  status: TribesRequestStatus;
}

export interface TribesAttackPayload extends TribesNoticePayload {
  attack_id: number;
  attacker: TribesNoticePayload['tribe'];
  defender: TribesNoticePayload['tribe'];
  lands_at: string;
  notification_type: NotificationType.TRIBES_ATTACK_INCOMING | NotificationType.TRIBES_ATTACK_LANDED;
  result?: {landed: number; stopped: number; wasted: number};
  sent: number;
  target_id: number;
  target_item: string;
  target_plot_id: number;
  weapons: {damage: number; id: number; item: string; plot_id: number}[];
}

export interface TribesBattleSoonPayload extends TribesNoticePayload {
  ends_at: string;
  notification_type: NotificationType.TRIBES_BATTLE_SOON | NotificationType.TRIBES_TOURNAMENT_ENDING;
}

// A job this player posted on the job board has everything it asked for. `account` says who the job was for: the
// player (`personal`) or their country (`tribe`). `finished_by` made the delivery that completed it.
export interface TribesContractCompletedPayload extends TribesNoticePayload {
  account: 'personal' | 'tribe';
  contract_id: number;
  finished_by: TribesPerson | null;
  notification_type: NotificationType.TRIBES_CONTRACT_COMPLETED;
  reward: number;
  title: string;
}

export interface TribesCountryHungryPayload extends TribesNoticePayload {
  notification_type: NotificationType.TRIBES_COUNTRY_HUNGRY;
}

export interface TribesElectionClosedPayload extends TribesNoticePayload {
  election_id: number;
  notification_type: NotificationType.TRIBES_ELECTION_CLOSED;
  outcome: 'most_votes' | 'no_votes' | 'tie' | 'vacant';
  winner: {id: number; username: string | null};
}

// A call to vote. `done` is set once the player has voted.
export interface TribesElectionOpenedPayload extends TribesNoticePayload {
  closes_at: string;
  done?: boolean;
  election_id: number;
  notification_type: NotificationType.TRIBES_ELECTION_OPENED;
}

export interface TribesFoodLowPayload extends TribesNoticePayload {
  // How long the meals last at the rate the citizens eat them
  hours: number;
  meals: number;
  notification_type: NotificationType.TRIBES_FOOD_LOW;
}

// The player's pack filled up, which ended their gathering early. Each gather kept what it had brought in. With the
// pack full, the gathers queued behind the first end as their turn comes, so one notice can tell of several.
export interface TribesGatherStoppedPayload extends TribesNoticePayload {
  // In the order they stopped
  gathers: {expected: number; gathered: number; item: string}[];
  notification_type: NotificationType.TRIBES_GATHER_STOPPED;
  // The stop left the player with no work queued
  queue_empty: boolean;
}

// The player this leader invited accepted or declined
export interface TribesInvitationAnsweredPayload extends TribesNoticePayload {
  application_id: number;
  invitee: TribesPerson;
  notification_type: NotificationType.TRIBES_INVITATION_ANSWERED;
  status: TribesRequestStatus;
}

// Pending invitations are free. Older notices may still include who would have paid.
export interface TribesInvitationReceivedPayload extends TribesNoticePayload {
  application_id: number;
  inviter: TribesPerson;
  notification_type: NotificationType.TRIBES_INVITATION_RECEIVED;
  payer?: 'inviter' | 'tribe';
  status: TribesRequestStatus;
}

// What a citizen has not read yet in one conversation: their country's chat (`from_tribe` is then their own country,
// `tribe`) or the letters another country sent theirs. There is one per conversation. A new message rewrites it, marks
// it unread and brings it back to the top, and reading the conversation marks it read.
export interface TribesNewMessagesPayload extends TribesNoticePayload {
  author: TribesPerson;
  author_count: number;
  // Who wrote what is unread, the latest first, at most three
  authors: TribesPerson[];
  first_unread_id: number;
  from_tribe: {country_code: string; id: number; name: string};
  // Pictures in the latest message, which may have no words
  image_count: number;
  message_id: number;
  message_preview: string;
  notification_type: NotificationType.TRIBES_NEW_MESSAGES;
  unread_count: number;
}

export interface TribesMemberRemovedPayload extends TribesNoticePayload {
  leader: TribesPerson;
  notification_type: NotificationType.TRIBES_MEMBER_REMOVED;
}

// The last of the player's queued work finished. `finished_by` is the citizen who paid to finish it early, and
// `done` is set once the player has queued work again.
// How a vote to replace a country's leader between elections ended. `candidate` is the citizen who was proposed.
export interface TribesOverthrowClosedPayload extends TribesNoticePayload {
  against: number;
  candidate: {id: number; username: string};
  in_favor: number;
  leader: {id: number; username: string};
  members: number;
  notification_type: NotificationType.TRIBES_OVERTHROW_CLOSED;
  overthrow_id: number;
  status: 'candidate_left' | 'expired' | 'passed' | 'rejected' | 'superseded';
}

// A call to vote on replacing a country's leader. `done` is set once the player has voted.
export interface TribesOverthrowOpenedPayload extends TribesNoticePayload {
  candidate: {id: number; username: string};
  closes_at: string;
  done?: boolean;
  leader: {id: number; username: string};
  notification_type: NotificationType.TRIBES_OVERTHROW_OPENED;
  overthrow_id: number;
  proposer: TribesPerson;
}

export interface TribesQueueEmptyPayload extends TribesNoticePayload {
  done?: boolean;
  finished_by: TribesPerson | null;
  last_job: {item: string; kind: string; quantity: number};
  notification_type: NotificationType.TRIBES_QUEUE_EMPTY;
}

export interface TribesTournamentFinishedPayload extends TribesNoticePayload {
  // The awards this citizen won or shares, by key. Left out for a citizen who won none.
  awards?: string[];
  countries: number;
  // How many countries finished level on this rank, this one included
  level: number;
  notification_type: NotificationType.TRIBES_TOURNAMENT_FINISHED;
  rank: number;
  score: number;
}

export type TribesNotificationPayload =
  | TribesApplicationAnsweredPayload
  | TribesApplicationReceivedPayload
  | TribesAttackPayload
  | TribesBattleSoonPayload
  | TribesContractCompletedPayload
  | TribesCountryHungryPayload
  | TribesElectionClosedPayload
  | TribesElectionOpenedPayload
  | TribesFoodLowPayload
  | TribesGatherStoppedPayload
  | TribesInvitationAnsweredPayload
  | TribesInvitationReceivedPayload
  | TribesMemberRemovedPayload
  | TribesNewMessagesPayload
  | TribesOverthrowClosedPayload
  | TribesOverthrowOpenedPayload
  | TribesQueueEmptyPayload
  | TribesTournamentFinishedPayload;

// Marketplace notifications name the bounty they are about. `actor` is null when the system or staff acted.
interface MarketplaceNoticePayload {
  actor: {avatar: string | null; id: number; username: string} | null;
  bounty: {id: number; reward: number; title: string};
}

export interface MarketplaceApplicationAcceptedPayload extends MarketplaceNoticePayload {
  notification_type: NotificationType.MARKETPLACE_APPLICATION_ACCEPTED;
  work_deadline: string;
}

export interface MarketplaceApplicationReceivedPayload extends MarketplaceNoticePayload {
  application_id: number;
  estimated_days: number;
  notification_type: NotificationType.MARKETPLACE_APPLICATION_RECEIVED;
}

export interface MarketplaceApplicationRejectedPayload extends MarketplaceNoticePayload {
  notification_type: NotificationType.MARKETPLACE_APPLICATION_REJECTED;
}

export interface MarketplaceAssignmentAbandonedPayload extends MarketplaceNoticePayload {
  notification_type: NotificationType.MARKETPLACE_ASSIGNMENT_ABANDONED;
  refunded_amount: number;
}

export interface MarketplaceBountyClosedPayload extends MarketplaceNoticePayload {
  notification_type: NotificationType.MARKETPLACE_BOUNTY_CLOSED;
  status: 'cancelled' | 'expired';
}

export interface MarketplaceBountyCompletedPayload extends MarketplaceNoticePayload {
  amount: number;
  notification_type: NotificationType.MARKETPLACE_BOUNTY_COMPLETED;
}

export interface MarketplaceBountyExpiredPayload extends MarketplaceNoticePayload {
  notification_type: NotificationType.MARKETPLACE_BOUNTY_EXPIRED;
  refunded_amount: number;
}

export interface MarketplaceDisputeOpenedPayload extends MarketplaceNoticePayload {
  notification_type: NotificationType.MARKETPLACE_DISPUTE_OPENED;
}

export interface MarketplaceDisputeResolvedPayload extends MarketplaceNoticePayload {
  amount: number;
  notification_type: NotificationType.MARKETPLACE_DISPUTE_RESOLVED;
  resolution: 'refund' | 'release';
}

export interface MarketplaceRevisionRequestedPayload extends MarketplaceNoticePayload {
  notification_type: NotificationType.MARKETPLACE_REVISION_REQUESTED;
}

export interface MarketplaceWorkSubmittedPayload extends MarketplaceNoticePayload {
  notification_type: NotificationType.MARKETPLACE_WORK_SUBMITTED;
  number: number;
}

export type MarketplaceNotificationPayload =
  | MarketplaceApplicationAcceptedPayload
  | MarketplaceApplicationReceivedPayload
  | MarketplaceApplicationRejectedPayload
  | MarketplaceAssignmentAbandonedPayload
  | MarketplaceBountyClosedPayload
  | MarketplaceBountyCompletedPayload
  | MarketplaceBountyExpiredPayload
  | MarketplaceDisputeOpenedPayload
  | MarketplaceDisputeResolvedPayload
  | MarketplaceRevisionRequestedPayload
  | MarketplaceWorkSubmittedPayload;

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
  | MarketplaceNotificationPayload
  | PostCoinTransferPayload
  | PostCommentPayload
  | PostLikePayload
  | PostMentionPayload
  | ProfileFollowPayload
  | ReversiChallengePayload
  | TribesMentionPayload
  | TribesNotificationPayload;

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
