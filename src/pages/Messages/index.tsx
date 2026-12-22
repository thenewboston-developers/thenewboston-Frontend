import {lazy, Suspense, useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import {Navigate, useLocation, useMatch, useNavigate} from 'react-router-dom';

import Loader from 'components/Loader';
import RequireAuthentication from 'components/RequireAuthentication';
import {PATH_HOME, PATH_MESSAGES, PATH_SAVED} from 'constants/paths';
import {useIsAuthenticated, useWindowSize} from 'hooks';
import Feed from 'pages/Feed';
import {getSelf} from 'selectors/state';
import {breakpoints} from 'styles';
import {SFC} from 'types';
import {Room} from 'types/rooms';
import {getRoomPath, ROOM_PATH} from 'utils/rooms';

import Inbox from './Inbox';
import PublicChannels from './PublicChannels';
import type {RoomDialogProps} from './RoomDialog';
import * as S from './Styles';
import useRooms from './useRooms';

const RoomDialog = lazy(() => import('./RoomDialog'));
const RoomThread = lazy(() => import('./RoomThread'));
const Saved = lazy(() => import('./Saved'));
const Thread = lazy(() => import('./Thread'));

const parseId = (param?: string) => (param && /^[1-9]\d{0,14}$/.test(param) ? Number(param) : null);

const Chats: SFC<{isGuest?: boolean}> = ({className, isGuest = false}) => {
  const [dialog, setDialog] = useState<RoomDialogProps['mode'] | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const {pathname} = useLocation();
  const isList = !!useMatch(PATH_MESSAGES);
  const isSaved = !!useMatch(PATH_SAVED);
  const navigate = useNavigate();
  const roomId = parseId(useMatch(ROOM_PATH)?.params.roomId);
  const userId = parseId(useMatch(`${PATH_MESSAGES}/:userId`)?.params.userId);
  const {width} = useWindowSize();
  const mobile = width <= parseInt(breakpoints.mobile);
  const {
    failed,
    handleChanged,
    handleJoin,
    handleUnavailable,
    isJoining,
    listFailed,
    loadList,
    refresh,
    revision,
    room,
    rooms,
    unavailable,
    updateMembership,
  } = useRooms(roomId, isGuest);
  const isGeneral = pathname === PATH_HOME || (isList && !mobile);

  useEffect(() => {
    setDialog(null);
    setIsComposing(false);
  }, [pathname]);

  // A membership change from another session also dismisses a pending confirmation.
  useEffect(() => {
    if (dialog === 'leave' && !room?.is_member) setDialog(null);
  }, [dialog, room?.is_member]);

  const backToChats = () => {
    setDialog(null);
    navigate(mobile ? PATH_MESSAGES : PATH_HOME, {replace: true});
  };

  const handleLeave = () => {
    if (roomId && updateMembership(roomId)) backToChats();
  };

  const handleSelect = (selected: Room) => {
    // A directory entry can be stale. Only a successful create confirms a new membership here.
    if (dialog === 'browse') {
      if (selected.is_member) loadList();
    } else if (!updateMembership(selected.id, selected)) return;
    setDialog(null);
    navigate(getRoomPath(selected.id));
  };

  const renderRoom = () => {
    if (room)
      return (
        <RoomThread
          compact={width < 1280}
          isJoining={isJoining}
          key={room.id}
          onDetails={() => setDialog('details')}
          onJoin={isGuest ? undefined : handleJoin}
          onLeave={() => setDialog('leave')}
          onRead={loadList}
          onRefresh={refresh}
          onUnavailable={handleUnavailable}
          revision={revision}
          room={room}
        />
      );
    if (!failed && !unavailable)
      return (
        <S.Status role="status">
          <Loader size={24} />
        </S.Status>
      );
    return (
      <S.Status role="alert">
        {unavailable ? 'This chat is no longer available to you.' : 'Couldn’t load this chat.'}
        <S.Action onClick={unavailable ? backToChats : refresh} type="button">
          {unavailable ? 'Back to chats' : 'Try again'}
        </S.Action>
      </S.Status>
    );
  };

  if (!isGeneral && !isList && !isSaved && !userId && !roomId) return <Navigate replace to={PATH_MESSAGES} />;

  return (
    <S.Container className={className}>
      <S.InboxPane $isHidden={!isList} data-private>
        {isGuest ? (
          <PublicChannels activeRoomId={roomId} isGeneral={isGeneral} />
        ) : (
          <Inbox
            activeRoomId={roomId}
            activeUserId={userId}
            isComposing={isComposing}
            isGeneral={isGeneral}
            isSaved={isSaved}
            listFailed={listFailed}
            onCompose={setIsComposing}
            onDialog={setDialog}
            onRetry={loadList}
            rooms={rooms}
          />
        )}
      </S.InboxPane>
      <S.ThreadPane $isHidden={isList} data-private={!isGeneral || undefined}>
        <Suspense
          fallback={
            <S.Status role="status">
              <Loader size={24} />
            </S.Status>
          }
        >
          {isGeneral && <Feed />}
          {isSaved && <Saved revision={revision} />}
          {userId && <Thread key={userId} userId={userId} />}
          {roomId && renderRoom()}
          {dialog && (
            <RoomDialog
              mode={dialog}
              onChanged={handleChanged}
              onClose={() => setDialog(null)}
              onCreateChannel={() => setDialog('channel')}
              onLeave={handleLeave}
              onSelect={handleSelect}
              room={dialog === 'details' || dialog === 'leave' ? (room ?? undefined) : undefined}
            />
          )}
        </Suspense>
      </S.ThreadPane>
    </S.Container>
  );
};

const Messages: SFC = ({className}) => {
  const isAuthenticated = useIsAuthenticated();
  const isHome = useMatch(PATH_HOME);
  const isList = useMatch(PATH_MESSAGES);
  const isRoom = useMatch(ROOM_PATH);
  const self = useSelector(getSelf);

  // The API resolves room links for guests only when they point to a public channel.
  if (!isAuthenticated && (isHome || isList || isRoom)) return <Chats className={className} isGuest />;
  return (
    <RequireAuthentication>
      <Chats className={className} key={self.id} />
    </RequireAuthentication>
  );
};

export default Messages;
