import {useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronRight, Plus, Users, X} from 'lucide-react';

import {PATH_AUTHENTICATION} from 'constants/paths';
import Members from 'pages/Feed/Members';
import Popular from 'pages/Feed/Popular';
import * as Feed from 'pages/Feed/Styles';
import useOnlineMembers from 'pages/Feed/useOnlineMembers';
import WhatsNew from 'pages/Feed/WhatsNew';
import {Room, RoomMessage} from 'types/rooms';
import {getAuthenticationPath} from 'utils/authentication';
import {getRoomPath} from 'utils/rooms';

import ChannelAvatar from '../ChannelAvatar';
import {Emblem} from '../RoomThread/Styles';

import * as S from './Styles';

interface Props {
  compact: boolean;
  isJoining: boolean;
  messages: RoomMessage[];
  onJoin?(): void;
  onLeave(): void;
  room: Room;
}

const Community = ({
  compact,
  isGuest,
  messages,
  onSelect,
  roomId,
}: Pick<Props, 'compact' | 'messages'> & {isGuest: boolean; onSelect(id: number): boolean; roomId: number}) => {
  const online = useOnlineMembers(true);

  return (
    <>
      <S.Community as="section" aria-label="Across thenewboston">
        <S.CommunityLabel>Across thenewboston</S.CommunityLabel>
        {!isGuest && <WhatsNew compact={compact} />}
        <Members {...online} />
      </S.Community>
      <Popular
        loadedPosts={messages}
        membersReady={online.count !== null || online.failed}
        onSelect={onSelect}
        roomId={roomId}
      />
    </>
  );
};

const ChannelSidebar = ({compact, isJoining, messages, onJoin, onLeave, room}: Props) => {
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const members = `${room.member_count.toLocaleString()} ${room.member_count === 1 ? 'member' : 'members'}`;

  const handleMembership = () => {
    // A native modal would hide both the leave confirmation and any error toast from joining.
    if (open) drawer.current?.close();
    if (room.is_member) onLeave();
    else onJoin?.();
  };

  const handleOpen = () => {
    setOpen(true);
    drawer.current?.showModal();
  };

  const handlePopularSelect = () => {
    if (open) drawer.current?.close();
    // Let the link open the channel's focused-post view, including posts outside loaded history.
    return false;
  };

  const renderAction = () => {
    if (!onJoin)
      return (
        <S.Action as={Link} to={getAuthenticationPath(PATH_AUTHENTICATION.SIGN_IN, getRoomPath(room.id))}>
          Sign in to join
        </S.Action>
      );
    if (room.is_member)
      return (
        <S.Action $secondary aria-haspopup="dialog" onClick={handleMembership} type="button">
          Leave channel
        </S.Action>
      );
    if (room.restriction?.kind === 'ban') return null;
    return (
      <S.Action disabled={isJoining} onClick={handleMembership} type="button">
        {!isJoining && <Plus aria-hidden size={16} />}
        {isJoining ? 'Joining…' : 'Join channel'}
      </S.Action>
    );
  };

  const renderPanel = () => (
    <S.Panel>
      <S.About aria-label={`About #${room.name}`}>
        <S.Identity $compact={compact}>
          <Emblem>
            <ChannelAvatar size={40} src={room.avatar} />
          </Emblem>
          <div>
            <S.Name>{room.name}</S.Name>
            <S.Count aria-live="polite">{members}</S.Count>
          </div>
        </S.Identity>
        <S.Description aria-label="Channel description" role="region" tabIndex={0}>
          {room.description?.trim() || 'Anyone can read this channel. Only members can send messages.'}
        </S.Description>
        {renderAction()}
      </S.About>
      <Community
        compact={compact}
        isGuest={!onJoin}
        messages={messages}
        onSelect={handlePopularSelect}
        roomId={room.id}
      />
    </S.Panel>
  );

  if (!compact) return <Feed.Sidebar aria-label="Channel and community">{renderPanel()}</Feed.Sidebar>;

  return (
    <S.Bar>
      <S.Trigger
        aria-haspopup="dialog"
        aria-label={`${members}, show channel and community`}
        onClick={handleOpen}
        type="button"
      >
        <Users aria-hidden size={17} />
        {members}
        <ChevronRight aria-hidden size={16} />
      </S.Trigger>
      {renderAction()}
      <Feed.Drawer
        aria-label="Channel and community"
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
        onClose={() => setOpen(false)}
        ref={drawer}
      >
        <Feed.Close aria-label="Close" onClick={() => drawer.current?.close()} type="button">
          <X aria-hidden size={20} />
        </Feed.Close>
        {open && renderPanel()}
      </Feed.Drawer>
    </S.Bar>
  );
};

export default ChannelSidebar;
