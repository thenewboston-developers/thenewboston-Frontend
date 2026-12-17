import {NotificationType} from 'enums';
import {Notification} from 'types';
import {NotificationPayload} from 'types/notifications';
import {getBountyPath, getPostDetailPath} from 'utils/urls';

const MATCH_PATHS: {[type: string]: string} = {
  [NotificationType.BACKGAMMON_CHALLENGE]: '/backgammon/matches',
  [NotificationType.BATTLESHIP_CHALLENGE]: '/shoal-survey/matches',
  [NotificationType.CHECKERS_CHALLENGE]: '/checkers/matches',
  [NotificationType.DOTS_AND_BOXES_CHALLENGE]: '/dots-and-boxes/matches',
  [NotificationType.HEX_CHALLENGE]: '/hex/matches',
  [NotificationType.MANCALA_CHALLENGE]: '/mancala/matches',
  [NotificationType.REVERSI_CHALLENGE]: '/reversi/matches',
};

// The section of a Tribes tournament where the player can act on what they were told
const getTribesPath = (tournamentId: number, section: string) => `/tribes/tournaments/${tournamentId}/${section}`;

/**
 * Returns the address that opens a Tribes conversation at what the player has not read in it: the tournament
 * overview, brought down to its messages, with the conversation open. `fromTribeId` is the country that writes in it,
 * the player's own for their country's chat. With `reply`, the box to answer in is ready to type in.
 */
export const getTribesConversationPath = (tournamentId: number, fromTribeId: number, reply = false) =>
  `${getTribesPath(tournamentId, 'messages')}?conversation=${fromTribeId}${reply ? '&reply=1' : ''}`;

/**
 * Returns the path a notification opens: the comment on its post, the match, the profile and so on.
 */
export const getNotificationPath = (payload: NotificationPayload): string | null => {
  switch (payload.notification_type) {
    case NotificationType.BACKGAMMON_CHALLENGE:
    case NotificationType.BATTLESHIP_CHALLENGE:
    case NotificationType.CHECKERS_CHALLENGE:
    case NotificationType.DOTS_AND_BOXES_CHALLENGE:
    case NotificationType.HEX_CHALLENGE:
    case NotificationType.MANCALA_CHALLENGE:
    case NotificationType.REVERSI_CHALLENGE:
      return `${MATCH_PATHS[payload.notification_type]}/${payload.match_id}`;
    case NotificationType.COMMENT_MENTION:
      return getPostDetailPath(payload.post_id, payload.comment_id ?? payload.comment?.id);
    case NotificationType.CONNECT_FIVE_CHALLENGE:
      return payload.challenge_id ? `/connect-five/challenges/${payload.challenge_id}` : '/connect-five/home';
    case NotificationType.EXCHANGE_ORDER_FILLED:
      return '/exchange/orders';
    case NotificationType.MARKETPLACE_APPLICATION_ACCEPTED:
    case NotificationType.MARKETPLACE_APPLICATION_RECEIVED:
    case NotificationType.MARKETPLACE_APPLICATION_REJECTED:
    case NotificationType.MARKETPLACE_ASSIGNMENT_ABANDONED:
    case NotificationType.MARKETPLACE_BOUNTY_CLOSED:
    case NotificationType.MARKETPLACE_BOUNTY_COMPLETED:
    case NotificationType.MARKETPLACE_BOUNTY_EXPIRED:
    case NotificationType.MARKETPLACE_DISPUTE_OPENED:
    case NotificationType.MARKETPLACE_DISPUTE_RESOLVED:
    case NotificationType.MARKETPLACE_REVISION_REQUESTED:
    case NotificationType.MARKETPLACE_WORK_SUBMITTED:
      return getBountyPath(payload.bounty.id);
    case NotificationType.POST_COMMENT:
      return getPostDetailPath(payload.post_id, typeof payload.comment === 'object' ? payload.comment?.id : null);
    case NotificationType.POST_COIN_TRANSFER:
    case NotificationType.POST_LIKE:
    case NotificationType.POST_MENTION:
      return getPostDetailPath(payload.post_id);
    case NotificationType.PROFILE_FOLLOW:
      return `/profile/${payload.follower.id}`;
    case NotificationType.TRIBES_APPLICATION_ANSWERED:
      // An approved applicant lands in their new country, a rejected one where they can apply elsewhere
      return getTribesPath(payload.tournament_id, payload.status === 'accepted' ? 'home' : 'rosters');
    case NotificationType.TRIBES_APPLICATION_RECEIVED:
    case NotificationType.TRIBES_ELECTION_CLOSED:
    case NotificationType.TRIBES_ELECTION_OPENED:
    case NotificationType.TRIBES_INVITATION_ANSWERED:
    case NotificationType.TRIBES_OVERTHROW_CLOSED:
    case NotificationType.TRIBES_OVERTHROW_OPENED:
      // A country votes and answers requests to join at its town hall. The game opens it, or the Countries page
      // where none stands.
      return getTribesPath(payload.tournament_id, 'town-hall');
    case NotificationType.TRIBES_INVITATION_RECEIVED:
    case NotificationType.TRIBES_MEMBER_REMOVED:
      return getTribesPath(payload.tournament_id, 'rosters');
    case NotificationType.TRIBES_ATTACK_INCOMING:
      return `${getTribesPath(payload.tournament_id, 'world')}?plot=${payload.target_plot_id}`;
    case NotificationType.TRIBES_ATTACK_LANDED:
      return getTribesPath(payload.tournament_id, 'history');
    case NotificationType.TRIBES_TOURNAMENT_ENDING:
    case NotificationType.TRIBES_BATTLE_SOON:
      // The last day opens the military; finished tournaments open their standings.
      return getTribesPath(
        payload.tournament_id,
        new Date(payload.ends_at).getTime() > Date.now() ? 'military' : 'home',
      );
    case NotificationType.TRIBES_CONTRACT_COMPLETED:
      return `${getTribesPath(payload.tournament_id, 'jobs')}?job=${payload.contract_id}`;
    case NotificationType.TRIBES_COUNTRY_HUNGRY:
    case NotificationType.TRIBES_FOOD_LOW:
    case NotificationType.TRIBES_QUEUE_EMPTY:
      return getTribesPath(payload.tournament_id, 'work');
    case NotificationType.TRIBES_GATHER_STOPPED:
      // Inventory shows the pack alongside the country's stores, where room can be made
      return getTribesPath(payload.tournament_id, 'inventory');
    case NotificationType.TRIBES_MENTION:
      return `${getTribesPath(payload.tournament_id, 'home')}?message=${payload.message_id}`;
    case NotificationType.TRIBES_NEW_MESSAGES:
      return getTribesConversationPath(payload.tournament_id, payload.from_tribe.id);
    case NotificationType.TRIBES_TOURNAMENT_FINISHED:
      return getTribesPath(payload.tournament_id, 'home');
    default:
      return null;
  }
};

/**
 * Returns the count of unread notifications.
 */
export const getUnreadNotificationsCount = (notifications: Notification[]) => {
  return notifications?.filter((notification) => !notification.is_read).length || 0;
};
