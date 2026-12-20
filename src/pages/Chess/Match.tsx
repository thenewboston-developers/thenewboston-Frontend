import {useCallback, useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate, useParams} from 'react-router-dom';

import {getChessMatch, performChessAction} from 'api/chess';
import AuthButtons from 'components/AuthButtons';
import ComputerRewardNotice from 'components/ComputerRewardNotice';
import GameResultPanel, {GameResultActions, GameResultNote, getGameResultOutcome} from 'components/GameResultPanel';
import GameSoundToggle from 'components/GameSoundToggle';
import Loader from 'components/Loader';
import {getAllUserWallets} from 'dispatchers/wallets';
import {useIsAuthenticated} from 'hooks';
import useArcadeSounds, {ArcadeSound} from 'hooks/useArcadeSounds';
import useGameEventSounds from 'hooks/useGameEventSounds';
import {getSelf} from 'selectors/state';
import {upsertChessMatch} from 'store/chess';
import {AppDispatch, RootState} from 'types';
import {ChessAction, ChessDifficulty, ChessMatch, ChessSide, ChessState} from 'types/chess';
import {isCancellationError} from 'utils/errors';
import {hasGuestGameSession, isCurrentGuestGame} from 'utils/guestGames';

import Board from './Board';
import * as B from './BoardStyles';
import Piece from './Piece';
import Rules from './Rules';
import * as S from './Styles';
import {formatClock, getErrorMessage, getOpponent, getPlayerName, getPlayerSide, SIDE_LABELS} from './utils';

const CLOSED_STATUSES = ['finished', 'cancelled', 'declined', 'expired'];
const DIFFICULTY_LABELS: Record<ChessDifficulty, string> = {easy: 'Easy', hard: 'Hard', normal: 'Normal'};
const RESULT_LABELS: Record<string, string> = {
  checkmate: 'Checkmate',
  fifty_move_rule: 'Fifty-move rule',
  insufficient_material: 'Insufficient mating material',
  resignation: 'Resignation',
  stalemate: 'Stalemate',
  threefold_repetition: 'Threefold repetition',
  timeout: 'Time expired',
};

const COMPUTER_POLL_DELAY = 600;
const HIDDEN_POLL_DELAY = 10000;
const POLL_DELAY = 2000;

const isComputerToMove = (match: ChessMatch): boolean => {
  return match.mode === 'computer' && match.status === 'active' && !!match.active_side && !match[match.active_side];
};

// Only the running clock needs to repaint between server updates.
const Countdown = ({deadline}: {deadline: number}) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  return <>{formatClock(deadline - now)}</>;
};

const Match = () => {
  const [actionError, setActionError] = useState('');
  const [busyAction, setBusyAction] = useState<ChessAction | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [resigning, setResigning] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [serverOffset, setServerOffset] = useState(0);
  const {matchId} = useParams();
  const {playSound, soundEnabled, toggleSound, unlockSound} = useArcadeSounds('chess');
  const actionGeneration = useRef(0);
  const actionLock = useRef(false);
  const currentViewer = useRef('');
  const dispatch = useDispatch<AppDispatch>();
  const historyRef = useRef<HTMLDivElement>(null);
  const id = Number(matchId);
  const isAuthenticated = useIsAuthenticated();
  const live = useRef(true);
  const matchSnapshot = useSelector((state: RootState) => (state.chess as ChessState | undefined)?.matchesById[id]);
  const navigate = useNavigate();
  const pollSoon = useRef<(() => void) | null>(null);
  const self = useSelector(getSelf);
  const isGuestSession = !isAuthenticated && hasGuestGameSession();
  // A cached guest game is only shown to the guest session that owns it.
  const privateInvitation =
    matchSnapshot && ['pending', 'expired', 'cancelled', 'declined'].includes(matchSnapshot.status);
  const canSeeMatch = matchSnapshot?.guest_mode
    ? isGuestSession && isCurrentGuestGame(matchSnapshot)
    : !privateInvitation || (isAuthenticated && getPlayerSide(matchSnapshot, self.id));
  const match = canSeeMatch ? matchSnapshot : undefined;
  const status = match?.status;
  const viewerKey = `${id}:${isAuthenticated}:${self.id}`;
  currentViewer.current = viewerKey;

  const memberSide = isAuthenticated && match ? getPlayerSide(match, self.id) : null;
  const side = match?.guest_mode && isGuestSession ? (match.your_side ?? null) : memberSide;
  const isParticipant = !!side;
  const canAct = isParticipant && !busyAction && !loadError && !isLoading;
  const perspective = side ?? 'white';
  const isHost = !!match && side === match.host_side;
  const isMyTurn = !!side && match?.active_side === side;
  const canMove = canAct && isMyTurn && match?.status === 'active';
  const modeLabel = match?.mode === 'computer' ? `${DIFFICULTY_LABELS[match.difficulty]} computer` : 'Head to head';

  const {observeSoundEvents, resetSoundEvents} = useGameEventSounds<ChessMatch>(playSound, (previous, next) => {
    const sounds: ArcadeSound[] = [];
    if (next.last_move && next.move_count > previous.move_count) {
      const {san} = next.last_move;
      if (san.includes('=')) sounds.push('promote');
      else sounds.push(san.includes('x') ? 'capture' : 'move');
    }
    if (
      next.status === 'finished' &&
      next.winner &&
      (next.guest_mode ? next.winner === next.your_side : isAuthenticated && next[next.winner]?.id === self.id)
    )
      sounds.push('win');
    return sounds;
  });

  const receiveMatch = useCallback(
    (data: ChessMatch, silent = false) => {
      observeSoundEvents(data, silent);
      dispatch(upsertChessMatch(data));
      setServerOffset(Date.parse(data.server_time) - Date.now());
      setLoadError('');
    },
    [dispatch, observeSoundEvents],
  );

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  useEffect(() => {
    // A different match or viewer makes any request still in flight irrelevant.
    actionGeneration.current += 1;
    actionLock.current = false;
    setBusyAction(null);
    resetSoundEvents();
    let hydrateSounds = true;
    const controller = new AbortController();
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    let pollGeneration = 0;
    setIsLoading(true);
    setResigning(false);
    setActionError('');
    const load = async () => {
      pollGeneration += 1;
      const poll = pollGeneration;
      let delay = POLL_DELAY;
      let shouldPoll = true;
      try {
        if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid match');
        const data = await getChessMatch(id, controller.signal);
        shouldPoll = !CLOSED_STATUSES.includes(data.status);
        if (isComputerToMove(data)) delay = COMPUTER_POLL_DELAY;
        if (mounted && poll === pollGeneration) {
          receiveMatch(data, hydrateSounds);
          hydrateSounds = false;
        }
      } catch (error) {
        hydrateSounds = true;
        if (mounted && poll === pollGeneration && !isCancellationError(error)) setLoadError(getErrorMessage(error));
      } finally {
        if (mounted && poll === pollGeneration) {
          setIsLoading(false);
          if (shouldPoll) timer = setTimeout(load, document.hidden ? HIDDEN_POLL_DELAY : delay);
        }
      }
    };
    pollSoon.current = () => {
      pollGeneration += 1;
      clearTimeout(timer);
      timer = setTimeout(load, COMPUTER_POLL_DELAY);
    };
    load();
    return () => {
      mounted = false;
      pollSoon.current = null;
      controller.abort();
      clearTimeout(timer);
    };
  }, [id, isAuthenticated, receiveMatch, resetSoundEvents, retryKey, self.id]);

  useEffect(() => {
    const list = historyRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [id, match?.history?.length]);

  useEffect(() => {
    setResigning(false);
  }, [match?.version]);

  useEffect(() => {
    if (isAuthenticated && status && CLOSED_STATUSES.includes(status)) {
      dispatch(getAllUserWallets()).catch(() => undefined);
    }
  }, [dispatch, id, isAuthenticated, status]);

  const handleAction = async (action: ChessAction, data: {move?: string} = {}) => {
    if (!match || !canAct || actionLock.current) return;
    unlockSound();
    actionGeneration.current += 1;
    const generation = actionGeneration.current;
    const isCurrent = () =>
      live.current && currentViewer.current === viewerKey && actionGeneration.current === generation;
    actionLock.current = true;
    setBusyAction(action);
    setActionError('');
    try {
      const updated = await performChessAction(match, action, data);
      if (!isCurrent()) return;
      receiveMatch(updated);
      // The computer answers within a moment, so do not wait for the regular poll to show its move.
      if (isComputerToMove(updated)) pollSoon.current?.();
      if (isAuthenticated && (action === 'accept' || action === 'rematch') && updated.stake_amount) {
        dispatch(getAllUserWallets()).catch(() => undefined);
      }
      if (action === 'rematch') navigate(`/chess/matches/${updated.id}`);
    } catch (error) {
      if (!isCurrent()) return;
      setActionError(getErrorMessage(error));
      try {
        const refreshed = await getChessMatch(id);
        if (isCurrent()) receiveMatch(refreshed, true);
      } catch (refreshError) {
        if (isCurrent()) setLoadError(getErrorMessage(refreshError));
      }
    } finally {
      if (generation === actionGeneration.current) actionLock.current = false;
      if (isCurrent()) {
        setBusyAction(null);
        setResigning(false);
      }
    }
  };

  const handleMove = (move: string) => {
    if (canMove) handleAction('move', {move});
  };

  const renderClock = (playerSide: ChessSide) => {
    if (!match) return '';
    const stored = playerSide === 'black' ? match.clock_black_ms : match.clock_white_ms;
    if (match.status !== 'active' || match.active_side !== playerSide || !match.turn_started_at) {
      return formatClock(stored);
    }
    return <Countdown deadline={Date.parse(match.turn_started_at) + stored - serverOffset} />;
  };

  const renderPending = () => {
    if (!match || match.status !== 'pending') return null;
    const acceptLabel = match.stake_amount
      ? `Accept · ${match.stake_amount.toLocaleString()} TNB`
      : 'Accept free match';
    const expiry = match.expires_at ? Date.parse(match.expires_at) - serverOffset : 0;
    const host = getPlayerName(match, match.host_side);
    return (
      <S.Panel>
        <S.TitleSmall>
          {isParticipant && !isHost ? `A challenge from ${host}` : 'Waiting for your opponent'}
        </S.TitleSmall>
        <S.Detail>
          {host} challenged {getPlayerName(match, getOpponent(match.host_side))} to a game of Chess,{' '}
          {Math.round(match.time_limit_seconds / 60)} minutes per player.
          {side && ` You play ${SIDE_LABELS[side].toLowerCase()}. White moves first.`}
        </S.Detail>
        <S.Stat>
          <span>Stake per player</span>
          <strong>{match.stake_amount.toLocaleString()} TNB</strong>
        </S.Stat>
        <S.Stat>
          <span>Prize when accepted</span>
          <strong>{(match.stake_amount * 2).toLocaleString()} TNB</strong>
        </S.Stat>
        <S.Stat>
          <span>Challenge expires in</span>
          <strong>
            <Countdown deadline={expiry} />
          </strong>
        </S.Stat>
        <S.Small>
          {match.stake_amount > 0
            ? 'Accepting locks your stake until this match ends. The winner takes both stakes and a draw returns them. An expired, declined, or cancelled challenge refunds the challenger.'
            : 'This is a free match. No coins will be taken.'}
        </S.Small>
        <S.Actions style={{marginTop: 20}}>
          {isParticipant && !isHost && (
            <>
              <S.Button disabled={!canAct} onClick={() => handleAction('accept')} type="button">
                {busyAction === 'accept' ? 'Accepting…' : acceptLabel}
              </S.Button>
              <S.Button $secondary disabled={!canAct} onClick={() => handleAction('decline')} type="button">
                Decline
              </S.Button>
            </>
          )}
          {isParticipant && isHost && (
            <S.Button $secondary disabled={!canAct} onClick={() => handleAction('cancel')} type="button">
              Cancel challenge
            </S.Button>
          )}
        </S.Actions>
      </S.Panel>
    );
  };

  const renderPlayer = (playerSide: ChessSide) => {
    if (!match) return null;
    const active = match.active_side === playerSide;
    return (
      <B.Player>
        <Piece piece={playerSide === 'white' ? 'K' : 'k'} />
        <strong>
          {getPlayerName(match, playerSide)}
          {side === playerSide && ' (you)'}
        </strong>
        <B.Clock $active={active} aria-label={SIDE_LABELS[playerSide] + ' time remaining'} role="timer">
          {renderClock(playerSide)}
        </B.Clock>
      </B.Player>
    );
  };

  const renderResult = () => {
    if (!match || match.status !== 'finished') return null;
    const rematchLabel = match.mode === 'computer' ? 'Play again' : 'Offer rematch';
    const {winner} = match;
    return (
      <S.ResultWrap>
        <GameResultPanel
          description={
            match.result_reason === 'timeout' && !winner
              ? 'Time expired with insufficient mating material'
              : (RESULT_LABELS[match.result_reason] ?? 'Game complete')
          }
          game="Chess"
          outcome={getGameResultOutcome(winner, side)}
          title={winner ? `${getPlayerName(match, winner)} wins` : 'The game is a draw'}
        >
          {match.mode === 'computer' && isParticipant && (
            <ComputerRewardNotice guest={match.guest_mode} reward={match.computer_reward} />
          )}
          {match.prize_pool_total > 0 && (
            <strong>
              {winner
                ? `${match.prize_pool_total.toLocaleString()} TNB prize paid to ${getPlayerName(match, winner)}.`
                : `Each player’s ${match.stake_amount.toLocaleString()} TNB stake was returned.`}
            </strong>
          )}
          {isParticipant && (
            <GameResultActions>
              <S.Button disabled={!canAct} onClick={() => handleAction('rematch')} type="button">
                {busyAction === 'rematch' ? 'Creating…' : rematchLabel}
              </S.Button>
              <S.TextLink to="/chess/home">Back to the lobby</S.TextLink>
            </GameResultActions>
          )}
          {match.mode === 'human' && isParticipant && (
            <GameResultNote>
              A rematch keeps the stake and time, and swaps colors. Both players must agree again.
            </GameResultNote>
          )}
        </GameResultPanel>
      </S.ResultWrap>
    );
  };

  const renderTurn = () => {
    if (!match || match.status !== 'active' || !match.active_side) return null;
    const mover = getPlayerName(match, match.active_side);
    const moverColor = SIDE_LABELS[match.active_side];
    let description = `Waiting for ${mover} to move.`;
    if (isComputerToMove(match)) description = 'The computer is thinking…';
    if (isMyTurn) description = 'Select a piece to see legal moves.';
    if (busyAction === 'move') description = 'Sending your move…';
    return (
      <div aria-live="polite">
        <S.Actions>
          <strong>{isMyTurn ? `Your turn · ${moverColor}` : `${mover}’s turn · ${moverColor}`}</strong>
          {match.in_check && <S.Badge>Check</S.Badge>}
        </S.Actions>
        <S.Small>{description}</S.Small>
      </div>
    );
  };

  if (!match && isLoading)
    return (
      <S.Container>
        <S.Status role="status">
          <Loader />
          <S.Detail>Setting the board…</S.Detail>
        </S.Status>
      </S.Container>
    );
  if (!match)
    return (
      <S.Container>
        <S.TextLink to="/chess/home">← Chess lobby</S.TextLink>
        <S.Error role="alert">{loadError || 'This match could not be found.'}</S.Error>
        <S.Button onClick={() => setRetryKey((key) => key + 1)} type="button">
          Try again
        </S.Button>
      </S.Container>
    );

  const history = match.history ?? [];
  const showBoard = match.status === 'active' || match.status === 'finished';

  return (
    <S.Container>
      <S.Navigation>
        <S.TextLink to="/chess/home">← Chess lobby</S.TextLink>
        <S.Badge>
          {isParticipant ? modeLabel : 'Spectating'} · {Math.round(match.time_limit_seconds / 60)} min
          {match.stake_amount > 0 && ` · ${match.stake_amount.toLocaleString()} TNB each`}
        </S.Badge>
        <S.SoundControls>
          <GameSoundToggle onToggle={toggleSound} soundEnabled={soundEnabled} />
        </S.SoundControls>
      </S.Navigation>
      {loadError && (
        <S.Error role="alert">
          Connection interrupted. {loadError} Controls will return when the board reconnects.
        </S.Error>
      )}
      {actionError && <S.Error role="alert">{actionError}</S.Error>}
      {!isAuthenticated && !isParticipant && (
        <S.Status>
          <S.Detail>You’re watching this match. Play the computer for free or sign in to challenge a player.</S.Detail>
          <AuthButtons />
        </S.Status>
      )}
      <S.MatchGrid>
        <S.MatchMain>
          {renderPending()}
          {['cancelled', 'declined', 'expired'].includes(match.status) && (
            <S.Result>
              <S.TitleSmall>Challenge {match.status}</S.TitleSmall>
              <S.Detail>
                {match.stake_amount ? 'The challenger’s stake has been refunded.' : 'No coins were taken.'}
              </S.Detail>
              <S.TextLink to="/chess/home">Find your next match →</S.TextLink>
            </S.Result>
          )}
          {renderResult()}
          {showBoard && (
            <B.Frame>
              {renderPlayer(getOpponent(perspective))}
              <Board
                board={match.board}
                check={match.in_check ? (match.active_side ?? (match.winner && getOpponent(match.winner))) : null}
                key={viewerKey + ':' + match.version}
                lastMove={match.last_move?.move}
                legalMoves={match.legal_moves}
                onMove={canMove ? handleMove : undefined}
                perspective={perspective}
              />
              {renderPlayer(perspective)}
            </B.Frame>
          )}
        </S.MatchMain>
        <S.Sidebar>
          {showBoard && (
            <S.Panel>
              {renderTurn()}
              <S.Stat>
                <span>Move history</span>
                <strong>{match.last_move?.san ?? 'White moves first'}</strong>
              </S.Stat>
              {history.length > 0 && (
                <B.History aria-label="Move history" ref={historyRef} role="region" tabIndex={0}>
                  {history.map(
                    (move, index) =>
                      index % 2 === 0 && (
                        <div key={index}>
                          <span>{index / 2 + 1}.</span>
                          <span>{move}</span>
                          {history[index + 1] && <span>{history[index + 1]}</span>}
                        </div>
                      ),
                  )}
                </B.History>
              )}
              {match.stake_amount > 0 && (
                <S.Stat>
                  <span>Match prize</span>
                  <strong>{match.prize_pool_total.toLocaleString()} TNB</strong>
                </S.Stat>
              )}
            </S.Panel>
          )}
          {isParticipant && match.status === 'active' && (
            <S.Panel>
              {resigning ? (
                <>
                  <S.TitleSmall>Concede the match?</S.TitleSmall>
                  <S.Detail>
                    Your opponent wins the match
                    {match.stake_amount ? ` and the ${match.prize_pool_total.toLocaleString()} TNB prize` : ''}.
                  </S.Detail>
                  <S.Actions style={{marginTop: 16}}>
                    <S.Button $danger disabled={!canAct} onClick={() => handleAction('resign')} type="button">
                      Concede match
                    </S.Button>
                    <S.Button $secondary disabled={!!busyAction} onClick={() => setResigning(false)} type="button">
                      Keep playing
                    </S.Button>
                  </S.Actions>
                </>
              ) : (
                <S.Button $secondary disabled={!canAct} onClick={() => setResigning(true)} type="button">
                  Resign match
                </S.Button>
              )}
            </S.Panel>
          )}
        </S.Sidebar>
      </S.MatchGrid>
      <Rules />
    </S.Container>
  );
};

export default Match;
