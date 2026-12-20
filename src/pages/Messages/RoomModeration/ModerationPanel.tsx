import {useCallback, useEffect, useRef, useState} from 'react';

import {deleteRoomMessage, dismissRoomReports, getRoomModeration, liftRoomRestriction} from 'api/rooms';
import Avatar from 'components/Avatar';
import Loader from 'components/Loader';
import {SFC} from 'types';
import {ConversationUser} from 'types/directMessages';
import {Room, RoomModeration, RoomRestriction} from 'types/rooms';
import {getTimeAgo, longDate} from 'utils/dates';
import {getDirectMessageError} from 'utils/directMessages';
import {announceRoomChange, listenForRoomChanges} from 'utils/rooms';

import * as D from '../RoomDialog/Styles';

import RestrictDialog from './RestrictDialog';
import * as S from './Styles';
import {describeAction, getMemberRank, getRestrictionEnd, getViewerRank, REPORT_REASONS} from './utils';

export interface ModerationPanelProps {
  // Something about the channel changed, which whatever shows the channel reads again
  onChanged(): void;
  room: Room;
}

const REASON_LABELS = Object.fromEntries(REPORT_REASONS.map(({label, value}) => [value, label]));

/**
 * What the moderators of a channel have to look at: the messages that were reported, who is muted or banned, and
 * what the moderators did lately. It follows the channel, so a report shows up while it is open.
 */
const ModerationPanel: SFC<ModerationPanelProps> = ({className, onChanged, room}) => {
  const [data, setData] = useState<RoomModeration | null>(null);
  const [error, setError] = useState('');
  const [hasFailed, setHasFailed] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [restricting, setRestricting] = useState<{kind: RoomRestriction['kind']; user: ConversationUser} | null>(null);
  const request = useRef<AbortController | undefined>(undefined);
  const viewerRank = getViewerRank(room);

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;

    try {
      const result = await getRoomModeration(room.id, controller.signal);
      if (controller.signal.aborted) return;
      setData(result);
      setHasFailed(false);
    } catch {
      if (!controller.signal.aborted) setHasFailed(true);
    }
  }, [room.id]);

  useEffect(() => {
    load();
    let pending: number | undefined;
    const unsubscribe = listenForRoomChanges(({change, room_id}) => {
      // A deleted message takes its reports with it
      if (room_id !== room.id || change === 'read' || pending !== undefined) return;
      pending = window.setTimeout(() => {
        pending = undefined;
        load();
      }, 300);
    });

    return () => {
      unsubscribe();
      window.clearTimeout(pending);
      request.current?.abort();
    };
  }, [load, room.id]);

  const handleAction = async (action: () => Promise<void>) => {
    if (isPending) return;
    setError('');
    setIsPending(true);

    try {
      await action();
      await load();
      onChanged();
    } catch (failure) {
      setError(getDirectMessageError(failure, 'Couldn’t save your changes. Please try again.'));
    } finally {
      setIsPending(false);
    }
  };

  const handleDelete = (messageId: number) =>
    handleAction(async () => {
      await deleteRoomMessage(room.id, messageId);
      // The conversation behind this dialog drops the message without waiting to be told
      announceRoomChange({change: 'message', changed_message_id: messageId, kind: room.kind, room_id: room.id});
    });

  const handleRestricted = () => {
    setRestricting(null);
    load();
    onChanged();
  };

  const renderLog = (log: RoomModeration['log']) => {
    if (!log.length) return <D.Description>Nothing has been moderated yet.</D.Description>;

    return log.map((action) => (
      <S.Line key={action.id}>
        <span>
          {describeAction(action)}
          {action.detail ? <S.Note>{action.detail}</S.Note> : null}
        </span>
        <S.Time dateTime={action.created_date} title={longDate(action.created_date)}>
          {getTimeAgo(action.created_date)}
        </S.Time>
      </S.Line>
    ));
  };

  const renderReports = (reports: RoomModeration['reports']) => {
    if (!reports.length) return <D.Description>No reports are waiting.</D.Description>;

    return reports.map(({message, reports: entries}) => {
      const {sender} = message;
      const images = message.images ?? [];
      const canModerate = viewerRank > getMemberRank(room, sender.id);

      return (
        <S.Card key={message.id}>
          <S.CardHead>
            <Avatar fallbackName={sender.username} size="28px" src={sender.avatar_thumbnail || sender.avatar} />
            <D.Name>{sender.username}</D.Name>
            <S.Time dateTime={message.created_date} title={longDate(message.created_date)}>
              {getTimeAgo(message.created_date)}
            </S.Time>
          </S.CardHead>
          {message.content ? <S.Quote>{message.content}</S.Quote> : null}
          {images.length ? (
            <S.Thumbs>
              {images.map(({id, image}) => (
                <S.Thumb alt="" key={id} loading="lazy" src={image} />
              ))}
            </S.Thumbs>
          ) : null}
          <S.Reasons>
            {entries.map(({details, reason, reporter}, index) => (
              <li key={index}>
                <strong>{reporter?.username ?? 'A deleted user'}</strong> · {REASON_LABELS[reason] ?? reason}
                {details ? ` · ${details}` : ''}
              </li>
            ))}
          </S.Reasons>
          <S.CardActions>
            <D.TextButton
              disabled={isPending}
              onClick={() => handleAction(() => dismissRoomReports(room.id, message.id))}
              type="button"
            >
              Dismiss
            </D.TextButton>
            {canModerate ? (
              <>
                <D.TextButton
                  disabled={isPending}
                  onClick={() => setRestricting({kind: 'mute', user: sender})}
                  type="button"
                >
                  Mute
                </D.TextButton>
                <D.TextButton
                  disabled={isPending}
                  onClick={() => setRestricting({kind: 'ban', user: sender})}
                  type="button"
                >
                  Ban
                </D.TextButton>
                <D.Remove disabled={isPending} onClick={() => handleDelete(message.id)} type="button">
                  Delete message
                </D.Remove>
              </>
            ) : null}
          </S.CardActions>
        </S.Card>
      );
    });
  };

  const renderRestrictions = (restrictions: RoomModeration['restrictions']) => {
    if (!restrictions.length) return <D.Description>Nobody is muted or banned.</D.Description>;

    return restrictions.map(({created_by, expires_date, kind, reason, user}) => (
      <S.Row key={user.id}>
        <Avatar fallbackName={user.username} size="32px" src={user.avatar_thumbnail || user.avatar} />
        <S.RowText>
          <D.Name>{user.username}</D.Name>
          <S.Note>
            {kind === 'ban' ? 'Banned' : 'Muted'} {getRestrictionEnd(expires_date)}
            {created_by ? ` by ${created_by.username}` : ''}
            {reason ? ` · ${reason}` : ''}
          </S.Note>
        </S.RowText>
        <D.TextButton
          aria-label={`${kind === 'ban' ? 'Unban' : 'Unmute'} ${user.username}`}
          disabled={isPending}
          onClick={() => handleAction(() => liftRoomRestriction(room.id, user.id))}
          type="button"
        >
          {kind === 'ban' ? 'Unban' : 'Unmute'}
        </D.TextButton>
      </S.Row>
    ));
  };

  if (!data) {
    return hasFailed ? (
      <D.Description role="alert">
        Couldn’t load the moderation of this channel.{' '}
        <D.TextButton onClick={load} type="button">
          Try again
        </D.TextButton>
      </D.Description>
    ) : (
      <D.Section aria-label="Loading moderation" role="status">
        <Loader size={20} />
      </D.Section>
    );
  }

  return (
    <>
      {!!error && <D.Error role="alert">{error}</D.Error>}
      <D.Section className={className}>
        <D.Label>
          Reports
          {data.reports.length ? <D.Count>{data.reports.length} waiting</D.Count> : null}
        </D.Label>
        {renderReports(data.reports)}
      </D.Section>
      <D.Section>
        <D.Label>Muted and banned</D.Label>
        <div>{renderRestrictions(data.restrictions)}</div>
      </D.Section>
      <D.Section>
        <D.Label>Recent activity</D.Label>
        <div>{renderLog(data.log)}</div>
      </D.Section>
      {restricting ? (
        <RestrictDialog
          kind={restricting.kind}
          onClose={() => setRestricting(null)}
          onDone={handleRestricted}
          room={room}
          user={restricting.user}
        />
      ) : null}
    </>
  );
};

export default ModerationPanel;
