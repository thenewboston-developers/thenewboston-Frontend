import {UIEvent, useCallback, useMemo, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {Bookmark, Compass, Hash, LockKeyhole, Plus, SquarePen} from 'lucide-react';

import Avatar from 'components/Avatar';
import Loader from 'components/Loader';
import {PATH_HOME, PATH_SAVED} from 'constants/paths';
import {getConversations} from 'dispatchers/directMessages';
import {getDirectMessageConversations, getDirectMessageInbox, getDirectMessageTyping, getSelf} from 'selectors/state';
import {AppDispatch, SFC} from 'types';
import {Conversation} from 'types/directMessages';
import {RoomShortcut} from 'types/rooms';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getDirectMessagePreview, getMessagesPath} from 'utils/directMessages';
import {getRoomPath} from 'utils/rooms';

import ChannelAvatar from '../ChannelAvatar';
import NewMessage from '../NewMessage';
import useDirectMessageSync from '../useDirectMessageSync';
import {getInboxTime} from '../utils';

import * as S from './Styles';

export interface InboxProps {
  activeRoomId: number | null;
  activeUserId: number | null;
  // The list has made way for picking a member to write to
  isComposing: boolean;
  isGeneral: boolean;
  isSaved?: boolean;
  listFailed: boolean;
  onCompose(isComposing: boolean): void;
  onDialog(mode: 'browse' | 'channel' | 'group'): void;
  onRetry(): void;
  rooms: RoomShortcut[];
}

const MAX_DISPLAY_COUNT = 99;
// How close to the end of the list the next page is read
const NEXT_PAGE_DISTANCE = 320;

/** One list for public channels, invite-only groups, and personal conversations. */
const Inbox: SFC<InboxProps> = ({
  activeRoomId,
  activeUserId,
  className,
  isComposing,
  isGeneral,
  isSaved = false,
  listFailed,
  onCompose,
  onDialog,
  onRetry,
  rooms,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const channels = rooms.filter(({kind}) => kind === 'channel');
  const conversations = useSelector(getDirectMessageConversations);
  const dispatch = useDispatch<AppDispatch>();
  const groups = rooms.filter(({kind}) => kind === 'group');
  const inbox = useSelector(getDirectMessageInbox);
  const self = useSelector(getSelf);
  const typing = useSelector(getDirectMessageTyping);

  const load = useCallback(async () => {
    try {
      await dispatch(getConversations());
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }, [dispatch]);

  const rows = useMemo(
    () =>
      Object.values(conversations)
        .filter(({last_message}) => !!last_message)
        .sort((a, b) => b.last_message!.id - a.last_message!.id),
    [conversations],
  );

  useDirectMessageSync(load);

  const handleScroll = async ({currentTarget}: UIEvent<HTMLDivElement>) => {
    const distance = currentTarget.scrollHeight - currentTarget.clientHeight - currentTarget.scrollTop;
    if (distance > NEXT_PAGE_DISTANCE || !inbox.hasMore || isLoadingMore) return;
    setIsLoadingMore(true);

    try {
      await dispatch(getConversations(false));
    } catch {
      // Scrolling on tries again
    } finally {
      setIsLoadingMore(false);
    }
  };

  const renderList = () => {
    if (!inbox.isLoaded && !rows.length) {
      if (hasError) {
        return (
          <S.Notice>
            Your messages could not be loaded.
            <S.TextButton onClick={load} type="button">
              Try again
            </S.TextButton>
          </S.Notice>
        );
      }
      return (
        <S.Notice aria-label="Loading your messages" role="status">
          <Loader size={22} />
        </S.Notice>
      );
    }

    if (!rows.length) {
      return (
        <S.Notice>
          <S.TextButton {...analyticsTarget('new_message')} onClick={() => onCompose(true)} type="button">
            Write a message
          </S.TextButton>
        </S.Notice>
      );
    }

    return (
      <>
        {rows.map(renderRow)}
        {/* The room for it is always there, so the list does not grow when the next page is on its way */}
        <S.More>{isLoadingMore ? <Loader size={18} /> : null}</S.More>
      </>
    );
  };

  const renderRoom = ({avatar, has_unread, id, kind, name}: RoomShortcut) => (
    <S.Shortcut
      {...analyticsTarget(kind === 'channel' ? 'open_channel' : 'open_group')}
      $isActive={id === activeRoomId}
      aria-current={id === activeRoomId ? 'page' : undefined}
      key={id}
      title={name}
      to={getRoomPath(id)}
    >
      {kind === 'channel' ? <ChannelAvatar size={20} src={avatar} /> : <LockKeyhole aria-hidden size={17} />}
      <S.RoomName $isUnread={has_unread}>{name}</S.RoomName>
      {has_unread && <S.UnreadDot aria-label="Unread" role="img" />}
    </S.Shortcut>
  );

  const renderRow = ({
    last_message,
    unread_count,
    user,
  }: Pick<Conversation, 'last_message' | 'unread_count' | 'user'>) => {
    const isSelf = user.id === self.id;
    const isTyping = !isSelf && (typing[user.id] ?? 0) > 0;
    const isUnread = !isSelf && unread_count > 0;
    const preview = last_message && getDirectMessagePreview(last_message, !isSelf && last_message.sender === self.id);
    const username = isSelf ? (self.username ?? user.username) : user.username;

    return (
      <S.Row
        {...analyticsTarget('open_direct_message')}
        $isActive={user.id === activeUserId}
        data-direct-message
        aria-current={user.id === activeUserId ? 'page' : undefined}
        key={user.id}
        to={getMessagesPath(user.id)}
      >
        <S.Portrait>
          <Avatar
            fallbackName={username}
            size="36px"
            src={isSelf ? self.avatar : user.avatar_thumbnail || user.avatar}
          />
          {!isSelf && user.is_online ? <S.Online aria-label="Online" role="img" /> : null}
        </S.Portrait>
        <S.RowText>
          <S.RowLine>
            <S.Name $isUnread={isUnread}>
              {username}
              {isSelf && self.username && <S.You> (you)</S.You>}
            </S.Name>
            {last_message && <S.Time $isUnread={isUnread}>{getInboxTime(last_message.created_date)}</S.Time>}
          </S.RowLine>
          {last_message && (
            <S.RowLine>
              <S.Preview $isUnread={isUnread}>{isTyping ? 'Typing…' : preview}</S.Preview>
              {isUnread ? (
                <S.Unread aria-label={`${unread_count} unread`}>
                  {unread_count > MAX_DISPLAY_COUNT ? `${MAX_DISPLAY_COUNT}+` : unread_count}
                </S.Unread>
              ) : null}
            </S.RowLine>
          )}
        </S.RowText>
      </S.Row>
    );
  };

  if (isComposing) return <NewMessage className={className} onClose={() => onCompose(false)} />;

  return (
    <S.Container {...analyticsArea('messages_inbox')} className={className}>
      <S.Header>
        <S.Title>Chats</S.Title>
        <S.TextButton
          {...analyticsTarget('browse_channels')}
          aria-haspopup="dialog"
          onClick={() => onDialog('browse')}
          type="button"
        >
          <Compass aria-hidden size={16} /> Browse channels
        </S.TextButton>
      </S.Header>
      <S.List aria-label="Chats" onScroll={handleScroll} role="navigation">
        {listFailed && (
          <S.Notice role="alert">
            Couldn’t refresh channels and groups.
            <S.TextButton onClick={onRetry} type="button">
              Try again
            </S.TextButton>
          </S.Notice>
        )}
        <S.Shortcut
          {...analyticsTarget('open_saved')}
          $isActive={isSaved}
          aria-current={isSaved ? 'page' : undefined}
          to={PATH_SAVED}
        >
          <Bookmark aria-hidden size={18} /> Saved
        </S.Shortcut>
        <S.Section>
          Channels
          <S.IconButton
            {...analyticsTarget('create_channel')}
            aria-haspopup="dialog"
            aria-label="Create channel"
            onClick={() => onDialog('channel')}
            title="Create channel"
            type="button"
          >
            <Plus aria-hidden size={19} />
          </S.IconButton>
        </S.Section>
        <S.Shortcut
          {...analyticsTarget('open_general')}
          $isActive={isGeneral}
          aria-current={isGeneral ? 'page' : undefined}
          to={PATH_HOME}
        >
          <Hash aria-hidden size={19} /> general
        </S.Shortcut>
        {channels.map(renderRoom)}
        <S.Section>
          Group chats
          <S.IconButton
            {...analyticsTarget('create_group')}
            aria-haspopup="dialog"
            aria-label="Create group chat"
            onClick={() => onDialog('group')}
            title="Create group chat"
            type="button"
          >
            <Plus aria-hidden size={19} />
          </S.IconButton>
        </S.Section>
        {groups.length ? (
          groups.map(renderRoom)
        ) : (
          <S.EmptyGroup {...analyticsTarget('create_group')} onClick={() => onDialog('group')} type="button">
            <LockKeyhole aria-hidden size={17} /> Start a private group
          </S.EmptyGroup>
        )}
        <S.Section>
          Direct messages
          <S.IconButton
            {...analyticsTarget('new_message')}
            aria-label="New direct message"
            onClick={() => onCompose(true)}
            title="New direct message"
            type="button"
          >
            <SquarePen aria-hidden size={17} />
          </S.IconButton>
        </S.Section>
        {/* Once a conversation exists it takes its usual place in the list by most recent message. */}
        {self.id &&
          !conversations[self.id]?.last_message &&
          renderRow({
            last_message: null,
            unread_count: 0,
            user: {avatar: self.avatar, avatar_thumbnail: null, id: self.id, username: self.username ?? 'You'},
          })}
        {renderList()}
      </S.List>
    </S.Container>
  );
};

export default Inbox;
