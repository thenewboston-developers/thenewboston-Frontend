import {FormEvent, useState} from 'react';

import {restrictRoomMember} from 'api/rooms';
import Button, {ButtonColor, ButtonType} from 'components/Button';
import {ToastType} from 'enums';
import {SFC} from 'types';
import {ConversationUser} from 'types/directMessages';
import {Room, RoomRestriction} from 'types/rooms';
import {getDirectMessageError} from 'utils/directMessages';
import {displayToast} from 'utils/toasts';

import * as D from '../RoomDialog/Styles';

import * as S from './Styles';
import {BAN_DURATIONS, MUTE_DURATIONS} from './utils';

export interface RestrictDialogProps {
  kind: RoomRestriction['kind'];
  onClose(): void;
  // The user has been muted or banned
  onDone(): void;
  room: Room;
  user: ConversationUser;
}

const REASON_MAX_LENGTH = 200;

/**
 * Where a moderator mutes a user of a channel, who then stays in it without writing, or bans them, which takes them
 * out of it. Both last for the time that is chosen here.
 */
const RestrictDialog: SFC<RestrictDialogProps> = ({className, kind, onClose, onDone, room, user}) => {
  const isBan = kind === 'ban';
  const durations = isBan ? BAN_DURATIONS : MUTE_DURATIONS;
  const [duration, setDuration] = useState(isBan ? null : durations[0].value);
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [reason, setReason] = useState('');
  const verb = isBan ? 'Ban' : 'Mute';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isPending) return;
    setError('');
    setIsPending(true);

    try {
      await restrictRoomMember(room.id, {duration, kind, reason: reason.trim(), user_id: user.id});
      displayToast(`${user.username} was ${isBan ? 'banned from' : 'muted in'} #${room.name}`, ToastType.SUCCESS);
      onDone();
    } catch (failure) {
      setError(getDirectMessageError(failure, `Couldn’t ${verb.toLowerCase()} ${user.username}. Please try again.`));
      setIsPending(false);
    }
  };

  return (
    <D.Modal
      className={className}
      close={() => {
        if (!isPending) onClose();
      }}
      disableOverlayClick={isPending}
      header={`${verb} ${user.username}`}
    >
      <form onSubmit={handleSubmit}>
        <D.Body data-private="">
          <D.Description>
            {isBan
              ? `${user.username} is taken out of #${room.name} and cannot join or write in it again until the ban ends. Anyone can read a channel, so they still can.`
              : `${user.username} stays in #${room.name} and can read it, but cannot write in it until the mute ends.`}
          </D.Description>
          <D.Section>
            <D.Label id="restriction-duration">How long</D.Label>
            <S.Choices aria-labelledby="restriction-duration" role="radiogroup">
              {durations.map(({label, value}) => (
                <S.Choice
                  $isActive={value === duration}
                  aria-checked={value === duration}
                  disabled={isPending}
                  key={label}
                  onClick={() => setDuration(value)}
                  role="radio"
                  type="button"
                >
                  {label}
                </S.Choice>
              ))}
            </S.Choices>
          </D.Section>
          <D.Section>
            <D.Label>Reason</D.Label>
            <D.Field>
              <D.Input
                aria-label="Reason"
                autoComplete="off"
                disabled={isPending}
                maxLength={REASON_MAX_LENGTH}
                onChange={({target}) => setReason(target.value)}
                placeholder="Optional"
                value={reason}
              />
            </D.Field>
            <D.Description>{user.username} and the other moderators see the reason.</D.Description>
          </D.Section>
          {!!error && <D.Error role="alert">{error}</D.Error>}
          <D.Actions>
            <Button color={ButtonColor.secondary} disabled={isPending} onClick={onClose} text="Cancel" />
            <Button color={ButtonColor.danger} isSubmitting={isPending} isValid text={verb} type={ButtonType.submit} />
          </D.Actions>
        </D.Body>
      </form>
    </D.Modal>
  );
};

export default RestrictDialog;
