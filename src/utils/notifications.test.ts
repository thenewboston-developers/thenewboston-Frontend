import {NotificationType} from 'enums';
import {NotificationPayload} from 'types/notifications';
import {getNotificationPath, getTribesConversationPath} from 'utils/notifications';
import {getPostDetailPath} from 'utils/urls';

const user = {avatar: null, id: 7, username: 'demo_maya'};

const path = (payload: object) => getNotificationPath(payload as NotificationPayload);

describe('getNotificationPath', () => {
  it('opens the comment of a comment notification on its post', () => {
    expect(
      path({comment: {id: 12}, commenter: user, notification_type: NotificationType.POST_COMMENT, post_id: 4}),
    ).toBe('/posts/4?comment=12');
    expect(
      path({
        comment: {id: 13},
        comment_id: 13,
        mentioner: user,
        notification_type: NotificationType.COMMENT_MENTION,
        post_id: 4,
      }),
    ).toBe('/posts/4?comment=13');
  });

  it('opens only the post when an older comment notification holds just the text of the comment', () => {
    expect(path({comment: 'Nice', commenter: user, notification_type: NotificationType.POST_COMMENT, post_id: 4})).toBe(
      '/posts/4',
    );
  });

  it('opens the post of likes, mentions in posts and coins sent with a post', () => {
    expect(path({liker: user, notification_type: NotificationType.POST_LIKE, post_id: 5})).toBe('/posts/5');
    expect(path({mentioner: user, notification_type: NotificationType.POST_MENTION, post_id: 6})).toBe('/posts/6');
    expect(path({notification_type: NotificationType.POST_COIN_TRANSFER, owner: user, post_id: 8})).toBe('/posts/8');
  });

  it('opens the bounty of every marketplace notification', () => {
    const bounty = {id: 31, reward: 250, title: 'Fix the login form'};
    [
      NotificationType.MARKETPLACE_APPLICATION_ACCEPTED,
      NotificationType.MARKETPLACE_APPLICATION_RECEIVED,
      NotificationType.MARKETPLACE_APPLICATION_REJECTED,
      NotificationType.MARKETPLACE_ASSIGNMENT_ABANDONED,
      NotificationType.MARKETPLACE_BOUNTY_CLOSED,
      NotificationType.MARKETPLACE_BOUNTY_COMPLETED,
      NotificationType.MARKETPLACE_BOUNTY_EXPIRED,
      NotificationType.MARKETPLACE_DISPUTE_OPENED,
      NotificationType.MARKETPLACE_DISPUTE_RESOLVED,
      NotificationType.MARKETPLACE_REVISION_REQUESTED,
      NotificationType.MARKETPLACE_WORK_SUBMITTED,
    ].forEach((notificationType) => {
      expect(path({actor: user, bounty, notification_type: notificationType})).toBe('/marketplace/bounties/31');
    });
  });

  it('opens the profile of a new follower', () => {
    expect(path({follower: user, notification_type: NotificationType.PROFILE_FOLLOW})).toBe('/profile/7');
  });

  it('opens the match or challenge of a game challenge', () => {
    expect(path({match_id: 3, notification_type: NotificationType.DOTS_AND_BOXES_CHALLENGE})).toBe(
      '/dots-and-boxes/matches/3',
    );
    expect(path({match_id: 42, notification_type: NotificationType.BATTLESHIP_CHALLENGE})).toBe(
      '/shoal-survey/matches/42',
    );
    expect(path({match_id: 9, notification_type: NotificationType.REVERSI_CHALLENGE})).toBe('/reversi/matches/9');
    expect(path({challenge_id: 21, notification_type: NotificationType.CONNECT_FIVE_CHALLENGE})).toBe(
      '/connect-five/challenges/21',
    );
    expect(path({notification_type: NotificationType.CONNECT_FIVE_CHALLENGE})).toBe('/connect-five/home');
  });

  it('opens the tournament at the message a player was tagged in', () => {
    expect(path({message_id: 110, notification_type: NotificationType.TRIBES_MENTION, tournament_id: 2})).toBe(
      '/tribes/tournaments/2/home?message=110',
    );
  });

  it('opens the tournament at the conversation that has new messages', () => {
    const newMessages = (fromTribeId: number) =>
      path({from_tribe: {id: fromTribeId}, notification_type: NotificationType.TRIBES_NEW_MESSAGES, tournament_id: 2});

    expect(newMessages(1)).toBe('/tribes/tournaments/2/messages?conversation=1');
    expect(newMessages(5)).toBe('/tribes/tournaments/2/messages?conversation=5');
    expect(getTribesConversationPath(2, 5, true)).toBe('/tribes/tournaments/2/messages?conversation=5&reply=1');
  });

  it('opens the section of a tournament where the player can act on the news', () => {
    const tribes = (type: NotificationType, details: object = {}) =>
      path({notification_type: type, tournament_id: 2, ...details})!.replace('/tribes/tournaments/2/', '');
    const soon = new Date(Date.now() + 3600000).toISOString();
    const past = new Date(Date.now() - 3600000).toISOString();

    expect(tribes(NotificationType.TRIBES_APPLICATION_RECEIVED)).toBe('town-hall');
    expect(tribes(NotificationType.TRIBES_APPLICATION_ANSWERED, {status: 'accepted'})).toBe('home');
    expect(tribes(NotificationType.TRIBES_APPLICATION_ANSWERED, {status: 'rejected'})).toBe('rosters');
    expect(tribes(NotificationType.TRIBES_INVITATION_RECEIVED)).toBe('rosters');
    expect(tribes(NotificationType.TRIBES_INVITATION_ANSWERED)).toBe('town-hall');
    expect(tribes(NotificationType.TRIBES_MEMBER_REMOVED)).toBe('rosters');
    expect(tribes(NotificationType.TRIBES_ELECTION_OPENED)).toBe('town-hall');
    expect(tribes(NotificationType.TRIBES_ELECTION_CLOSED)).toBe('town-hall');
    expect(tribes(NotificationType.TRIBES_OVERTHROW_OPENED)).toBe('town-hall');
    expect(tribes(NotificationType.TRIBES_OVERTHROW_CLOSED)).toBe('town-hall');
    expect(tribes(NotificationType.TRIBES_QUEUE_EMPTY)).toBe('work');
    expect(tribes(NotificationType.TRIBES_FOOD_LOW)).toBe('work');
    expect(tribes(NotificationType.TRIBES_COUNTRY_HUNGRY)).toBe('work');
    expect(tribes(NotificationType.TRIBES_GATHER_STOPPED)).toBe('inventory');
    expect(tribes(NotificationType.TRIBES_CONTRACT_COMPLETED, {contract_id: 12})).toBe('jobs?job=12');
    expect(tribes(NotificationType.TRIBES_BATTLE_SOON, {ends_at: soon})).toBe('military');
    expect(tribes(NotificationType.TRIBES_BATTLE_SOON, {ends_at: past})).toBe('home');
    expect(tribes(NotificationType.TRIBES_TOURNAMENT_FINISHED)).toBe('home');
    expect(tribes(NotificationType.TRIBES_TOURNAMENT_ENDING, {ends_at: soon})).toBe('military');
    expect(tribes(NotificationType.TRIBES_ATTACK_INCOMING, {target_plot_id: 9})).toBe('world?plot=9');
    expect(tribes(NotificationType.TRIBES_ATTACK_LANDED)).toBe('history');
  });

  it('opens the orders of a filled exchange order and nothing for unknown types', () => {
    expect(path({notification_type: NotificationType.EXCHANGE_ORDER_FILLED})).toBe('/exchange/orders');
    expect(path({notification_type: 'SOMETHING_NEW'})).toBeNull();
  });
});

describe('getPostDetailPath', () => {
  it('names the comment to highlight only when there is one', () => {
    expect(getPostDetailPath(4, 12)).toBe('/posts/4?comment=12');
    expect(getPostDetailPath(4)).toBe('/posts/4');
    expect(getPostDetailPath(4, null)).toBe('/posts/4');
  });
});
