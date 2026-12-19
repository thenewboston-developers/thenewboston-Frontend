import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {ArrowDown, Bookmark} from 'lucide-react';

import Avatar from 'components/Avatar';
import Loader from 'components/Loader';
import {
  deleteDirectMessage,
  editDirectMessage,
  getThread,
  readConversation,
  retryDirectMessage,
  sendDirectMessage,
} from 'dispatchers/directMessages';
import ConfirmationModal from 'modals/ConfirmationModal';
import {getDayLabel} from 'pages/Feed/messages';
import useFeedScroll from 'pages/Feed/useFeedScroll';
import {getSelf} from 'selectors/state';
import {removeOutgoingDirectMessage} from 'store/directMessages';
import {AppDispatch, SFC} from 'types';
import {Conversation, DirectMessageThread, DirectMessageTransfer} from 'types/directMessages';
import {getDirectMessageError, setReadingConversation} from 'utils/directMessages';
import {displayErrorToast} from 'utils/toasts';

import {getMessageTime, groupThread, ThreadEntry} from '../../utils';
import Composer from '../Composer';
import Message from '../Message';
import OutgoingMessage from '../OutgoingMessage';
import {SavedIcon} from '../Styles';

import * as S from './Styles';

export interface TimelineProps {
  conversation: Conversation;
  onUnblock(): void;
  thread: DirectMessageThread;
}

// How close to the oldest loaded message the ones before it are read
const OLDER_DISTANCE = 240;
// After a page of older messages could not be read, scrolling does not ask again right away
const RETRY_DELAY = 3000;

/**
 * What was written in a conversation, the latest at the bottom, and under it the place to write. It is there once
 * the conversation is loaded: the scroll position is kept from the first message that is drawn.
 */
const Timeline: SFC<TimelineProps> = ({className, conversation, onUnblock, thread}) => {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [isVisible, setIsVisible] = useState(() => document.visibilityState === 'visible');
  const dispatch = useDispatch<AppDispatch>();
  const olderRequest = useRef({failedAt: 0, isRunning: false});
  const readRequest = useRef<number | null>(null);
  const self = useSelector(getSelf);
  const {hasMore, messages, outgoing} = thread;
  const {last_read_message_id: lastReadId, unread_count: unreadCount, user} = conversation;
  const latest = messages[messages.length - 1];
  const {isFollowing, jumpToLatest, list, trackScroll, viewport} = useFeedScroll(
    latest?.id,
    latest?.sender === self.id,
    null,
  );
  const isSelf = self.id === user.id;
  const canWrite = isSelf || (!conversation.is_blocked_by_me && !conversation.is_blocked_by_user);
  const firstId = messages[0]?.id;
  // The member has the latest message of this conversation in front of them
  const isReading = !isSelf && isFollowing && isVisible;
  const userId = user.id;

  const days = useMemo(() => groupThread(messages, outgoing, self.id), [messages, outgoing, self.id]);

  const latestIncomingId = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      if (messages[index].sender !== self.id) return messages[index].id;
    }
    return 0;
  }, [messages, self.id]);

  const latestOwnId = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      if (messages[index].sender === self.id) return messages[index].id;
    }
    return 0;
  }, [messages, self.id]);

  const loadOlder = useCallback(async () => {
    const request = olderRequest.current;
    if (!hasMore || !firstId || request.isRunning || Date.now() - request.failedAt < RETRY_DELAY) return;
    request.isRunning = true;
    setIsLoadingOlder(true);

    try {
      await dispatch(getThread(userId, firstId));
    } catch {
      request.failedAt = Date.now();
    } finally {
      request.isRunning = false;
      setIsLoadingOlder(false);
    }
  }, [dispatch, firstId, hasMore, userId]);

  useEffect(() => {
    const update = () => setIsVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  // A message that arrives in front of the member needs no pop-up
  useEffect(() => {
    setReadingConversation(isReading ? userId : null);
    return () => setReadingConversation(null);
  }, [isReading, userId]);

  useEffect(() => {
    if (!isReading || (latestIncomingId <= lastReadId && !unreadCount)) return;
    // Asked once for what is in front of the member, however often the page is drawn while the answer is on its way
    if (readRequest.current === latestIncomingId) return;
    readRequest.current = latestIncomingId;
    // What stays unread after a failure is read with the next message, or when the conversation is opened again
    dispatch(readConversation(userId))
      .catch(() => undefined)
      .finally(() => {
        if (readRequest.current === latestIncomingId) readRequest.current = null;
      });
  }, [dispatch, isReading, lastReadId, latestIncomingId, unreadCount, userId]);

  // A window taller than the first page has nothing to scroll, so the page before it is read without being asked.
  // The same goes for a reader who is at the very top when a page arrives.
  useEffect(() => {
    const area = viewport.current;
    if (!area || !hasMore) return;
    if (area.scrollHeight <= area.clientHeight + OLDER_DISTANCE || area.scrollTop < OLDER_DISTANCE) loadOlder();
  }, [hasMore, loadOlder, messages.length, viewport]);

  const handleDelete = async (messageId: number) => {
    setDeletingId(null);

    try {
      await dispatch(deleteDirectMessage(userId, messageId));
    } catch (error) {
      displayErrorToast(getDirectMessageError(error, 'This message could not be deleted.'));
    }
  };

  const handleScroll = () => {
    trackScroll();
    if ((viewport.current?.scrollTop ?? Infinity) < OLDER_DISTANCE) loadOlder();
  };

  const handleSend = (content: string, transfer?: DirectMessageTransfer) => {
    jumpToLatest();
    dispatch(sendDirectMessage(userId, content, transfer));
  };

  const renderEntry = (entry: ThreadEntry) => {
    const {isContinuation, key, message} = entry;

    if (!message) {
      const {clientId} = entry.outgoing!;
      return (
        <OutgoingMessage
          isContinuation={isContinuation}
          key={key}
          message={entry.outgoing!}
          onDiscard={() => dispatch(removeOutgoingDirectMessage({clientId, userId}))}
          onRetry={() => dispatch(retryDirectMessage(userId, clientId))}
        />
      );
    }

    return (
      <Message
        canEdit={canWrite}
        isContinuation={isContinuation}
        isEditing={editingId === message.id}
        isOwn={message.sender === self.id}
        key={key}
        message={message}
        meta={renderMeta(entry)}
        onDelete={() => setDeletingId(message.id)}
        onEdit={() => setEditingId(message.id)}
        onEditClose={() => setEditingId(null)}
        onEditSave={(content) => dispatch(editDirectMessage(userId, message.id, content))}
      />
    );
  };

  const renderFooter = () => {
    if (canWrite) return <Composer onSend={handleSend} userId={userId} username={user.username} />;

    if (conversation.is_blocked_by_me) {
      return (
        <S.Blocked>
          You blocked {user.username}. Unblock to write to each other again.
          <S.TextButton onClick={onUnblock} type="button">
            Unblock
          </S.TextButton>
        </S.Blocked>
      );
    }

    return <S.Blocked>You cannot send messages to {user.username}.</S.Blocked>;
  };

  const renderIntro = () =>
    isSelf ? (
      <S.Intro>
        <SavedIcon>
          <Bookmark aria-hidden size={21} />
        </SavedIcon>
        <S.IntroName>Message yourself</S.IntroName>
        Keep notes, links and reminders here. Only you can read them.
      </S.Intro>
    ) : (
      <S.Intro>
        <Avatar fallbackName={user.username} size="64px" src={user.avatar_thumbnail || user.avatar} />
        <S.IntroName>{user.username}</S.IntroName>
        This is the start of your conversation with {user.username}. Only the two of you can read it.
      </S.Intro>
    );

  const renderJump = () => {
    if (isFollowing) return null;
    let label = 'Jump to latest';
    if (unreadCount) label = unreadCount === 1 ? '1 new message' : `${unreadCount} new messages`;

    return (
      <S.Jump $isNew={!!unreadCount} onClick={jumpToLatest} type="button">
        {label}
        <ArrowDown aria-hidden size={15} />
      </S.Jump>
    );
  };

  // Under the last message of a run: its time, and for the latest of the member's own whether it was seen
  const renderMeta = ({isGroupEnd, message}: ThreadEntry) => {
    if (!isGroupEnd || !message) return null;
    const time = getMessageTime(message.created_date);
    if (isSelf || message.id !== latestOwnId || outgoing.length) return time;
    return `${time} · ${message.id <= conversation.user_last_read_message_id ? 'Seen' : 'Sent'}`;
  };

  return (
    <>
      <S.Container className={className}>
        <S.Viewport
          aria-label={isSelf ? 'Saved messages' : `Conversation with ${user.username}`}
          onScroll={handleScroll}
          ref={viewport}
          role="log"
          tabIndex={0}
        >
          <S.List ref={list}>
            {hasMore ? <S.Older>{isLoadingOlder ? <Loader size={18} /> : null}</S.Older> : renderIntro()}
            {days.map((day) => (
              <S.DaySection key={day.key}>
                <S.Day>
                  <S.DayLabel>{getDayLabel(day.date)}</S.DayLabel>
                </S.Day>
                {day.entries.map(renderEntry)}
              </S.DaySection>
            ))}
          </S.List>
        </S.Viewport>
        {renderJump()}
      </S.Container>
      <S.Footer>{renderFooter()}</S.Footer>
      {deletingId ? (
        <ConfirmationModal
          close={() => setDeletingId(null)}
          confirmText="Delete"
          header="Delete this message?"
          message={
            isSelf
              ? 'This deletes your saved message permanently.'
              : `It is deleted for you and for ${user.username}, and cannot be brought back.`
          }
          onConfirm={() => handleDelete(deletingId)}
        />
      ) : null}
    </>
  );
};

export default Timeline;
