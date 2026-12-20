import {FormEvent, useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {Hash, LockKeyhole} from 'lucide-react';

import {addRoomMembers, createRoom, leaveRoom, removeRoomMember} from 'api/rooms';
import {ProfileMatch} from 'api/userSearch';
import Avatar from 'components/Avatar';
import Button, {ButtonColor, ButtonType} from 'components/Button';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {ConversationUser} from 'types/directMessages';
import {Room} from 'types/rooms';
import {getDirectMessageError} from 'utils/directMessages';

import ChannelDirectory from './ChannelDirectory';
import MemberPicker from './MemberPicker';
import * as S from './Styles';

export interface RoomDialogProps {
  mode: 'browse' | 'channel' | 'details' | 'group';
  onChanged(): void;
  onClose(): void;
  onCreateChannel(): void;
  onLeave(): void;
  onSelect(room: Room): void;
  room?: Room;
}

const getChannelError = (name: string) => {
  if (name === 'general') return 'The name #general is reserved.';
  if (name && !/^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/.test(name))
    return 'Use 2–40 letters, numbers or hyphens. Start and end with a letter or number.';
  return '';
};

const getLeaveMessage = (room: Room, isOwner: boolean) => {
  if (room.kind === 'channel') return 'You can find and rejoin this channel at any time.';
  if (room.member_count === 1) return 'You’re the last member. Leaving will delete this group and its messages.';
  if (isOwner)
    return 'The longest-standing remaining member will become the owner. You’ll need to be added back to return.';
  return 'You’ll lose access to this chat and its history until the owner adds you back.';
};

const CreateOrManageRoom: SFC<RoomDialogProps> = ({mode, onChanged, onClose, onLeave, onSelect, room}) => {
  const [confirm, setConfirm] = useState<'leave' | ConversationUser | null>(null);
  const [error, setError] = useState('');
  const [hasBlurred, setHasBlurred] = useState(false);
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const [selected, setSelected] = useState<ProfileMatch[]>([]);
  const details = useRef<HTMLDivElement>(null);
  const isChannel = (room?.kind ?? mode) === 'channel';
  const kind = isChannel ? 'channel' : 'group';
  const nameError = isChannel ? getChannelError(name) : '';
  const self = useSelector(getSelf);
  const isOwner = !!room && room.owner === self.id;
  const showNameError = !!nameError && (hasBlurred || name === 'general');
  const title = isChannel ? 'channel' : 'group chat';
  const valid = !!name.trim() && !nameError && (isChannel || selected.length > 0);

  // Confirming or cancelling replaces the focused button. Keep keyboard navigation inside the dialog.
  useEffect(() => {
    if (details.current && document.activeElement === document.body) details.current.focus();
  }, [confirm, pending]);

  const askConfirmation = (target: 'leave' | ConversationUser | null) => {
    setError('');
    setConfirm(target);
  };

  const changeSelection = (members: ProfileMatch[]) => {
    setError('');
    setSelected(members);
  };

  const handleAction = async (action: () => Promise<void>) => {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await action();
    } catch (reason) {
      setError(getDirectMessageError(reason, 'Couldn’t save your changes. Please try again.'));
    } finally {
      setPending(false);
    }
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    handleAction(async () => {
      const created = await createRoom({
        kind,
        name: name.trim(),
        ...(!isChannel && {member_ids: selected.map(({id}) => id)}),
      });
      onSelect(created);
    });
  };

  const renderConfirm = (current: Room, target: 'leave' | ConversationUser) => {
    const leaving = target === 'leave';
    return (
      <>
        <S.Description role="alert">
          {leaving
            ? getLeaveMessage(current, isOwner)
            : `Remove ${target.username} from the group? They’ll lose access to all messages.`}
        </S.Description>
        <S.Actions>
          <Button
            color={ButtonColor.secondary}
            disabled={pending}
            onClick={() => askConfirmation(null)}
            text="Cancel"
          />
          <Button
            color={ButtonColor.danger}
            isSubmitting={pending}
            onClick={() =>
              handleAction(async () => {
                if (leaving) {
                  await leaveRoom(current.id);
                  onLeave();
                } else {
                  await removeRoomMember(current.id, target.id);
                  setConfirm(null);
                  onChanged();
                }
              })
            }
            text={leaving ? 'Leave' : 'Remove'}
          />
        </S.Actions>
      </>
    );
  };

  const renderCreate = () => (
    <form onSubmit={handleCreate}>
      <S.Body data-private="">
        <S.Description>
          {isChannel
            ? 'Anyone can find and read this channel, even without an account.'
            : 'Only members can read this chat. You can add or remove people later.'}
        </S.Description>
        <S.Section>
          <S.Label>{isChannel ? 'Channel name' : 'Group name'}</S.Label>
          <S.Field>
            {isChannel ? <Hash aria-hidden size={18} /> : <LockKeyhole aria-hidden size={18} />}
            <S.Input
              aria-invalid={showNameError}
              aria-label={isChannel ? 'Channel name' : 'Group name'}
              autoCapitalize={isChannel ? 'none' : 'sentences'}
              autoComplete="off"
              disabled={pending}
              maxLength={isChannel ? 40 : 60}
              onBlur={() => setHasBlurred(true)}
              onChange={({target}) => {
                setError('');
                setName(isChannel ? target.value.toLowerCase().replace(/^#/, '').replace(/\s+/g, '-') : target.value);
              }}
              placeholder={isChannel ? 'game-night' : 'Weekend crew'}
              value={name}
            />
          </S.Field>
          {showNameError ? (
            <S.Error role="alert">{nameError}</S.Error>
          ) : (
            isChannel && <S.Description>Use 2–40 letters, numbers or hyphens.</S.Description>
          )}
        </S.Section>
        {!isChannel && <MemberPicker disabled={pending} onChange={changeSelection} selected={selected} />}
        {!!error && <S.Error role="alert">{error}</S.Error>}
        <S.Actions>
          <Button color={ButtonColor.secondary} disabled={pending} onClick={onClose} text="Cancel" />
          <Button isSubmitting={pending} isValid={valid} text={`Create ${title}`} type={ButtonType.submit} />
        </S.Actions>
      </S.Body>
    </form>
  );

  const renderDetails = (current: Room) => (
    <>
      <S.Description>
        {isChannel
          ? 'Anyone can read this channel. Only channel members can send messages.'
          : 'Only group members can read this conversation.'}
      </S.Description>
      {!isChannel && isOwner && current.member_count < 50 && (
        <S.Section>
          <MemberPicker disabled={pending} onChange={changeSelection} room={current} selected={selected} />
          {!!selected.length && (
            <S.Actions>
              <Button
                isSubmitting={pending}
                onClick={() =>
                  handleAction(async () => {
                    await addRoomMembers(
                      current.id,
                      selected.map(({id}) => id),
                    );
                    setSelected([]);
                    onChanged();
                  })
                }
                text={`Add ${selected.length} ${selected.length === 1 ? 'person' : 'people'}`}
              />
            </S.Actions>
          )}
        </S.Section>
      )}
      <S.Section>
        <S.Label>
          {current.member_count.toLocaleString()} {current.member_count === 1 ? 'member' : 'members'}
        </S.Label>
        {current.members && (
          <S.List>
            {current.members.map((member) => (
              <S.Member key={member.id}>
                <Avatar fallbackName={member.username} size="32px" src={member.avatar_thumbnail || member.avatar} />
                <S.Name>
                  {member.username}
                  {member.id === self.id ? ' (you)' : ''}
                </S.Name>
                {member.id === current.owner && <S.Count>Owner</S.Count>}
                {!isChannel && isOwner && member.id !== self.id && (
                  <S.Remove
                    aria-label={`Remove ${member.username}`}
                    disabled={pending}
                    onClick={() => askConfirmation(member)}
                    type="button"
                  >
                    Remove
                  </S.Remove>
                )}
              </S.Member>
            ))}
          </S.List>
        )}
      </S.Section>
      {current.is_member && (
        <S.Actions>
          <S.Remove disabled={pending} onClick={() => askConfirmation('leave')} type="button">
            Leave {title}
          </S.Remove>
        </S.Actions>
      )}
    </>
  );

  return (
    <S.Modal
      className="ph-no-capture"
      close={() => {
        if (!pending) onClose();
      }}
      disableOverlayClick={pending}
      header={
        room ? (
          <S.Label data-private="">
            {isChannel ? <Hash aria-hidden size={20} /> : <LockKeyhole aria-hidden size={20} />}
            <S.Name title={room.name}>{room.name}</S.Name>
          </S.Label>
        ) : (
          `Create ${title}`
        )
      }
    >
      {room ? (
        <S.Body data-private="" ref={details} tabIndex={-1}>
          {confirm ? renderConfirm(room, confirm) : renderDetails(room)}
          {!!error && <S.Error role="alert">{error}</S.Error>}
        </S.Body>
      ) : (
        renderCreate()
      )}
    </S.Modal>
  );
};

const RoomDialog: SFC<RoomDialogProps> = (props) => {
  const {mode, onClose, onCreateChannel, onSelect, room} = props;
  if (mode === 'browse')
    return <ChannelDirectory onClose={onClose} onCreateChannel={onCreateChannel} onSelect={onSelect} />;
  if (mode === 'details' && !room) return null;
  return <CreateOrManageRoom key={room?.id ?? mode} {...props} room={mode === 'details' ? room : undefined} />;
};

export default RoomDialog;
