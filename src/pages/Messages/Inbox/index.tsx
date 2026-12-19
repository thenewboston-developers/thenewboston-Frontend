import {UIEvent, useCallback, useMemo, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {SquarePen} from 'lucide-react';

import Avatar from 'components/Avatar';
import Loader from 'components/Loader';
import {getConversations} from 'dispatchers/directMessages';
import {getDirectMessageConversations, getDirectMessageInbox, getDirectMessageTyping, getSelf} from 'selectors/state';
import {AppDispatch, SFC} from 'types';
import {Conversation} from 'types/directMessages';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getDirectMessagePreview, getMessagesPath} from 'utils/directMessages';

import NewMessage from '../NewMessage';
import useDirectMessageSync from '../useDirectMessageSync';
import {getInboxTime} from '../utils';

import * as S from './Styles';

export interface InboxProps {
  // The member whose conversation is open next to the list
  activeUserId: number | null;
  // The list has made way for picking a member to write to
  isComposing: boolean;
  onCompose(isComposing: boolean): void;
}

const MAX_DISPLAY_COUNT = 99;
// How close to the end of the list the next page is read
const NEXT_PAGE_DISTANCE = 320;

/** The member's conversations, the one written in last first. */
const Inbox: SFC<InboxProps> = ({activeUserId, className, isComposing, onCompose}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const conversations = useSelector(getDirectMessageConversations);
  const dispatch = useDispatch<AppDispatch>();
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
          <S.NoticeTitle>No messages yet</S.NoticeTitle>
          What you and another member write to each other stays between the two of you.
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

  const renderRow = (conversation: Conversation) => {
    const {last_message, unread_count, user} = conversation;
    const isTyping = (typing[user.id] ?? 0) > 0;
    const isUnread = unread_count > 0;
    const preview = getDirectMessagePreview(last_message!, last_message!.sender === self.id);

    return (
      <S.Row
        $isActive={user.id === activeUserId}
        aria-current={user.id === activeUserId ? 'page' : undefined}
        key={user.id}
        to={getMessagesPath(user.id)}
      >
        <S.Portrait>
          <Avatar fallbackName={user.username} size="46px" src={user.avatar_thumbnail || user.avatar} />
          {user.is_online ? <S.Online aria-label="Online" role="img" /> : null}
        </S.Portrait>
        <S.RowText>
          <S.RowLine>
            <S.Name $isUnread={isUnread}>{user.username}</S.Name>
            <S.Time $isUnread={isUnread}>{getInboxTime(last_message!.created_date)}</S.Time>
          </S.RowLine>
          <S.RowLine>
            <S.Preview $isUnread={isUnread} data-private={last_message!.price_amount != null || undefined}>
              {isTyping ? 'Typing…' : preview}
            </S.Preview>
            {isUnread ? (
              <S.Unread aria-label={`${unread_count} unread`}>
                {unread_count > MAX_DISPLAY_COUNT ? `${MAX_DISPLAY_COUNT}+` : unread_count}
              </S.Unread>
            ) : null}
          </S.RowLine>
        </S.RowText>
      </S.Row>
    );
  };

  if (isComposing) return <NewMessage className={className} onClose={() => onCompose(false)} />;

  return (
    <S.Container {...analyticsArea('messages_inbox')} className={className}>
      <S.Header>
        <S.Title>Messages</S.Title>
        <S.IconButton
          {...analyticsTarget('new_message')}
          aria-label="New message"
          onClick={() => onCompose(true)}
          title="New message"
          type="button"
        >
          <SquarePen aria-hidden size={20} />
        </S.IconButton>
      </S.Header>
      <S.List aria-label="Conversations" onScroll={handleScroll} role="navigation">
        {renderList()}
      </S.List>
    </S.Container>
  );
};

export default Inbox;
