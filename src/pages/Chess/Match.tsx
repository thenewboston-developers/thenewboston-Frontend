import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate, useParams} from 'react-router-dom';
import {mdiArrowLeft, mdiFlagOutline, mdiSwapVertical} from '@mdi/js';
import Icon from '@mdi/react';

import {getChessMatch, performChessAction} from 'api/chess';
import ComputerRewardNotice from 'components/ComputerRewardNotice';
import GameResultPanel, {GameResultActions, GameResultNote, getGameResultOutcome} from 'components/GameResultPanel';
import GameSoundToggle from 'components/GameSoundToggle';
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
import Clock, {useTimeLeft} from './Clock';
import {applyMove, boardKey, capturedBy, capturedFromBoard, INITIAL_BOARD, materialBalance, replay} from './engine';
import * as M from './MatchStyles';
import MoveList from './MoveList';
import Piece from './Piece';
import PlayerBar, {PlayerFace} from './PlayerBar';
import Rules from './Rules';
import * as S from './Styles';
import {
  formatClock,
  formatMinutes,
  formatRatingDelta,
  getErrorMessage,
  getOpponent,
  getPlayerName,
  getPlayerSide,
  POOL_LABELS,
  RESULT_LABELS,
  SIDE_LABELS,
} from './utils';

const CLOSED_STATUSES = ['finished', 'cancelled', 'declined', 'expired'];
const DIFFICULTY_LABELS: Record<ChessDifficulty, string> = {easy: 'Easy', hard: 'Hard', normal: 'Normal'};

const COMPUTER_POLL_DELAY = 600;
const HIDDEN_POLL_DELAY = 10000;
const NOTICE_TIME = 7000;
const POLL_DELAY = 2000;
const RIBBON_TIME = 3200;

// A move the player just made, shown at once while the server confirms it
interface PendingMove {
  // When the move was made, by this device's clock
  at: number;
  board: string[];
  captured: string;
  // What the mover's clock showed as the move was made
  left: number;
  matchId: number;
  move: string;
  // The version of the match the move was played on
  version: number;
}

const isComputerToMove = (match: ChessMatch): boolean => {
  return match.mode === 'computer' && match.status === 'active' && !!match.active_side && !match[match.active_side];
};

const isTyping = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName);
};

// How long a challenge has left, as a time and as a bar that drains
const ChallengeExpiry = ({deadline, sentAt}: {deadline: number; sentAt: number}) => {
  const left = useTimeLeft(deadline);
  const share = deadline > sentAt ? Math.min(1, left / (deadline - sentAt)) : 0;
  return (
    <>
      <M.Stat>
        <span>Challenge expires in</span>
        <strong>{formatClock(left)}</strong>
      </M.Stat>
      <M.Expiry aria-hidden>
        <span style={{width: `${share * 100}%`}} />
      </M.Expiry>
    </>
  );
};

const Match = () => {
  const [actionError, setActionError] = useState('');
  const [busyAction, setBusyAction] = useState<ChessAction | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [optimistic, setOptimistic] = useState<PendingMove | null>(null);
  const [resigning, setResigning] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [ribbon, setRibbon] = useState(false);
  const [serverOffset, setServerOffset] = useState(0);
  // How many moves into the game the board shows, or null to follow the game as it is played
  const [viewPly, setViewPly] = useState<number | null>(null);
  const {matchId} = useParams();
  const {playSound, soundEnabled, toggleSound, unlockSound} = useArcadeSounds('chess');
  const actionGeneration = useRef(0);
  const actionLock = useRef(false);
  const currentViewer = useRef('');
  const dispatch = useDispatch<AppDispatch>();
  // The version a move was played on once its sound has been heard, so the server's echo stays quiet
  const heardMove = useRef<number | null>(null);
  const id = Number(matchId);
  const isAuthenticated = useIsAuthenticated();
  const live = useRef(true);
  const matchSnapshot = useSelector((state: RootState) => (state.chess as ChessState | undefined)?.matchesById[id]);
  const navigate = useNavigate();
  const pollSoon = useRef<(() => void) | null>(null);
  const seenStatus = useRef<{id: number; status: string} | null>(null);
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
  const isHost = !!match && side === match.host_side;
  const pending =
    optimistic && match && optimistic.matchId === match.id && optimistic.version === match.version ? optimistic : null;
  const isMyTurn = !!side && match?.active_side === side && !pending;
  const canMove = canAct && isMyTurn && match?.status === 'active';
  const board = match?.board;
  const history = match?.history;
  const moves = match?.moves;
  const modeLabel = match?.ratings ? `Rated ${POOL_LABELS[match.ratings.pool]}` : 'Head to head';
  const total = history?.length ?? 0;

  // Every earlier position, when the moves that led to this one are all known
  const plies = useMemo(() => {
    if (!board || !moves || moves.length !== total) return null;
    try {
      const played = replay(moves);
      const last = played.length ? played[played.length - 1].board : INITIAL_BOARD;
      return boardKey(last) === boardKey(board) ? played : null;
    } catch {
      return null;
    }
  }, [board, moves, total]);
  const canReview = !!plies && total > 0;
  const reviewing = canReview && viewPly !== null && viewPly < total && !pending;
  const ply = reviewing ? viewPly : total;

  const {observeSoundEvents, resetSoundEvents} = useGameEventSounds<ChessMatch>(playSound, (previous, next) => {
    const sounds: ArcadeSound[] = [];
    if (next.last_move && next.move_count > previous.move_count) {
      const {san} = next.last_move;
      // The player already heard their own move as they made it
      if (heardMove.current !== previous.version) {
        if (san.includes('=')) sounds.push('promote');
        else sounds.push(san.includes('x') ? 'capture' : 'move');
      }
      if (next.in_check && next.status === 'active') sounds.push('notify');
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

  const handleView = useCallback(
    (next: number) => {
      // The latest move is the game itself, so the board follows it again
      setViewPly(next >= total ? null : Math.max(0, next));
    },
    [total],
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
    setFlipped(false);
    setOptimistic(null);
    setRibbon(false);
    setViewPly(null);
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
    setResigning(false);
  }, [match?.version]);

  useEffect(() => {
    if (isAuthenticated && status && CLOSED_STATUSES.includes(status)) {
      dispatch(getAllUserWallets()).catch(() => undefined);
    }
  }, [dispatch, id, isAuthenticated, status]);

  useEffect(() => {
    // The end of a game that was being followed is announced across the board
    const before = seenStatus.current;
    seenStatus.current = status ? {id, status} : null;
    if (before?.id !== id || before.status !== 'active' || status !== 'finished') return undefined;
    setViewPly(null);
    setRibbon(true);
    const timer = setTimeout(() => setRibbon(false), RIBBON_TIME);
    return () => clearTimeout(timer);
  }, [id, status]);

  useEffect(() => {
    if (!actionError) return undefined;
    const timer = setTimeout(() => setActionError(''), NOTICE_TIME);
    return () => clearTimeout(timer);
  }, [actionError]);

  useEffect(() => {
    if (!canReview) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || isTyping(event.target)) return;
      if (event.key === 'ArrowLeft') handleView(ply - 1);
      else if (event.key === 'ArrowRight') handleView(ply + 1);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canReview, handleView, ply]);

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
        setOptimistic(null);
        setResigning(false);
      }
    }
  };

  const handleMove = (move: string) => {
    if (!match || !canMove || !side || actionLock.current) return;
    // The move is one the server offered, so the board can show it before the answer arrives
    const next = applyMove(match.board, move);
    const now = Date.now();
    const stored = side === 'black' ? match.clock_black_ms : match.clock_white_ms;
    const startedAt = match.turn_started_at ? Date.parse(match.turn_started_at) - serverOffset : now;
    setOptimistic({
      at: now,
      board: next.board,
      captured: next.captured,
      left: Math.max(0, stored - Math.max(0, now - startedAt)),
      matchId: match.id,
      move,
      version: match.version,
    });
    setViewPly(null);
    heardMove.current = match.version;
    unlockSound();
    if (move[4]) playSound('promote');
    else playSound(next.captured ? 'capture' : 'move');
    handleAction('move', {move});
  };

  const renderChallenge = (current: ChessMatch) => {
    const acceptLabel = current.stake_amount
      ? `Accept · ${current.stake_amount.toLocaleString()} TNB`
      : 'Accept free match';
    const guestSide = getOpponent(current.host_side);
    const host = getPlayerName(current, current.host_side);
    return (
      <M.StatusCard>
        <S.Eyebrow>{current.ratings ? `Rated ${POOL_LABELS[current.ratings.pool]} challenge` : 'Challenge'}</S.Eyebrow>
        <S.TitleSmall>
          {isParticipant && !isHost ? `A challenge from ${host}` : 'Waiting for your opponent'}
        </S.TitleSmall>
        <M.ChallengeFaces>
          {[current.host_side, guestSide].map((playerSide, index) => (
            <M.ChallengePlayer key={playerSide} style={{gridColumn: index * 2 + 1}}>
              <PlayerFace player={current[playerSide]} />
              <strong>{getPlayerName(current, playerSide)}</strong>
              <small>
                <M.SideDot $white={playerSide === 'white'} />
                {SIDE_LABELS[playerSide]}
              </small>
            </M.ChallengePlayer>
          ))}
          <span style={{gridColumn: 2, gridRow: 1}}>vs</span>
        </M.ChallengeFaces>
        <S.Detail>
          {host} challenged {getPlayerName(current, guestSide)} to a game of Chess,{' '}
          {Math.round(current.time_limit_seconds / 60)} minutes per player.
          {side && ` You play ${SIDE_LABELS[side].toLowerCase()}. White moves first.`}
        </S.Detail>
        <M.Stat style={{marginTop: 14}}>
          <span>Stake per player</span>
          <strong>{current.stake_amount.toLocaleString()} TNB</strong>
        </M.Stat>
        <M.Stat>
          <span>Prize when accepted</span>
          <strong>{(current.stake_amount * 2).toLocaleString()} TNB</strong>
        </M.Stat>
        {current.expires_at && (
          <ChallengeExpiry
            deadline={Date.parse(current.expires_at) - serverOffset}
            sentAt={Date.parse(current.created_date) - serverOffset}
          />
        )}
        <S.Small>
          {current.stake_amount > 0
            ? 'Accepting locks your stake until this match ends. The winner takes both stakes and a draw returns them. An expired, declined, or cancelled challenge refunds the challenger.'
            : 'This is a free match. No coins will be taken.'}
        </S.Small>
        {isParticipant && (
          <S.Actions style={{marginTop: 16}}>
            {isHost ? (
              <S.Button $secondary disabled={!canAct} onClick={() => handleAction('cancel')} type="button">
                Cancel challenge
              </S.Button>
            ) : (
              <>
                <S.Button disabled={!canAct} onClick={() => handleAction('accept')} type="button">
                  {busyAction === 'accept' ? 'Accepting…' : acceptLabel}
                </S.Button>
                <S.Button $secondary disabled={!canAct} onClick={() => handleAction('decline')} type="button">
                  Decline
                </S.Button>
              </>
            )}
          </S.Actions>
        )}
      </M.StatusCard>
    );
  };

  const renderClock = (current: ChessMatch, playerSide: ChessSide) => {
    const stored = playerSide === 'black' ? current.clock_black_ms : current.clock_white_ms;
    let deadline: number | null = null;
    let remaining = stored;
    if (pending) {
      // The player's clock stops as they move and the other one starts
      if (playerSide === side) remaining = pending.left;
      else deadline = pending.at + stored;
    } else if (current.status === 'active' && current.active_side === playerSide && current.turn_started_at) {
      deadline = Date.parse(current.turn_started_at) + stored - serverOffset;
    }
    return <Clock deadline={deadline} label={SIDE_LABELS[playerSide] + ' time remaining'} remaining={remaining} />;
  };

  const renderResult = (current: ChessMatch) => {
    const rating = side && current.ratings?.[side];
    const rematchLabel = current.mode === 'computer' ? 'Play again' : 'Offer rematch';
    const {winner} = current;
    const reason =
      current.result_reason === 'timeout' && !winner
        ? 'Time expired with insufficient mating material'
        : (RESULT_LABELS[current.result_reason] ?? 'Game complete');
    return (
      <M.ResultWrap>
        <GameResultPanel
          artwork={
            <M.ResultArt $draw={!winner}>
              {winner ? (
                <Piece piece={winner === 'white' ? 'K' : 'k'} />
              ) : (
                <>
                  <Piece piece="K" />
                  <Piece piece="k" />
                </>
              )}
            </M.ResultArt>
          }
          description={reason}
          game="Chess"
          outcome={getGameResultOutcome(winner, side)}
          share={{detail: reason, game: 'chess', match: current}}
          title={winner ? `${getPlayerName(current, winner)} wins` : 'The game is a draw'}
        >
          {current.ratings && rating && rating.delta !== null && (
            <M.RatingLink to={`/chess/progress?pool=${current.ratings.pool}`}>
              <div>
                <S.Eyebrow>{POOL_LABELS[current.ratings.pool]} Elo</S.Eyebrow>
                <strong>
                  {rating.rating}{' '}
                  <M.RatingChange $delta={rating.delta}>{formatRatingDelta(rating.delta)}</M.RatingChange>
                </strong>
              </div>
              View progress →
            </M.RatingLink>
          )}
          {current.mode === 'computer' && isParticipant && (
            <ComputerRewardNotice guest={current.guest_mode} reward={current.computer_reward} subdued />
          )}
          {current.prize_pool_total > 0 && (
            <strong>
              {winner
                ? `${current.prize_pool_total.toLocaleString()} TNB prize paid to ${getPlayerName(current, winner)}.`
                : `Each player’s ${current.stake_amount.toLocaleString()} TNB stake was returned.`}
            </strong>
          )}
          {isParticipant ? (
            <GameResultActions>
              <S.Button disabled={!canAct} onClick={() => handleAction('rematch')} type="button">
                {busyAction === 'rematch' ? 'Creating…' : rematchLabel}
              </S.Button>
              <S.TextLink to="/chess/home">Back to the lobby</S.TextLink>
            </GameResultActions>
          ) : (
            <GameResultActions>
              <S.TextLink to="/chess/home">Play a game of your own</S.TextLink>
            </GameResultActions>
          )}
          {current.mode === 'human' && isParticipant && (
            <GameResultNote>
              A rematch keeps the stake and time, and swaps colors. Both players must agree again.
            </GameResultNote>
          )}
        </GameResultPanel>
      </M.ResultWrap>
    );
  };

  const renderTurn = (current: ChessMatch) => {
    const mover = pending && side ? getOpponent(side) : current.active_side;
    if (!mover) return null;
    const moverName = getPlayerName(current, mover);
    const thinking = current.mode === 'computer' && !current[mover];
    let description = `Waiting for ${moverName} to move.`;
    if (thinking) description = 'The computer is thinking';
    if (isMyTurn) description = 'Select a piece to see legal moves.';
    if (isMyTurn && current.in_check)
      description = 'Your king is in check. Block it, take the attacker or move the king.';
    return (
      <M.StatusCard aria-live="polite">
        <M.Turn>
          <M.SideDot $white={mover === 'white'} />
          <strong>
            {isMyTurn ? `Your turn · ${SIDE_LABELS[mover]}` : `${moverName}’s turn · ${SIDE_LABELS[mover]}`}
          </strong>
          {current.in_check && !pending && <M.Check>Check</M.Check>}
        </M.Turn>
        <M.TurnHint>
          {description}
          {thinking && (
            <M.Thinking aria-hidden>
              <i />
              <i />
              <i />
            </M.Thinking>
          )}
        </M.TurnHint>
        {current.stake_amount > 0 && (
          <M.Stat style={{marginTop: 12, paddingBottom: 0}}>
            <span>Match prize</span>
            <strong>{current.prize_pool_total.toLocaleString()} TNB</strong>
          </M.Stat>
        )}
      </M.StatusCard>
    );
  };

  if (!match && isLoading)
    return (
      <S.Page>
        <S.Container>
          <S.Navigation>
            <S.TextLink to="/chess/home">
              <Icon aria-hidden path={mdiArrowLeft} size="16px" />
              Chess lobby
            </S.TextLink>
          </S.Navigation>
          <M.MatchGrid aria-label="Setting the board…" role="status">
            <M.Table>
              <M.Player />
              <M.Skeleton />
              <M.Player />
            </M.Table>
            <M.Sidebar>
              <M.Skeleton style={{aspectRatio: 'auto', borderRadius: 18, height: 92}} />
              <M.Skeleton style={{aspectRatio: 'auto', borderRadius: 18, height: 280}} />
            </M.Sidebar>
          </M.MatchGrid>
        </S.Container>
      </S.Page>
    );
  if (!match)
    return (
      <S.Page>
        <S.Container>
          <S.Navigation>
            <S.TextLink to="/chess/home">
              <Icon aria-hidden path={mdiArrowLeft} size="16px" />
              Chess lobby
            </S.TextLink>
          </S.Navigation>
          <S.Error role="alert">{loadError || 'This match could not be found.'}</S.Error>
          <S.Actions style={{marginTop: 16}}>
            <S.Button onClick={() => setRetryKey((key) => key + 1)} type="button">
              Try again
            </S.Button>
          </S.Actions>
        </S.Container>
      </S.Page>
    );

  const closed = ['cancelled', 'declined', 'expired'].includes(match.status);
  const played = match.status === 'active' || match.status === 'finished';
  const perspective = flipped ? getOpponent(side ?? 'white') : (side ?? 'white');
  let shownBoard = match.board;
  if (pending) shownBoard = pending.board;
  else if (reviewing && plies) shownBoard = ply ? plies[ply - 1].board : INITIAL_BOARD;
  let shownMove = match.last_move?.move;
  if (pending) shownMove = pending.move;
  else if (reviewing && plies) shownMove = ply ? plies[ply - 1].move : undefined;
  let inCheck: ChessSide | null = null;
  if (reviewing) {
    // Notation marks a check with + and checkmate with #, against the side that moves next
    if (ply && /[+#]/.test(history?.[ply - 1] ?? '')) inCheck = ply % 2 ? 'black' : 'white';
  } else if (match.in_check && !pending) {
    inCheck = match.active_side ?? (match.winner ? getOpponent(match.winner) : null);
  }
  const shownPlies = plies ? plies.slice(0, ply) : null;
  const taken = shownPlies ? capturedBy(shownPlies) : capturedFromBoard(shownBoard);
  if (pending?.captured && side && shownPlies) taken[side] = [...taken[side], pending.captured.toLowerCase()];
  const balance = played ? materialBalance(shownBoard) : 0;
  const winnerName = match.winner ? getPlayerName(match, match.winner) : '';

  const renderPlayer = (playerSide: ChessSide) => (
    <PlayerBar
      captured={played ? taken[playerSide] : []}
      clock={renderClock(match, playerSide)}
      lead={Math.max(0, playerSide === 'white' ? balance : -balance)}
      name={getPlayerName(match, playerSide)}
      player={match[playerSide]}
      ratings={match.ratings}
      self={side === playerSide}
      side={playerSide}
    />
  );

  return (
    <S.Page>
      <S.Container>
        <S.Navigation>
          <S.TextLink to="/chess/home">
            <Icon aria-hidden path={mdiArrowLeft} size="16px" />
            Chess lobby
          </S.TextLink>
          <M.Facts>
            <span>
              {!isParticipant && 'Spectating · '}
              {match.mode === 'computer' ? `${DIFFICULTY_LABELS[match.difficulty]} computer · Unrated` : modeLabel}
            </span>
            <span>{formatMinutes(match.time_limit_seconds)}</span>
            {match.stake_amount > 0 && <span>{match.stake_amount.toLocaleString()} TNB each</span>}
          </M.Facts>
          <M.NavTools>
            <M.IconButton
              aria-label="Flip board"
              aria-pressed={flipped}
              onClick={() => setFlipped((value) => !value)}
              title="See the board from the other side"
              type="button"
            >
              <Icon aria-hidden path={mdiSwapVertical} size="20px" />
            </M.IconButton>
            <M.SoundControls>
              <GameSoundToggle onToggle={toggleSound} soundEnabled={soundEnabled} />
            </M.SoundControls>
          </M.NavTools>
        </S.Navigation>
        {!isAuthenticated && !isParticipant && (
          <M.Watching>
            <p>You’re watching this match. Play the computer for free or sign in to challenge a player.</p>
            <S.AuthButtons />
          </M.Watching>
        )}
        <M.MatchGrid>
          <M.Table>
            {renderPlayer(getOpponent(perspective))}
            <M.BoardWrap $dimmed={!played} $reviewing={reviewing}>
              <Board
                board={shownBoard}
                check={inCheck}
                key={viewerKey}
                lastMove={shownMove}
                legalMoves={reviewing || pending ? undefined : match.legal_moves}
                onMove={canMove && !reviewing ? handleMove : undefined}
                perspective={perspective}
              />
              {ribbon && match.status === 'finished' && (
                <M.Ribbon aria-hidden>
                  <strong>{RESULT_LABELS[match.result_reason] ?? 'Game over'}</strong>
                  <span>{winnerName ? `${winnerName} wins` : 'The game is a draw'}</span>
                </M.Ribbon>
              )}
            </M.BoardWrap>
            {renderPlayer(perspective)}
          </M.Table>
          <M.Sidebar>
            {match.status === 'active' && renderTurn(match)}
            {match.status === 'pending' && renderChallenge(match)}
            {match.status === 'finished' && renderResult(match)}
            {closed && (
              <M.StatusCard>
                <S.TitleSmall>Challenge {match.status}</S.TitleSmall>
                <S.Detail>
                  {match.stake_amount ? 'The challenger’s stake has been refunded.' : 'No coins were taken.'}
                </S.Detail>
                <S.Actions style={{marginTop: 14}}>
                  <S.TextLink to="/chess/home">Find your next match →</S.TextLink>
                </S.Actions>
              </M.StatusCard>
            )}
            {played && (
              <MoveList
                canReview={canReview}
                history={history ?? []}
                isOver={match.status !== 'active'}
                onView={handleView}
                ply={ply}
              />
            )}
            {isParticipant && match.status === 'active' && (
              <M.StatusCard>
                {resigning ? (
                  <>
                    <S.TitleSmall>Concede the match?</S.TitleSmall>
                    <S.Detail>
                      Your opponent wins the match
                      {match.stake_amount ? ` and the ${match.prize_pool_total.toLocaleString()} TNB prize` : ''}.
                    </S.Detail>
                    <M.Controls style={{marginTop: 14}}>
                      <S.Button $danger disabled={!canAct} onClick={() => handleAction('resign')} type="button">
                        Concede match
                      </S.Button>
                      <S.Button $secondary disabled={!!busyAction} onClick={() => setResigning(false)} type="button">
                        Keep playing
                      </S.Button>
                    </M.Controls>
                  </>
                ) : (
                  <M.Controls>
                    <S.Button $secondary disabled={!canAct} onClick={() => setResigning(true)} type="button">
                      <Icon aria-hidden path={mdiFlagOutline} size="18px" />
                      Resign match
                    </S.Button>
                  </M.Controls>
                )}
              </M.StatusCard>
            )}
          </M.Sidebar>
        </M.MatchGrid>
        <Rules />
      </S.Container>
      <M.Notices>
        {loadError && (
          <M.Notice role="alert">
            Connection interrupted. {loadError} Controls will return when the board reconnects.
          </M.Notice>
        )}
        {actionError && <M.Notice role="alert">{actionError}</M.Notice>}
      </M.Notices>
    </S.Page>
  );
};

export default Match;
