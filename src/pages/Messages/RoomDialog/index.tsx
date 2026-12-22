import {FormEvent, useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {Hash, LockKeyhole} from 'lucide-react';

import {
  addRoomMembers,
  ChannelChanges,
  createRoom,
  deleteRoom,
  leaveRoom,
  removeRoomMember,
  setRoomModerator,
  updateChannel,
} from 'api/rooms';
import {ProfileMatch} from 'api/userSearch';
import Avatar from 'components/Avatar';
import Button, {ButtonColor, ButtonType} from 'components/Button';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {ConversationUser} from 'types/directMessages';
import {Room} from 'types/rooms';
import {getDirectMessageError} from 'utils/directMessages';

import ChannelAvatar from '../ChannelAvatar';
import ModerationPanel from '../RoomModeration/ModerationPanel';
import * as Moderation from '../RoomModeration/Styles';
import {getViewerRank, OWNER_RANK} from '../RoomModeration/utils';

import ChannelDirectory from './ChannelDirectory';
import ChannelFields, {getAvatarError} from './ChannelFields';
import MemberPicker from './MemberPicker';
import * as S from './Styles';

export interface RoomDialogProps {
  mode: 'browse' | 'channel' | 'details' | 'group' | 'leave';
  onChanged(room?: Room): void;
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
  if (room.kind === 'channel' && isOwner && room.member_count > 1)
    return 'The channel goes to its longest-standing moderator, or else to its longest-standing member. You can rejoin at any time, but not as its owner.';
  if (room.kind === 'channel') return 'You can find and rejoin this channel at any time.';
  if (room.member_count === 1) return 'You’re the last member. Leaving will delete this group and its messages.';
  if (isOwner)
    return 'The longest-standing remaining member will become the owner. You’ll need to be added back to return.';
  return 'You’ll lose access to this chat and its history until the owner adds you back.';
};

const CreateOrManageRoom: SFC<RoomDialogProps> = ({mode, onChanged, onClose, onLeave, onSelect, room}) => {
  const [channelDraft, setChannelDraft] = useState<ChannelChanges | null>(mode === 'channel' ? {} : null);
  const [confirm, setConfirm] = useState<'delete' | 'leave' | ConversationUser | null>(null);
  const [error, setError] = useState('');
  const [hasBlurred, setHasBlurred] = useState(false);
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const [selected, setSelected] = useState<ProfileMatch[]>([]);
  // Whoever opens the details of a channel they moderate while reports are waiting has come for those
  const [tab, setTab] = useState<'about' | 'moderation'>(() => (room?.open_report_count ? 'moderation' : 'about'));
  const avatarError = getAvatarError(channelDraft?.avatar);
  const details = useRef<HTMLDivElement>(null);
  const isChannel = (room?.kind ?? mode) === 'channel';
  const kind = isChannel ? 'channel' : 'group';
  const nameError = isChannel ? getChannelError(name) : '';
  const self = useSelector(getSelf);
  const isOwner = self.id !== null && room?.owner === self.id;
  const canEdit = isChannel && isOwner && room?.is_member && !room.restriction;
  const editing = canEdit && !!channelDraft;
  // In a channel the reader keeps in order: its owner, a moderator of it, or the staff of the site
  const viewerRank = room && isChannel ? getViewerRank(room) : 0;
  const showNameError = !!nameError && (hasBlurred || name === 'general');
  const title = isChannel ? 'channel' : 'group chat';
  const valid = !!name.trim() && !nameError && !avatarError && (isChannel || selected.length > 0);

  // Confirming or cancelling replaces the focused button. Keep keyboard navigation inside the dialog.
  useEffect(() => {
    if (details.current && document.activeElement === document.body) details.current.focus();
  }, [confirm, editing, pending]);

  const askConfirmation = (target: 'delete' | 'leave' | ConversationUser | null) => {
    setError('');
    setConfirm(target);
  };

  const changeDraft = (draft: ChannelChanges | null) => {
    setError('');
    setChannelDraft(draft);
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
        ...(channelDraft?.avatar && {avatar: channelDraft.avatar}),
        ...(channelDraft?.description?.trim() && {description: channelDraft.description.trim()}),
        ...(!isChannel && {member_ids: selected.map(({id}) => id)}),
      });
      onSelect(created);
    });
  };

  const renderChannelFields = (draft: ChannelChanges) => (
    <ChannelFields avatarError={avatarError} disabled={pending} draft={draft} onChange={changeDraft} room={room} />
  );

  const renderConfirm = (current: Room, target: 'delete' | 'leave' | ConversationUser) => {
    if (target === 'delete') return renderDeleteConfirm(current);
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
            onClick={mode === 'leave' ? onClose : () => askConfirmation(null)}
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

  const renderDeleteConfirm = (current: Room) => (
    <>
      <S.Description role="alert">
        Delete #{current.name}? All of its messages and images are deleted for everyone, and its members lose the
        channel. This can’t be undone.
      </S.Description>
      <S.Actions>
        <Button color={ButtonColor.secondary} disabled={pending} onClick={() => askConfirmation(null)} text="Cancel" />
        <Button
          color={ButtonColor.danger}
          isSubmitting={pending}
          onClick={() =>
            handleAction(async () => {
              await deleteRoom(current.id);
              onLeave();
            })
          }
          text="Delete channel"
        />
      </S.Actions>
    </>
  );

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
        {channelDraft && renderChannelFields(channelDraft)}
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
      {isChannel && (current.description || canEdit) && (
        <S.Section>
          <S.Label>
            Description
            {canEdit && (
              <S.Edit disabled={pending} onClick={() => changeDraft({})} type="button">
                Edit channel
              </S.Edit>
            )}
          </S.Label>
          {current.description ? (
            <S.ChannelDescription>{current.description}</S.ChannelDescription>
          ) : (
            <S.Description>Tell people what this channel is for.</S.Description>
          )}
        </S.Section>
      )}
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
      {isChannel && renderModerators(current)}
      {(current.is_member || viewerRank >= OWNER_RANK) && (
        <S.Actions>
          {viewerRank >= OWNER_RANK && (
            <S.Danger disabled={pending} onClick={() => askConfirmation('delete')} type="button">
              Delete channel
            </S.Danger>
          )}
          {current.is_member && (
            <S.Remove disabled={pending} onClick={() => askConfirmation('leave')} type="button">
              Leave {title}
            </S.Remove>
          )}
        </S.Actions>
      )}
    </>
  );

  const renderEdit = (current: Room, draft: ChannelChanges) => {
    const changes: ChannelChanges = {};
    if (draft.avatar !== undefined && (draft.avatar || current.avatar)) changes.avatar = draft.avatar;
    if (draft.description !== undefined && draft.description.trim() !== (current.description ?? ''))
      changes.description = draft.description.trim();
    const canSave = !avatarError && Object.keys(changes).length > 0;

    const handleSave = (event: FormEvent) => {
      event.preventDefault();
      if (!canSave) return;
      handleAction(async () => {
        const updated = await updateChannel(current.id, changes);
        changeDraft(null);
        onChanged(updated);
      });
    };

    return (
      <S.EditForm onSubmit={handleSave}>
        {renderChannelFields(draft)}
        <S.Actions>
          <Button color={ButtonColor.secondary} disabled={pending} onClick={() => changeDraft(null)} text="Cancel" />
          <Button isSubmitting={pending} isValid={canSave} text="Save changes" type={ButtonType.submit} />
        </S.Actions>
      </S.EditForm>
    );
  };

  // Who keeps a channel in order is for everyone to see, like the channel itself
  const renderModerators = (current: Room) => {
    const moderators = current.moderators ?? [];
    if (!moderators.length) return null;

    return (
      <S.Section>
        <S.Label>Moderated by</S.Label>
        <S.List>
          {moderators.map((moderator) => (
            <S.Member key={moderator.id}>
              <Avatar
                fallbackName={moderator.username}
                size="32px"
                src={moderator.avatar_thumbnail || moderator.avatar}
              />
              <S.Name>
                {moderator.username}
                {moderator.id === self.id ? ' (you)' : ''}
              </S.Name>
              <S.Role>{moderator.role === 'owner' ? 'Owner' : 'Moderator'}</S.Role>
              {viewerRank >= OWNER_RANK && moderator.role === 'moderator' && (
                <S.Remove
                  aria-label={`Remove ${moderator.username} as a moderator`}
                  disabled={pending}
                  onClick={() =>
                    handleAction(async () => {
                      await setRoomModerator(current.id, moderator.id, false);
                      onChanged();
                    })
                  }
                  type="button"
                >
                  Remove
                </S.Remove>
              )}
            </S.Member>
          ))}
        </S.List>
        {viewerRank >= OWNER_RANK && (
          <S.Description>
            To make a member a moderator, open the menu on one of their messages and choose Make moderator.
          </S.Description>
        )}
      </S.Section>
    );
  };

  const renderTabs = (current: Room) => (
    <Moderation.Tabs role="tablist">
      <Moderation.Tab
        $isActive={tab === 'about'}
        aria-selected={tab === 'about'}
        onClick={() => setTab('about')}
        role="tab"
        type="button"
      >
        About
      </Moderation.Tab>
      <Moderation.Tab
        $isActive={tab === 'moderation'}
        aria-selected={tab === 'moderation'}
        onClick={() => setTab('moderation')}
        role="tab"
        type="button"
      >
        Moderation
        {current.open_report_count ? <Moderation.TabCount>{current.open_report_count}</Moderation.TabCount> : null}
      </Moderation.Tab>
    </Moderation.Tabs>
  );

  const renderRoom = (current: Room) => {
    if (mode === 'leave') return renderConfirm(current, 'leave');
    if (confirm) return renderConfirm(current, confirm);
    if (canEdit && channelDraft) return renderEdit(current, channelDraft);
    if (viewerRank === 0) return renderDetails(current);

    return (
      <>
        {renderTabs(current)}
        <S.Pane>
          {tab === 'about' ? renderDetails(current) : <ModerationPanel onChanged={onChanged} room={current} />}
        </S.Pane>
      </>
    );
  };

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
            {isChannel ? <ChannelAvatar size={24} src={room.avatar} /> : <LockKeyhole aria-hidden size={20} />}
            <S.Name title={room.name}>{room.name}</S.Name>
          </S.Label>
        ) : (
          `Create ${title}`
        )
      }
    >
      {room ? (
        <S.Body data-private="" ref={details} tabIndex={-1}>
          {renderRoom(room)}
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
  if (mode === 'leave' && (room?.kind !== 'channel' || !room.is_member)) return null;
  if (mode === 'details' || mode === 'leave') return room ? <CreateOrManageRoom key={room.id} {...props} /> : null;
  return <CreateOrManageRoom key={mode} {...props} room={undefined} />;
};

export default RoomDialog;
