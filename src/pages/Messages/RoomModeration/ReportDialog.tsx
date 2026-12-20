import {FormEvent, useState} from 'react';

import {reportRoomMessage} from 'api/rooms';
import Button, {ButtonColor, ButtonType} from 'components/Button';
import {ToastType} from 'enums';
import {SFC} from 'types';
import {Room, RoomReportReason} from 'types/rooms';
import {getDirectMessageError} from 'utils/directMessages';
import {displayToast} from 'utils/toasts';

import * as D from '../RoomDialog/Styles';

import * as S from './Styles';
import {REPORT_REASONS} from './utils';

export interface ReportDialogProps {
  // What the message says, so it is plain which one is reported
  content: string;
  messageId: number;
  onClose(): void;
  room: Room;
  username: string;
}

const DETAILS_MAX_LENGTH = 300;

/** Where a reader of a channel asks its moderators to look at a message. */
const ReportDialog: SFC<ReportDialogProps> = ({className, content, messageId, onClose, room, username}) => {
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [reason, setReason] = useState<RoomReportReason | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isPending || !reason) return;
    setError('');
    setIsPending(true);

    try {
      await reportRoomMessage(room.id, messageId, {details: details.trim(), reason});
      displayToast(`Reported to the moderators of #${room.name}`, ToastType.SUCCESS);
      onClose();
    } catch (failure) {
      setError(getDirectMessageError(failure, 'Couldn’t send your report. Please try again.'));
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
      header="Report message"
    >
      <form onSubmit={handleSubmit}>
        <D.Body data-private="">
          <D.Description>
            The moderators of #{room.name} will look at this message of {username}. They see who reported it.
          </D.Description>
          <S.Quote>{content || 'A message with images'}</S.Quote>
          <D.Section>
            <D.Label id="report-reason">What is wrong with it?</D.Label>
            <S.Choices aria-labelledby="report-reason" role="radiogroup">
              {REPORT_REASONS.map(({label, value}) => (
                <S.Choice
                  $isActive={value === reason}
                  aria-checked={value === reason}
                  disabled={isPending}
                  key={value}
                  onClick={() => setReason(value)}
                  role="radio"
                  type="button"
                >
                  {label}
                </S.Choice>
              ))}
            </S.Choices>
          </D.Section>
          <D.Section>
            <D.Label>Details</D.Label>
            <S.Textarea
              aria-label="Details"
              disabled={isPending}
              maxLength={DETAILS_MAX_LENGTH}
              onChange={({target}) => setDetails(target.value)}
              placeholder="Optional"
              value={details}
            />
          </D.Section>
          {!!error && <D.Error role="alert">{error}</D.Error>}
          <D.Actions>
            <Button color={ButtonColor.secondary} disabled={isPending} onClick={onClose} text="Cancel" />
            <Button isSubmitting={isPending} isValid={!!reason} text="Report" type={ButtonType.submit} />
          </D.Actions>
        </D.Body>
      </form>
    </D.Modal>
  );
};

export default ReportDialog;
