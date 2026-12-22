import {useEffect, useMemo, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {Link} from 'react-router-dom';
import {ArrowDown, ArrowLeft, Info, LockKeyhole} from 'lucide-react';

import {markRoomRead, setRoomModerator} from 'api/rooms';
import {DropdownMenuOption} from 'components/DropdownMenu';
import Loader from 'components/Loader';
import {PATH_AUTHENTICATION, PATH_MESSAGES} from 'constants/paths';
import {ToastType} from 'enums';
import ConfirmationModal from 'modals/ConfirmationModal';
import {getDayLabel} from 'pages/Feed/messages';
import useFeedScroll from 'pages/Feed/useFeedScroll';
import {getSelf} from 'selectors/state';
import {PostImage, SFC} from 'types';
import {ConversationUser, DirectMessage, DirectMessageTransfer} from 'types/directMessages';
import {Room, RoomRestriction} from 'types/rooms';
import {getAuthenticationPath} from 'utils/authentication';
import {getDirectMessageError} from 'utils/directMessages';
import {getRoomPath} from 'utils/rooms';
import {displayErrorToast, displayToast} from 'utils/toasts';

import ChannelAvatar from '../ChannelAvatar';
import ReportDialog from '../RoomModeration/ReportDialog';
import RestrictDialog from '../RoomModeration/RestrictDialog';
import {getMemberRank, getRestrictionEnd, getRoleBadge, getViewerRank, OWNER_RANK} from '../RoomModeration/utils';
import Composer from '../Thread/Composer';
import Message from '../Thread/Message';
import OutgoingMessage from '../Thread/OutgoingMessage';
import * as Thread from '../Thread/Styles';
import * as Timeline from '../Thread/Timeline/Styles';
import {getSelfAuthor, groupThread, ThreadEntry} from '../utils';

import * as S from './Styles';
import useRoomMessages from './useRoomMessages';

export interface RoomThreadProps {
  isJoining: boolean;
  onDetails(): void;
  onJoin?(): void;
  onRead(roomId: number): void;
  // Reads the room again: who moderates it, and what holds the reader back in it
  onRefresh(): void;
  onUnavailable(): void;
  revision: number;
  room: Room;
}

type Dialog =
  | {kind: 'report'; message: DirectMessage; sender: ConversationUser}
  | {kind: RoomRestriction['kind']; sender: ConversationUser};

const OLDER_DISTANCE = 240;
// A timer cannot wait longer than this many milliseconds
const MAX_DELAY = 2 ** 31 - 1;

const RoomThread: SFC<RoomThreadProps> = ({
  className,
  isJoining,
  onDetails,
  onJoin,
  onRead,
  onRefresh,
  onUnavailable,
  revision,
  room,
}) => {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isVisible, setIsVisible] = useState(() => document.visibilityState === 'visible');
  const isChannel = room.kind === 'channel';
  const name = isChannel ? `#${room.name}` : room.name;
  const readRequest = useRef<number | null>(null);
  const restriction = room.restriction ?? null;
  const self = useSelector(getSelf);
  const viewerRank = getViewerRank(room);
  const {
    discard,
    edit,
    failed,
    history,
    isCurrent,
    loadOlder,
    olderStatus,
    outgoing,
    remove,
    retry,
    send,
    unavailable,
  } = useRoomMessages(room.id, self.id, revision, onUnavailable);
  const latest = history?.results[history.results.length - 1];
  const {isFollowing, jumpToLatest, list, trackScroll, viewport} = useFeedScroll(
    latest?.id,
    latest?.sender.id === self.id,
    null,
  );

  const selfAuthor = useMemo(() => getSelfAuthor(self), [self]);

  // The same runs, date dividers, headings, editing and drafts as one-to-one conversations
  const {days, senders} = useMemo(() => {
    const messages = history?.results ?? [];
    const entries = messages.map((message) => ({...message, conversation: room.id, sender: message.sender.id}));
    return {
      days: groupThread(entries, outgoing, self.id),
      senders: new Map(messages.map(({sender}) => [sender.id, sender])),
    };
  }, [history, outgoing, room.id, self.id]);

  useEffect(() => {
    const update = () => setIsVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    // The room list can report new messages while this view still shows the previous page.
    if (!isCurrent || !room.is_member || !room.has_unread || !isVisible || !isFollowing || !latest || unavailable)
      return;
    if (readRequest.current === latest.id) return;
    readRequest.current = latest.id;
    markRoomRead(room.id, latest.id)
      .then(() => {
        if (readRequest.current === latest.id) onRead(room.id);
      })
      .catch(() => {
        if (readRequest.current === latest.id) readRequest.current = null;
      });
  }, [isCurrent, isFollowing, isVisible, latest, onRead, room.has_unread, room.id, room.is_member, unavailable]);

  useEffect(() => {
    const area = viewport.current;
    if (area && area.scrollTop < OLDER_DISTANCE && olderStatus === 'idle') loadOlder();
  }, [loadOlder, olderStatus, viewport]);

  // A mute or a ban ends on its own, and the form to write in comes back when it does
  useEffect(() => {
    if (!restriction?.expires_date) return undefined;
    const delay = new Date(restriction.expires_date).getTime() - Date.now() + 1000;
    const timer = window.setTimeout(onRefresh, Math.min(Math.max(delay, 0), MAX_DELAY));
    return () => window.clearTimeout(timer);
  }, [onRefresh, restriction?.expires_date]);

  // What can be done with a message of someone else: moderating it, for whoever has more say than its sender in
  // the room, or else reporting it to those who do
  const getMenuOptions = (message: DirectMessage, sender: ConversationUser): DropdownMenuOption[] => {
    if (!onJoin) return [];
    const canModerate = viewerRank > getMemberRank(room, sender.id);
    const deletion = {label: 'Delete', onClick: () => setDeletingId(message.id)};
    if (!isChannel) return canModerate ? [deletion] : [];

    const isModerator = room.moderators?.some(({id, role}) => id === sender.id && role === 'moderator') ?? false;
    return [
      ...(canModerate
        ? [
            {label: `Mute ${sender.username}`, onClick: () => setDialog({kind: 'mute', sender})},
            {label: `Ban ${sender.username}`, onClick: () => setDialog({kind: 'ban', sender})},
          ]
        : [{label: 'Report message', onClick: () => setDialog({kind: 'report', message, sender})}]),
      ...(viewerRank >= OWNER_RANK && canModerate
        ? [
            {
              label: isModerator ? 'Remove as moderator' : 'Make moderator',
              onClick: () => handleModerator(sender, !isModerator),
            },
          ]
        : []),
      ...(canModerate ? [deletion] : []),
    ];
  };

  const handleDelete = async (messageId: number) => {
    setDeletingId(null);
    try {
      await remove(messageId);
    } catch (error) {
      displayErrorToast(getDirectMessageError(error, 'This message could not be deleted.'));
    }
  };

  const handleModerator = async (sender: ConversationUser, isModerator: boolean) => {
    try {
      await setRoomModerator(room.id, sender.id, isModerator);
      displayToast(
        isModerator ? `${sender.username} now moderates ${name}` : `${sender.username} no longer moderates ${name}`,
        ToastType.SUCCESS,
      );
      onRefresh();
    } catch (error) {
      displayErrorToast(getDirectMessageError(error, 'Couldn’t change the moderators. Please try again.'));
    }
  };

  const handleRestricted = () => {
    setDialog(null);
    onRefresh();
  };

  const handleScroll = () => {
    trackScroll();
    if ((viewport.current?.scrollTop ?? Infinity) < OLDER_DISTANCE && olderStatus === 'idle') loadOlder();
  };

  const handleSend = (content: string, _transfer?: DirectMessageTransfer, images?: PostImage[]) => {
    jumpToLatest();
    send(content, undefined, images);
  };

  const renderDialog = () => {
    if (!dialog) return null;
    if (dialog.kind === 'report') {
      return (
        <ReportDialog
          content={dialog.message.content}
          messageId={dialog.message.id}
          onClose={() => setDialog(null)}
          room={room}
          username={dialog.sender.username}
        />
      );
    }
    return (
      <RestrictDialog
        kind={dialog.kind}
        onClose={() => setDialog(null)}
        onDone={handleRestricted}
        room={room}
        user={dialog.sender}
      />
    );
  };

  const renderEmblem = () => (
    <S.Emblem>
      {isChannel ? <ChannelAvatar size={40} src={room.avatar} /> : <LockKeyhole aria-hidden size={19} />}
    </S.Emblem>
  );

  const renderEntry = ({isContinuation, key, message, outgoing: draft}: ThreadEntry) => {
    if (draft) {
      return (
        <OutgoingMessage
          author={selfAuthor}
          isContinuation={isContinuation}
          key={key}
          message={draft}
          onDiscard={() => discard(draft.clientId)}
          onRetry={() => send(draft.content, draft.clientId, draft.images)}
        />
      );
    }
    if (!message) return null;
    const sender = senders.get(message.sender)!;
    const isOwn = room.is_member && sender.id === self.id;

    return (
      <Message
        author={isOwn ? selfAuthor : sender}
        badge={getRoleBadge(room, sender.id)}
        canEdit={room.is_member && !restriction}
        isContinuation={isContinuation}
        isEditing={editingId === message.id}
        isOwn={isOwn}
        key={key}
        kind="room_message"
        menuOptions={isOwn ? undefined : getMenuOptions(message, sender)}
        message={message}
        onDelete={() => setDeletingId(message.id)}
        onEdit={() => setEditingId(message.id)}
        onEditClose={() => setEditingId(null)}
        onEditSave={(content) => edit(message.id, content)}
      />
    );
  };

  const renderFooter = () => {
    if (!onJoin) {
      return (
        <Timeline.Blocked>
          <Link to={getAuthenticationPath(PATH_AUTHENTICATION.SIGN_IN, getRoomPath(room.id))}>
            Sign in to join this channel
          </Link>
        </Timeline.Blocked>
      );
    }
    if (restriction) {
      return (
        <Timeline.Blocked role="status">
          You are {restriction.kind === 'ban' ? 'banned from' : 'muted in'} this channel{' '}
          {getRestrictionEnd(restriction.expires_date)}.{restriction.reason ? ` Reason: ${restriction.reason}` : ''}
        </Timeline.Blocked>
      );
    }
    if (!room.is_member) {
      return (
        <Timeline.Blocked>
          Join to send messages.
          <S.Join disabled={isJoining} onClick={onJoin} type="button">
            {isJoining ? 'Joining…' : 'Join channel'}
          </S.Join>
        </Timeline.Blocked>
      );
    }
    return history ? <Composer onSend={handleSend} roomId={room.id} username={name} /> : null;
  };

  const renderHeader = () => (
    <Thread.Header>
      <Thread.Back aria-label="Back to chats" title="Back" to={PATH_MESSAGES}>
        <ArrowLeft aria-hidden size={20} />
      </Thread.Back>
      <S.Details
        aria-haspopup="dialog"
        onClick={onDetails}
        title={isChannel ? 'Channel details' : 'Group details'}
        type="button"
      >
        {renderEmblem()}
        <S.Text>
          <Thread.Name>{room.name}</Thread.Name>
          <S.Subtitle $isTyping={false}>
            {isChannel && room.description ? (
              room.description
            ) : (
              <>
                {isChannel ? 'Public channel' : 'Private group'} · {room.member_count.toLocaleString()}{' '}
                {room.member_count === 1 ? 'member' : 'members'}
              </>
            )}
          </S.Subtitle>
        </S.Text>
        {/* Only the moderators of a channel are told what was reported in it */}
        {viewerRank > 0 && room.open_report_count ? (
          <S.Reports>
            {room.open_report_count} {room.open_report_count === 1 ? 'report' : 'reports'}
          </S.Reports>
        ) : null}
        <Info aria-hidden size={20} />
      </S.Details>
    </Thread.Header>
  );

  const renderHistory = () => {
    if (!history)
      return failed ? null : (
        <Timeline.Older aria-label="Loading messages" role="status">
          <Loader size={20} />
        </Timeline.Older>
      );
    if (history.has_more) {
      return (
        <Timeline.Older>
          {olderStatus === 'loading' ? (
            <Loader size={18} />
          ) : (
            <Thread.TextButton onClick={loadOlder} type="button">
              {olderStatus === 'error' ? 'Retry loading older messages' : 'Load older messages'}
            </Thread.TextButton>
          )}
        </Timeline.Older>
      );
    }
    return (
      <Timeline.Intro>
        {renderEmblem()}
        <S.Topic>{name}</S.Topic>
        {isChannel
          ? 'Anyone can read this channel.'
          : 'Only group members can read these messages, including people added later.'}
      </Timeline.Intro>
    );
  };

  if (unavailable) return null;

  return (
    <Thread.Container className={className}>
      {renderHeader()}
      {failed ? (
        <Timeline.Blocked role="alert">
          Couldn’t load messages.
          <Thread.TextButton onClick={retry} type="button">
            Try again
          </Thread.TextButton>
        </Timeline.Blocked>
      ) : null}
      <Timeline.Container>
        <Timeline.Viewport
          aria-label={`Messages in ${name}`}
          onScroll={handleScroll}
          ref={viewport}
          role="log"
          tabIndex={0}
        >
          <Timeline.List ref={list}>
            {renderHistory()}
            {days.map(({date, entries, key}) => (
              <Timeline.DaySection key={key}>
                <Timeline.Day>
                  <Timeline.DayLabel>{getDayLabel(date)}</Timeline.DayLabel>
                </Timeline.Day>
                {entries.map(renderEntry)}
              </Timeline.DaySection>
            ))}
          </Timeline.List>
        </Timeline.Viewport>
        {!isFollowing ? (
          <Timeline.Jump $isNew={room.has_unread} onClick={jumpToLatest} type="button">
            {room.has_unread ? 'New messages' : 'Jump to latest'} <ArrowDown aria-hidden size={15} />
          </Timeline.Jump>
        ) : null}
      </Timeline.Container>
      <Timeline.Footer>{renderFooter()}</Timeline.Footer>
      {deletingId ? (
        <ConfirmationModal
          close={() => setDeletingId(null)}
          confirmText="Delete"
          header="Delete this message?"
          message="This removes the message for everyone. This can’t be undone."
          onConfirm={() => handleDelete(deletingId)}
        />
      ) : null}
      {renderDialog()}
    </Thread.Container>
  );
};

export default RoomThread;
