import {AnimationEvent, ReactNode, useCallback, useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate} from 'react-router-dom';
import {AtSign, Image, Reply, X} from 'lucide-react';

import Avatar from 'components/Avatar';
import {PATH_NOTIFICATIONS} from 'constants/paths';
import {updateNotification} from 'dispatchers/notifications';
import {NotificationType} from 'enums';
import Flag from 'pages/Tribes/components/Flag';
import {getChatBubbles} from 'selectors/state';
import {ChatBubble, hideChatBubble} from 'store/chatBubbles';
import {AppDispatch} from 'types';
import {getNotificationPath, getTribesConversationPath} from 'utils/notifications';
import {splitMentions} from 'utils/strings';

import * as S from './Styles';

// How long a bubble stays while nobody points at it. Being tagged is worth a longer look.
const LIFETIME = 8000;
const MENTION_LIFETIME = 12000;
// How long a bubble takes to slide away
const LEAVE_TIME = 200;
// Bubbles shown at once. The others wait behind a count that opens the notifications.
const MOST_SHOWN = 3;

const plural = (count: number, noun: string) => `${count.toLocaleString()} ${noun}${count === 1 ? '' : 's'}`;

// "ada", "ada and eve", "ada and 2 others"
const getNames = (names: string[], total: number) => {
  if (total <= 1 || names.length < 2) return <strong>{names[0]}</strong>;
  if (total === 2)
    return (
      <>
        <strong>{names[0]}</strong> and <strong>{names[1]}</strong>
      </>
    );
  return (
    <>
      <strong>{names[0]}</strong> and {plural(total - 1, 'other')}
    </>
  );
};

interface View {
  avatar: string | null;
  // The country whose flag rides on the picture: whoever wrote it, for a letter
  flag?: {code: string; name: string};
  isMention: boolean;
  label: string;
  path: string;
  place: ReactNode;
  replyPath: string;
  text: string;
  title: ReactNode;
  unread: number;
  pictures: number;
}

const getView = ({payload}: ChatBubble): View => {
  if (payload.notification_type === NotificationType.TRIBES_NEW_MESSAGES) {
    const {author, author_count, authors, from_tribe, image_count, message_preview, tournament_id, tribe} = payload;
    const isChat = from_tribe.id === tribe.id;
    const names = authors.map((person) => person.username);
    const place = isChat ? `${tribe.name} chat` : `Letter from ${from_tribe.name}`;
    return {
      avatar: author.avatar,
      flag: {code: from_tribe.country_code, name: from_tribe.name},
      isMention: false,
      label: `${plural(payload.unread_count, 'new message')} from ${names.join(', ')} in ${place}. Open the conversation.`,
      path: getTribesConversationPath(tournament_id, from_tribe.id),
      pictures: image_count,
      place,
      replyPath: getTribesConversationPath(tournament_id, from_tribe.id, true),
      text: message_preview,
      title: getNames(names, author_count),
      unread: payload.unread_count,
    };
  }
  const {from_tribe, mentioner, message_preview, to_tribe} = payload;
  const place = from_tribe.id === to_tribe.id ? `${from_tribe.name} chat` : `${from_tribe.name} to ${to_tribe.name}`;
  const path = getNotificationPath(payload) ?? '';
  return {
    avatar: mentioner.avatar,
    isMention: true,
    label: `${mentioner.username} mentioned you in ${place}. Open the message.`,
    path,
    pictures: 0,
    place,
    replyPath: `${path}&reply=1`,
    text: message_preview,
    title: (
      <>
        <strong>{mentioner.username}</strong> mentioned you
      </>
    ),
    unread: 1,
  };
};

interface BubbleProps {
  bubble: ChatBubble;
  isPaused: boolean;
  onClose: (bubble: ChatBubble) => void;
  onOpen: (bubble: ChatBubble, path: string) => void;
}

const Bubble = ({bubble, isPaused, onClose, onOpen}: BubbleProps) => {
  const [isLeaving, setIsLeaving] = useState(false);
  const view = getView(bubble);

  // News in a bubble that was on its way out brings it back
  useEffect(() => setIsLeaving(false), [bubble.shownAt]);

  useEffect(() => {
    if (!isLeaving) return undefined;
    const timer = window.setTimeout(() => onClose(bubble), LEAVE_TIME);
    return () => window.clearTimeout(timer);
  }, [bubble, isLeaving, onClose]);

  const handleTimeUp = (event: AnimationEvent) => {
    if (event.target === event.currentTarget) setIsLeaving(true);
  };

  const renderText = () => {
    if (!view.text && view.pictures)
      return (
        <S.Pictures>
          <Image aria-hidden size={15} /> Sent {view.pictures === 1 ? 'a picture' : `${view.pictures} pictures`}
        </S.Pictures>
      );
    return splitMentions(view.text).map((part, index) =>
      part.isMention ? <S.Mention key={index}>{part.text}</S.Mention> : part.text,
    );
  };

  return (
    <S.Bubble $isLeaving={isLeaving} aria-label={view.isMention ? 'Mention' : 'New messages'}>
      <S.Open aria-label={view.label} onClick={() => onOpen(bubble, view.path)} type="button" />
      <S.Header>
        <S.Portrait>
          <Avatar size="40px" src={view.avatar} />
          {view.isMention ? (
            <S.Mark aria-hidden>
              <AtSign size={11} strokeWidth={3} />
            </S.Mark>
          ) : (
            view.flag && (
              <S.PortraitFlag aria-hidden>
                <Flag code={view.flag.code} decorative name={view.flag.name} size={18} />
              </S.PortraitFlag>
            )
          )}
        </S.Portrait>
        <S.Heading>
          <S.Eyebrow>Tribes · {bubble.payload.tournament_title}</S.Eyebrow>
          <S.Title>{view.title}</S.Title>
          <S.Place>
            <span>{view.place}</span>
          </S.Place>
        </S.Heading>
      </S.Header>
      {(view.text || view.pictures > 0) && <S.Speech>{renderText()}</S.Speech>}
      <S.Footer>
        {view.unread > 1 && <S.Count key={view.unread}>{plural(view.unread, 'new message')}</S.Count>}
        <S.Reply onClick={() => onOpen(bubble, view.replyPath)} type="button">
          <Reply aria-hidden size={15} /> Reply
        </S.Reply>
      </S.Footer>
      <S.Close aria-label="Dismiss" onClick={() => setIsLeaving(true)} type="button">
        <X size={16} />
      </S.Close>
      <S.Timer
        $duration={view.isMention ? MENTION_LIFETIME : LIFETIME}
        $isPaused={isPaused || isLeaving}
        aria-hidden
        key={bubble.shownAt}
        onAnimationEnd={handleTimeUp}
      />
    </S.Bubble>
  );
};

/**
 * New messages in Tribes conversations, popped up over whatever page the player is on. Each says who wrote, where and
 * what, and leads straight to the conversation, at the first message the player has not read.
 */
const ChatBubbles = () => {
  const bubbles = useSelector(getChatBubbles);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [isHidden, setIsHidden] = useState(() => document.visibilityState === 'hidden');
  const [isPointing, setIsPointing] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const stack = useRef<HTMLElement>(null);
  const shown = bubbles.slice(-MOST_SHOWN);
  const waiting = bubbles.length - shown.length;

  // A bubble that arrives while the player is in another tab waits for them
  useEffect(() => {
    const handleVisibility = () => setIsHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Nothing is left to point at once the last bubble is gone
  useEffect(() => {
    if (!bubbles.length) {
      setIsPointing(false);
      setIsFocused(false);
    }
  }, [bubbles.length]);

  const handleClose = useCallback((bubble: ChatBubble) => dispatch(hideChatBubble(bubble.key)), [dispatch]);

  const handleOpen = (bubble: ChatBubble, path: string) => {
    dispatch(hideChatBubble(bubble.key));
    // Reading the conversation marks a notification about new messages read. A mention is read once it is opened.
    if (bubble.payload.notification_type === NotificationType.TRIBES_MENTION)
      dispatch(updateNotification(bubble.notificationId)).catch(() => undefined);
    navigate(path);
  };

  const handleMore = () => {
    bubbles.forEach((bubble) => dispatch(hideChatBubble(bubble.key)));
    navigate(PATH_NOTIFICATIONS);
  };

  if (!bubbles.length) return null;

  return (
    <S.Stack
      aria-label="New messages"
      aria-live="polite"
      onBlur={(event) => {
        if (!stack.current?.contains(event.relatedTarget as Node | null)) setIsFocused(false);
      }}
      onFocus={() => setIsFocused(true)}
      onMouseEnter={() => setIsPointing(true)}
      onMouseLeave={() => setIsPointing(false)}
      ref={stack}
    >
      {waiting > 0 && (
        <S.More onClick={handleMore} type="button">
          {plural(waiting, 'more conversation')} · See all
        </S.More>
      )}
      {shown.map((bubble) => (
        <Bubble
          bubble={bubble}
          isPaused={isHidden || isPointing || isFocused}
          key={bubble.key}
          onClose={handleClose}
          onOpen={handleOpen}
        />
      ))}
    </S.Stack>
  );
};

export default ChatBubbles;
