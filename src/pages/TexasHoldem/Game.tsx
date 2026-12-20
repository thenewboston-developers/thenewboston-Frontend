import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ChevronLeft, ListOrdered, LogOut, Volume2, VolumeX, Zap} from 'lucide-react';

import useTableSounds from 'components/Casino/useTableSounds';
import {PATH_TEXAS_HOLDEM} from 'constants/paths';
import {captureGameplayEvent, getGameplayFailureReason} from 'utils/gameplayAnalytics';

import {Action, errorMessage, getRoom, performAction} from './api';
import Invitations from './Invitations';
import Rankings from './Rankings';
import * as S from './Styles';
import Table from './Table';
import {readFlag, STORAGE, writeFlag} from './theme';
import {Room} from './types';
import usePolling from './usePolling';
import WaitingRoom from './WaitingRoom';

const labels = {computer: 'Computer game', private: 'Private table', public: 'Open table'};

const refreshInterval = (room: Room) => (room.mode === 'computer' ? 0 : 1500);

const Game = ({authenticated, id}: {authenticated: boolean; id: string}) => {
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'hands' | 'leave' | null>(null);
  const [error, setError] = useState('');
  const [fast, setFast] = useState(() => readFlag(STORAGE.fast));
  const load = useCallback((signal: AbortSignal) => getRoom(id, signal), [id]);
  const {data: room, failure, retry, setData} = usePolling(load, refreshInterval, busy);
  const {soundEnabled, sounds, toggleSound} = useTableSounds(STORAGE.sound, {previewOnEnable: true});
  const navigate = useNavigate();
  const pending = useRef(false);
  const search = useRef<HTMLInputElement>(null);

  const tableSounds = useMemo(
    () => ({
      card: sounds.card,
      chip: sounds.chip,
      chips: sounds.chips,
      knock: sounds.flip,
      lose: sounds.lose,
      sweep: sounds.sweep,
      turn: sounds.push,
      win: sounds.win,
    }),
    [sounds],
  );

  useEffect(
    () => () => {
      pending.current = false;
    },
    [],
  );

  // A message about a move that failed clears itself, so it never has to be dismissed
  useEffect(() => {
    if (!error) return undefined;
    const timer = setTimeout(() => setError(''), 7000);
    return () => clearTimeout(timer);
  }, [error]);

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

  const back = (
    <S.Back aria-label="Poker lobby" to={PATH_TEXAS_HOLDEM.HOME}>
      <ChevronLeft aria-hidden size={17} /> <span>Poker lobby</span>
    </S.Back>
  );

  if (!room)
    return (
      <S.Game>
        <S.Bar>{back}</S.Bar>
        {failure ? (
          <S.Panel>
            <h2>Table unavailable</h2>
            <p role="alert">{failure}</p>
            {!authenticated && <S.AuthButtons analyticsSource="game_match" />}
            <S.Button onClick={retry} type="button">
              Try again
            </S.Button>
          </S.Panel>
        ) : (
          <p role="status">Opening the table…</p>
        )}
      </S.Game>
    );

  const {hand, is_host: host, viewer} = room;
  const seated = viewer !== null;
  const canInvite = host && room.mode !== 'computer' && room.status !== 'playing';
  const playing = seated && !!hand;
  const strength = playing ? hand.seats[viewer]?.hand?.category : undefined;

  const toggleFast = () => {
    writeFlag(STORAGE.fast, String(!fast));
    setFast(!fast);
  };

  const invite = () => {
    search.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
    search.current?.focus({preventScroll: true});
  };

  return (
    <S.Game className="ph-no-capture" data-private>
      <S.Bar>
        {back}
        <S.Title>
          <h1>{labels[room.mode]}</h1>
          <span>No-limit · Blinds 5 / 10 · Play chips</span>
        </S.Title>
        <S.Tools>
          <S.Tool
            aria-label="Game sound"
            aria-pressed={soundEnabled}
            onClick={toggleSound}
            title={soundEnabled ? 'Turn game sound off' : 'Turn game sound on'}
            type="button"
          >
            {soundEnabled ? <Volume2 aria-hidden size={17} /> : <VolumeX aria-hidden size={17} />}
          </S.Tool>
          <S.Tool
            aria-label="Fast play"
            aria-pressed={fast}
            onClick={toggleFast}
            title={fast ? 'Play at the normal pace' : 'Play each hand faster'}
            type="button"
          >
            <Zap aria-hidden size={17} />
          </S.Tool>
          <S.Tool onClick={() => setDialog('hands')} title="Poker hands, strongest first" type="button">
            <ListOrdered aria-hidden size={17} /> <span>Hands</span>
          </S.Tool>
          {seated && (
            <S.Tool
              aria-expanded={dialog === 'leave'}
              aria-label="Leave table"
              onClick={() => setDialog(dialog === 'leave' ? null : 'leave')}
              type="button"
            >
              <LogOut aria-hidden size={17} /> <span>Leave</span>
            </S.Tool>
          )}
        </S.Tools>
        {dialog === 'leave' && (
          <S.Confirm role="group">
            <p>
              {room.mode === 'computer'
                ? 'Leave and end this game? Your chips are not kept.'
                : 'Leave and give up your seat and chips?'}
            </p>
            <div>
              <S.TextButton disabled={busy} onClick={() => setDialog(null)} type="button">
                Stay
              </S.TextButton>
              <S.Danger disabled={busy} onClick={() => submit({action: 'leave'})} type="button">
                Confirm leave
              </S.Danger>
            </div>
          </S.Confirm>
        )}
      </S.Bar>
      <S.TableWrap>
        {(failure || error) && (
          <S.Toast role="alert">
            {failure || error}
            {failure && (
              <button onClick={retry} type="button">
                Retry
              </button>
            )}
          </S.Toast>
        )}
        {playing ? (
          <Table
            busy={busy}
            fast={fast}
            onDeal={() => submit({action: 'deal'})}
            onMove={(action, amount) => submit({action, amount})}
            room={{...room, hand, viewer}}
            sounds={tableSounds}
          />
        ) : (
          <WaitingRoom busy={busy} onAction={submit} onInvite={invite} room={room} />
        )}
      </S.TableWrap>
      {canInvite && <Invitations busy={busy} onAction={submit} room={room} searchRef={search} />}
      {dialog === 'hands' && (
        <S.Dialog close={() => setDialog(null)} header="Poker hands">
          <S.Sheet>
            <Rankings current={strength} />
          </S.Sheet>
        </S.Dialog>
      )}
    </S.Game>
  );
};

export default Game;
