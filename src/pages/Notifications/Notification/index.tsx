import {ReactNode, useId} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {
  mdiAccountPlus,
  mdiAt,
  mdiCheck,
  mdiChevronRight,
  mdiCommentText,
  mdiEmoticonHappy,
  mdiGamepadVariant,
  mdiHandCoin,
  mdiHeart,
  mdiSwapHorizontal,
} from '@mdi/js';
import MdiIcon from '@mdi/react';

import Avatar from 'components/Avatar';
import CurrencyLogo from 'components/CurrencyLogo';
import {updateNotification} from 'dispatchers/notifications';
import {ExchangeOrderSide, NotificationType} from 'enums';
import {findGame} from 'pages/Games/catalog';
import {getSelf} from 'selectors/state';
import {AppDispatch, CommentReadSerializer, CurrencyTinySerializer, Notification as TNotification, SFC} from 'types';
import {NotificationPayload} from 'types/notifications';
import {getTimeAgo, longDate} from 'utils/dates';
import {getNotificationPath} from 'utils/notifications';
import {splitMentions} from 'utils/strings';
import {displayErrorToast} from 'utils/toasts';

import * as S from './Styles';
import {getTribesView} from './tribes';
import {NotificationView} from './types';

interface CommentSnapshot {
  content: string;
  mentionedUsernames?: string[];
  tip: {amount: number; currency: CurrencyTinySerializer} | null;
}

export interface NotificationProps {
  notification: TNotification;
}

interface PostPreview {
  // Names the post when it is the context of what happened rather than what happened
  label?: string;
  preview?: string;
  thumbnail?: string | null;
}

const CHALLENGE_GAME_NAMES: {[type: string]: string} = {
  [NotificationType.BACKGAMMON_CHALLENGE]: 'Backgammon',
  [NotificationType.BATTLESHIP_CHALLENGE]: 'Shoal Survey',
  [NotificationType.CHECKERS_CHALLENGE]: 'Checkers',
  [NotificationType.CHESS_CHALLENGE]: 'Chess',
  [NotificationType.CONNECT_FIVE_CHALLENGE]: 'Connect Five',
  [NotificationType.DOTS_AND_BOXES_CHALLENGE]: 'Dots and Boxes',
  [NotificationType.HEX_CHALLENGE]: 'Hex',
  [NotificationType.MANCALA_CHALLENGE]: 'Mancala',
  [NotificationType.REVERSI_CHALLENGE]: 'Reversi',
};

const formatMinutesPerPlayer = (seconds: number) => `${Math.round(seconds / 60)} min per player`;

const formatStake = (stakeAmount: number) => (stakeAmount ? `Stake ${stakeAmount.toLocaleString()} TNB` : 'Free match');

const getChallengeDetails = (payload: NotificationPayload): string[] => {
  switch (payload.notification_type) {
    case NotificationType.BACKGAMMON_CHALLENGE:
      return [
        formatStake(payload.stake_amount),
        `First to ${payload.target_score} ${payload.target_score === 1 ? 'point' : 'points'}`,
        formatMinutesPerPlayer(payload.time_limit_seconds),
      ];
    case NotificationType.CONNECT_FIVE_CHALLENGE:
      return [
        formatStake(payload.stake_amount),
        ...(payload.max_spend_amount ? [`Max spend ${payload.max_spend_amount.toLocaleString()} TNB`] : []),
        formatMinutesPerPlayer(payload.time_limit_seconds),
      ];
    case NotificationType.DOTS_AND_BOXES_CHALLENGE:
    case NotificationType.HEX_CHALLENGE:
      return [
        formatStake(payload.stake_amount),
        `${payload.board_size} × ${payload.board_size} board`,
        formatMinutesPerPlayer(payload.time_limit_seconds),
      ];
    case NotificationType.BATTLESHIP_CHALLENGE:
    case NotificationType.CHECKERS_CHALLENGE:
    case NotificationType.CHESS_CHALLENGE:
    case NotificationType.MANCALA_CHALLENGE:
    case NotificationType.REVERSI_CHALLENGE:
      return [formatStake(payload.stake_amount), formatMinutesPerPlayer(payload.time_limit_seconds)];
    default:
      return [];
  }
};

// Notifications created before January 2026 hold only the text of the comment, the oldest ones not even that
const getCommentSnapshot = (comment: CommentReadSerializer | string | undefined, preview?: string): CommentSnapshot => {
  if (comment && typeof comment === 'object') {
    const {content, mentioned_users, price_amount, price_currency} = comment;
    return {
      content,
      mentionedUsernames: mentioned_users?.map(({username}) => username),
      tip: price_amount && price_currency ? {amount: price_amount, currency: price_currency} : null,
    };
  }

  return {content: typeof comment === 'string' ? comment : preview || '', tip: null};
};

const Notification: SFC<NotificationProps> = ({className, notification}) => {
  const asideId = useId();
  const dispatch = useDispatch<AppDispatch>();
  const self = useSelector(getSelf);
  const summaryId = useId();
  const {created_date, id, is_read, payload} = notification;
  const path = getNotificationPath(payload);

  const getView = (): NotificationView | null => {
    switch (payload.notification_type) {
      case NotificationType.BACKGAMMON_CHALLENGE:
      case NotificationType.BATTLESHIP_CHALLENGE:
      case NotificationType.CHECKERS_CHALLENGE:
      case NotificationType.CHESS_CHALLENGE:
      case NotificationType.CONNECT_FIVE_CHALLENGE:
      case NotificationType.DOTS_AND_BOXES_CHALLENGE:
      case NotificationType.HEX_CHALLENGE:
      case NotificationType.MANCALA_CHALLENGE:
      case NotificationType.REVERSI_CHALLENGE:
        return {
          actor: payload.challenger,
          badge: {icon: mdiGamepadVariant, kind: 'neutral'},
          body: renderDetails(getChallengeDetails(payload)),
          summary: `challenged you to ${CHALLENGE_GAME_NAMES[payload.notification_type]}`,
        };
      case NotificationType.CHAT_ROOM_ACTIVITY: {
        const {activity, actor, emoji, preview, room_name} = payload;
        const isComment = activity === 'comment' || activity === 'mention';
        const summaries = {
          comment: `commented on your post in #${room_name}`,
          like: `liked your post in #${room_name}`,
          mention: `mentioned you in #${room_name}`,
          reaction: `reacted ${emoji ?? ''} to your post in #${room_name}`,
        };
        const badges: Record<typeof activity, NotificationView['badge']> = {
          comment: {icon: mdiCommentText, kind: 'comment'},
          like: {icon: mdiHeart, kind: 'like'},
          mention: {icon: mdiAt, kind: 'mention'},
          reaction: {icon: mdiEmoticonHappy, kind: 'like'},
        };

        return {
          action: {text: payload.comment_id ? 'Open comment' : 'Open post'},
          actor,
          badge: badges[activity],
          body: isComment
            ? renderComment({content: preview, tip: null}, false)
            : renderPost({label: 'Your post', preview}),
          summary: summaries[activity],
        };
      }
      case NotificationType.COMMENT_MENTION: {
        const {comment, comment_preview, mentioner, post_image_thumbnail, post_owner, post_preview} = payload;
        const postIsOwn = !!post_owner && post_owner.id === self.id;
        let postLabel = 'Post';
        if (postIsOwn) postLabel = 'Your post';
        else if (post_owner) postLabel = `${post_owner.username}'s post`;

        return {
          actor: mentioner,
          badge: {icon: mdiAt, kind: 'mention'},
          body: (
            <>
              {renderComment(getCommentSnapshot(comment, comment_preview), postIsOwn)}
              {renderPost({label: postLabel, preview: post_preview, thumbnail: post_image_thumbnail})}
            </>
          ),
          summary: 'mentioned you in a comment',
        };
      }
      case NotificationType.EXCHANGE_ORDER_FILLED: {
        const {primary_currency, price, quantity, secondary_currency, side} = payload;
        const isBuy = side === ExchangeOrderSide.BUY;
        const received = isBuy ? quantity : quantity * price;
        const receivedTicker = isBuy ? primary_currency.ticker : secondary_currency.ticker;

        return {
          badge: {icon: mdiSwapHorizontal, kind: 'neutral'},
          body: (
            <S.Secondary>
              You received {received.toLocaleString()} {receivedTicker}
            </S.Secondary>
          ),
          leading: <CurrencyLogo logo={primary_currency.logo} width="44px" />,
          summary: `Your order to ${isBuy ? 'buy' : 'sell'} ${quantity.toLocaleString()} ${
            primary_currency.ticker
          } was filled`,
        };
      }
      case NotificationType.GAME_INVITE_ACCEPTED:
        return {
          action: {isPrimary: true, text: 'Open match'},
          actor: payload.opponent,
          badge: {icon: mdiGamepadVariant, kind: 'neutral'},
          summary: `accepted your ${findGame(payload.game)?.name ?? 'game'} invitation`,
        };
      case NotificationType.POST_COIN_TRANSFER: {
        const {owner, post_image_thumbnail, post_preview, price_amount, price_currency_ticker} = payload;

        return {
          actor: owner,
          badge: {icon: mdiHandCoin, kind: 'money'},
          body: renderPost({preview: post_preview, thumbnail: post_image_thumbnail}),
          summary: (
            <>
              sent you{' '}
              <strong>
                {price_amount.toLocaleString()} {price_currency_ticker}
              </strong>{' '}
              with a post
            </>
          ),
        };
      }
      case NotificationType.POST_COMMENT: {
        const {comment, comment_preview, commenter, post_image_thumbnail, post_preview} = payload;

        return {
          actor: commenter,
          badge: {icon: mdiCommentText, kind: 'comment'},
          body: (
            <>
              {renderComment(getCommentSnapshot(comment, comment_preview), true)}
              {renderPost({label: 'Your post', preview: post_preview, thumbnail: post_image_thumbnail})}
            </>
          ),
          summary: 'commented on your post',
        };
      }
      case NotificationType.POST_LIKE:
        return {
          actor: payload.liker,
          badge: {icon: mdiHeart, kind: 'like'},
          body: renderPost({
            label: 'Your post',
            preview: payload.post_preview,
            thumbnail: payload.post_image_thumbnail,
          }),
          summary: 'liked your post',
        };
      case NotificationType.POST_MENTION:
        return {
          actor: payload.mentioner,
          badge: {icon: mdiAt, kind: 'mention'},
          body: renderPost({preview: payload.post_preview, thumbnail: payload.post_image_thumbnail}),
          summary: 'mentioned you in a post',
        };
      case NotificationType.POST_REACTION:
        return {
          actor: payload.reactor,
          badge: {icon: mdiEmoticonHappy, kind: 'like'},
          body: renderPost({
            label: 'Your post',
            preview: payload.post_preview,
            thumbnail: payload.post_image_thumbnail,
          }),
          summary: `reacted ${payload.emoji} to your post`,
        };
      case NotificationType.PROFILE_FOLLOW:
        return {
          actor: payload.follower,
          badge: {icon: mdiAccountPlus, kind: 'neutral'},
          summary: 'started following you',
        };
      case NotificationType.TEXAS_HOLDEM_INVITE:
        return {
          action: {isPrimary: true, text: 'View table'},
          actor: payload.challenger,
          badge: {icon: mdiGamepadVariant, kind: 'neutral'},
          details: ['Free chips'],
          summary: "invited you to play Texas Hold'em",
        };
      case NotificationType.TRIBES_APPLICATION_ANSWERED:
      case NotificationType.TRIBES_APPLICATION_RECEIVED:
      case NotificationType.TRIBES_ATTACK_INCOMING:
      case NotificationType.TRIBES_ATTACK_LANDED:
      case NotificationType.TRIBES_TOURNAMENT_ENDING:
      case NotificationType.TRIBES_BATTLE_SOON:
      case NotificationType.TRIBES_CONTRACT_COMPLETED:
      case NotificationType.TRIBES_COUNTRY_HUNGRY:
      case NotificationType.TRIBES_ELECTION_CLOSED:
      case NotificationType.TRIBES_ELECTION_OPENED:
      case NotificationType.TRIBES_FOOD_LOW:
      case NotificationType.TRIBES_GATHER_STOPPED:
      case NotificationType.TRIBES_INVITATION_ANSWERED:
      case NotificationType.TRIBES_INVITATION_RECEIVED:
      case NotificationType.TRIBES_MEMBER_REMOVED:
      case NotificationType.TRIBES_NEW_MESSAGES:
      case NotificationType.TRIBES_OVERTHROW_CLOSED:
      case NotificationType.TRIBES_OVERTHROW_OPENED:
      case NotificationType.TRIBES_QUEUE_EMPTY:
      case NotificationType.TRIBES_TOURNAMENT_FINISHED:
        return getTribesView(payload, {isRead: is_read, now: Date.now(), selfId: self.id});
      case NotificationType.TRIBES_MENTION: {
        const {from_tribe, mentioner, message_preview, to_tribe, tournament_title} = payload;
        const isTribeChat = from_tribe.id === to_tribe.id;

        return {
          actor: mentioner,
          badge: {icon: mdiAt, kind: 'mention'},
          body: (
            <>
              {renderComment({content: message_preview, tip: null}, false)}
              {renderDetails([
                `Tribes · ${tournament_title}`,
                isTribeChat ? `${from_tribe.name} country chat` : `${from_tribe.name} to ${to_tribe.name}`,
              ])}
            </>
          ),
          summary: isTribeChat ? 'mentioned you in your country’s chat' : 'mentioned you in a letter between countries',
        };
      }
      default:
        return null;
    }
  };

  const handleClick = async () => {
    if (is_read) return;

    try {
      await dispatch(updateNotification(id));
    } catch (error) {
      displayErrorToast('Failed to mark notification as read');
    }
  };

  const renderComment = ({content, mentionedUsernames, tip}: CommentSnapshot, tipIsForSelf: boolean) => {
    return (
      <>
        {content ? (
          <S.CommentBubble>
            <S.CommentText>{renderText(content, mentionedUsernames)}</S.CommentText>
          </S.CommentBubble>
        ) : null}
        {tip && tipIsForSelf ? (
          <S.Tip>
            <S.TipLogo alt="" src={tip.currency.logo} />
            Tipped you {tip.amount.toLocaleString()} {tip.currency.ticker}
          </S.Tip>
        ) : null}
      </>
    );
  };

  const renderDetails = (details: string[] = []) => {
    if (!details.length) return null;

    return (
      <S.Details>
        {details.map((detail) => (
          <S.Detail key={detail}>{detail}</S.Detail>
        ))}
      </S.Details>
    );
  };

  // The oldest notifications have neither a preview nor an image of the post, then the summary says enough
  const renderPost = ({label, preview, thumbnail}: PostPreview) => {
    if (!preview && !thumbnail) return null;

    return (
      <S.PostCard>
        <S.PostCardTextContainer>
          {label ? <S.PostCardLabel>{label}</S.PostCardLabel> : null}
          <S.PostCardText $isContext={!!label}>
            {preview ? renderText(preview) : <S.PostCardWithoutText>Photo</S.PostCardWithoutText>}
          </S.PostCardText>
        </S.PostCardTextContainer>
        {thumbnail ? <S.PostCardThumbnail alt="" src={thumbnail} /> : null}
      </S.PostCard>
    );
  };

  const renderText = (text: string, usernames?: string[]) => {
    return splitMentions(text, usernames).map((part, index) =>
      part.isMention ? <S.Mention key={index}>{part.text}</S.Mention> : part.text,
    );
  };

  const view = getView();
  if (!view) return null;

  const {action, actor, badge, body, details, leading, outcome, summary} = view;
  const hasAside = !!action || !!outcome;
  const profilePath = actor ? `/profile/${actor.id}` : '';

  return (
    <S.Container $isRead={is_read} className={className} onClick={handleClick}>
      {path ? <S.CardLink aria-labelledby={hasAside ? `${summaryId} ${asideId}` : summaryId} to={path} /> : null}
      <S.Leading>
        {leading ??
          (actor ? (
            <S.AvatarLink aria-hidden="true" tabIndex={-1} to={profilePath}>
              <Avatar size="44px" src={actor.avatar} />
            </S.AvatarLink>
          ) : null)}
        <S.Badge $kind={badge.kind} aria-hidden="true">
          <MdiIcon path={badge.icon} size="12px" />
        </S.Badge>
      </S.Leading>
      <S.Main>
        <S.Header>
          <S.SummaryContainer>
            <S.Summary id={summaryId}>
              {actor ? (
                <>
                  <S.ActorLink to={profilePath}>{actor.username}</S.ActorLink>{' '}
                </>
              ) : null}
              {summary}
            </S.Summary>
            <S.Time dateTime={new Date(created_date).toISOString()} title={longDate(created_date)}>
              {getTimeAgo(created_date)}
            </S.Time>
          </S.SummaryContainer>
          {is_read ? null : (
            <S.UnreadDot>
              <S.VisuallyHidden>Unread</S.VisuallyHidden>
            </S.UnreadDot>
          )}
        </S.Header>
        {body ? <S.Body>{body}</S.Body> : null}
        {details?.length || hasAside ? (
          <S.Footer>
            {renderDetails(details)}
            {hasAside ? (
              <S.Aside id={asideId}>
                {outcome ? (
                  <S.Outcome $isGood={outcome.isGood}>
                    {outcome.isGood ? <MdiIcon path={mdiCheck} size="14px" /> : null}
                    {outcome.text}
                  </S.Outcome>
                ) : null}
                {action ? (
                  <S.Action $isPrimary={!!action.isPrimary}>
                    {action.text}
                    <MdiIcon path={mdiChevronRight} size="16px" />
                  </S.Action>
                ) : null}
              </S.Aside>
            ) : null}
          </S.Footer>
        ) : null}
      </S.Main>
    </S.Container>
  );
};

export default Notification;
