import {useCallback, useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';

import AuthButtons from 'components/AuthButtons';
import {PATH_TEXAS_HOLDEM} from 'constants/paths';
import {captureGameplayEvent, getGameplayFailureReason} from 'utils/gameplayAnalytics';

import {Action, errorMessage, getRoom, performAction} from './api';
import Invitations from './Invitations';
import * as S from './Styles';
import Table from './Table';
import {Room} from './types';
import usePolling from './usePolling';

const labels = {computer: 'Computer game', private: 'Private table', public: 'Open table'};

const refreshInterval = (room: Room) => (room.mode === 'computer' ? 0 : 2000);

const Game = ({authenticated, id}: {authenticated: boolean; id: string}) => {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback((signal: AbortSignal) => getRoom(id, signal), [id]);
  const {data: room, failure, retry, setData} = usePolling(load, refreshInterval, busy);
  const navigate = useNavigate();
  const pending = useRef(false);

  useEffect(
    () => () => {
      pending.current = false;
    },
    [],
  );

  const submit = async (action: Action) => {
    if (pending.current || !room) return false;
    pending.current = true;
    setBusy(true);
    setError('');
    const event = ['invite', 'deal', 'join', 'decline', 'revoke', 'leave'].includes(action.action)
      ? action.action
      : 'move';
    captureGameplayEvent('game_action_requested', 'texas_holdem', {action: event});
    try {
      const updated = await performAction(room, action);
      if (!pending.current) return false;
      if (!updated) navigate(PATH_TEXAS_HOLDEM.HOME, {replace: true});
      else setData(updated);
      return true;
    } catch (reason) {
      if (!pending.current) return false;
      captureGameplayEvent('game_action_failed', 'texas_holdem', {
        action: event,
        reason: getGameplayFailureReason(reason),
      });
      setError(errorMessage(reason));
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  if (!room)
    return failure ? (
      <S.Panel>
        <h2>Table unavailable</h2>
        <p role="alert">{failure}</p>
        {!authenticated && <AuthButtons analyticsSource="game_match" />}
        <S.Button onClick={retry} type="button">
          Try again
        </S.Button>
      </S.Panel>
    ) : (
      <p role="status">Opening the table…</p>
    );

  const {hand, is_host: host, viewer} = room;
  const joining = viewer === null;
  const canInvite = host && room.mode !== 'computer' && room.status !== 'playing';
  const canJoin = room.status !== 'playing' && (room.invited || room.available > 0);

  return (
    <S.Game className="ph-no-capture" data-private>
      <S.Row>
        <div>
          <S.Kicker>Texas Hold’em</S.Kicker>
          <S.Heading as="h1">{labels[room.mode]}</S.Heading>
        </div>
        {!joining && !confirming && (
          <S.TextButton onClick={() => setConfirming(true)} type="button">
            Leave table
          </S.TextButton>
        )}
      </S.Row>
      {confirming && (
        <S.Row>
          <span>Leave and give up your seat and chips?</span>
          <S.TextButton disabled={busy} onClick={() => setConfirming(false)} type="button">
            Stay
          </S.TextButton>
          <S.Button disabled={busy} onClick={() => submit({action: 'leave'})} type="button">
            Confirm leave
          </S.Button>
        </S.Row>
      )}
      {(failure || error) && (
        <S.Alert role="alert">
          {failure || error}{' '}
          {failure && (
            <button onClick={retry} type="button">
              Retry
            </button>
          )}
        </S.Alert>
      )}
      {joining ? (
        <S.Panel>
          <h2>{room.invited ? `${room.host.username} invited you to play` : `${room.host.username}’s table`}</h2>
          <p>{room.count} of 6 seated · Start with 1,000 play chips · Blinds 5 / 10</p>
          {!canJoin && (
            <p>
              {room.status === 'playing'
                ? 'A hand is in progress. You can join when it ends.'
                : 'There are no open seats.'}
            </p>
          )}
          <S.Row>
            <S.Button $primary disabled={busy || !canJoin} onClick={() => submit({action: 'join'})} type="button">
              Join table
            </S.Button>
            {room.invited && (
              <S.TextButton disabled={busy} onClick={() => submit({action: 'decline'})} type="button">
                Decline
              </S.TextButton>
            )}
          </S.Row>
        </S.Panel>
      ) : (
        <>
          {hand && (
            <Table
              busy={busy}
              onDeal={() => submit({action: 'deal'})}
              onMove={(action, amount) => submit({action, amount})}
              room={{...room, hand, viewer}}
            />
          )}
          {(!hand || canInvite) && (
            <S.Columns>
              {!hand && (
                <S.Panel>
                  <S.Kicker>{room.count} of 6 seated</S.Kicker>
                  <h2>At the table</h2>
                  <div aria-live="polite">
                    {room.players
                      .filter(({left}) => !left)
                      .map((player) => (
                        <S.Row key={player.id}>
                          <strong>{player.username}</strong>
                          {player.id === room.host.id && <span>Host</span>}
                        </S.Row>
                      ))}
                  </div>
                  {host ? (
                    <>
                      <p>
                        {room.can_deal ? 'Deal when everyone is ready.' : 'At least two players are needed to start.'}{' '}
                        {room.mode === 'public'
                          ? 'Other members can find this table in the lobby.'
                          : 'Only invited members can join.'}
                      </p>
                      <S.Button
                        $primary
                        disabled={busy || !room.can_deal}
                        onClick={() => submit({action: 'deal'})}
                        type="button"
                      >
                        {room.hand_number ? 'Deal next hand' : 'Deal first hand'}
                      </S.Button>
                    </>
                  ) : (
                    <p>Waiting for {room.host.username} to deal.</p>
                  )}
                </S.Panel>
              )}
              {canInvite && <Invitations busy={busy} onAction={submit} room={room} />}
            </S.Columns>
          )}
          {hand && room.count === 1 && <p>Invite another player to continue.</p>}
        </>
      )}
    </S.Game>
  );
};

export default Game;
