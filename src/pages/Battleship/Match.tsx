import {useCallback, useEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate, useParams} from 'react-router-dom';
import {mdiBroom, mdiFlagOutline, mdiLockOutline, mdiRotateRight, mdiShuffleVariant} from '@mdi/js';
import Icon from '@mdi/react';

import {getBattleshipMatch, performBattleshipAction} from 'api/battleship';
import ComputerRewardNotice from 'components/ComputerRewardNotice';
import GameResultPanel, {GameResultActions, GameResultNote, getGameResultOutcome} from 'components/GameResultPanel';
import GameSoundToggle from 'components/GameSoundToggle';
import {getAllUserWallets} from 'dispatchers/wallets';
import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';
import {upsertBattleshipMatch} from 'store/battleship';
import {AppDispatch, RootState} from 'types';
import {
  BattleshipAction,
  BattleshipActionData,
  BattleshipMatch,
  BattleshipSide,
  BattleshipState,
  Cell,
  Ship,
  ShipId,
} from 'types/battleship';
import {isCancellationError} from 'utils/errors';
import {hasGuestGameSession, isCurrentGuestGame} from 'utils/guestGames';

import Board from './Board';
import {FishInsignia, RadarScope, ResultArtwork, SonarPing, SurveyMark} from './Emblems';
import Rules from './Rules';
import * as S from './Styles';
import useGameSounds from './useGameSounds';
import {
  canPlaceShip,
  cellLabel,
  describeScan,
  FLEET,
  formatClock,
  getErrorMessage,
  getPlayerName,
  randomFleet,
  shipCells,
} from './utils';

const RESULT_LABELS: Record<string, string> = {
  fleet_sunk: 'All five shoals mapped',
  resignation: 'Match ended by resignation',
  timeout: 'Player clock expired',
  placement_timeout: 'Map deadline expired',
  placement_abandoned: 'Neither player locked a map in time',
};

const Match = () => {
  const [actionError, setActionError] = useState('');
  const [busyAction, setBusyAction] = useState<BattleshipAction | null>(null);
  const [draft, setDraft] = useState<{id: number; ships: Ship[]}>({id: 0, ships: []});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [now, setNow] = useState(Date.now());
  const [orientation, setOrientation] = useState<Ship['orientation']>('horizontal');
  const [resigning, setResigning] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [selectedShip, setSelectedShip] = useState<ShipId>('carrier');
  const [serverOffset, setServerOffset] = useState(0);
  const {matchId} = useParams();
  const {playSound, soundEnabled, toggleSound} = useGameSounds();
  const actionLock = useRef(false);
  const actionGeneration = useRef(0);
  const currentViewer = useRef<{id: number; userId?: number | null; authenticated: boolean}>({
    id: 0,
    authenticated: false,
  });
  const latestSnapshot = useRef<BattleshipMatch | undefined>(undefined);
  const mounted = useRef(true);
  const receivedSnapshots = useRef<Record<string, {version: number; serverTime: number}>>({});
  const heardShots = useRef<{key: string; incoming: number; outgoing: number} | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const id = Number(matchId);
  const isAuthenticated = useIsAuthenticated();
  const isGuestSession = !isAuthenticated && hasGuestGameSession();
  const matchSnapshot = useSelector(
    (state: RootState) => (state.battleship as BattleshipState | undefined)?.matchesById[id],
  );
  const navigate = useNavigate();
  const self = useSelector(getSelf);
  // Never render a cached private board for a different signed-in account.
  const match =
    matchSnapshot &&
    (matchSnapshot.guest_mode
      ? isGuestSession && isCurrentGuestGame(matchSnapshot)
      : isAuthenticated && matchSnapshot[matchSnapshot.your_side]?.id === self.id)
      ? matchSnapshot
      : undefined;
  currentViewer.current = {id, userId: self.id, authenticated: isAuthenticated};
  latestSnapshot.current = match;
  const side = match?.your_side;
  const status = match?.status;
  const ownReady = side === 'host' ? match?.host_ready : match?.guest_ready;
  const canAct = !!match && !busyAction && !loadError && !isLoading;
  const canPlace = canAct && status === 'active' && match?.phase === 'placing' && !ownReady;
  const canFire = canAct && status === 'active' && match?.phase === 'battle' && match.active_side === side;
  const ships = draft.id === id ? draft.ships : [];

  const receiveMatch = useCallback(
    (data: BattleshipMatch) => {
      if (
        !mounted.current ||
        (data.guest_mode
          ? currentViewer.current.authenticated || !isCurrentGuestGame(data)
          : !currentViewer.current.authenticated || data[data.your_side]?.id !== currentViewer.current.userId)
      )
        return;
      const key = `${data.id}:${currentViewer.current.userId}`;
      const serverTime = Date.parse(data.server_time);
      const cached = latestSnapshot.current;
      const cachedVersion =
        cached?.id === data.id ? {version: cached.version, serverTime: Date.parse(cached.server_time)} : undefined;
      // Reject the entire old snapshot: updating only Redux would still rewind the clock
      // or clear a newer connection error when a delayed poll arrives after an action.
      if (
        [receivedSnapshots.current[key], cachedVersion].some(
          (previous) =>
            previous &&
            (previous.version > data.version ||
              (previous.version === data.version && previous.serverTime > serverTime)),
        )
      )
        return;
      receivedSnapshots.current[key] = {version: data.version, serverTime};
      dispatch(upsertBattleshipMatch(data));
      setServerOffset(serverTime - Date.now());
      setLoadError('');
    },
    [dispatch],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    actionGeneration.current += 1;
    actionLock.current = false;
    setBusyAction(null);
    if (!isAuthenticated && !isGuestSession) return undefined;
    const controller = new AbortController();
    let polling = true;
    let timer: ReturnType<typeof setTimeout>;
    setIsLoading(true);
    setResigning(false);
    setActionError('');
    const load = async () => {
      let shouldPoll = true;
      try {
        if (!Number.isSafeInteger(id) || id < 1) {
          shouldPoll = false;
          throw new Error('Invalid match');
        }
        const data = await getBattleshipMatch(id, controller.signal);
        shouldPoll = ['pending', 'active'].includes(data.status);
        if (polling) receiveMatch(data);
      } catch (error) {
        if (polling && !isCancellationError(error)) setLoadError(getErrorMessage(error));
      } finally {
        if (polling) {
          setIsLoading(false);
          if (shouldPoll) timer = setTimeout(load, document.hidden ? 10000 : 2000);
        }
      }
    };
    load();
    return () => {
      polling = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [id, isAuthenticated, isGuestSession, receiveMatch, retryKey, self.id]);

  useEffect(() => {
    setDraft({id, ships: []});
    setSelectedShip('carrier');
    setOrientation('horizontal');
  }, [id, self.id]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isAuthenticated && status && !['pending', 'active'].includes(status)) {
      dispatch(getAllUserWallets()).catch(() => undefined);
    }
  }, [dispatch, id, isAuthenticated, status]);

  useEffect(() => {
    if (!match) {
      heardShots.current = null;
      return;
    }
    const key = `${match.id}:${self.id}:${match.guest_session_id ?? ''}`;
    const previous = heardShots.current;
    const incoming = match.board.incoming_shots.length;
    const outgoing = match.board.shots.length;
    heardShots.current = {key, incoming, outgoing};
    // Opening an existing board or polling the same snapshot never replays old shots.
    if (!previous || previous.key !== key) return;
    if (outgoing > previous.outgoing) playSound(match.board.shots[outgoing - 1].result);
    if (incoming > previous.incoming) {
      playSound(match.board.incoming_shots[incoming - 1].result, outgoing > previous.outgoing ? 380 : 0);
    }
  }, [match, playSound, self.id]);

  const getClockMs = (playerSide: BattleshipSide) => {
    if (!match) return 0;
    const stored = playerSide === 'host' ? match.clock_host_ms : match.clock_guest_ms;
    const elapsed =
      match.status === 'active' && match.phase === 'battle' && match.active_side === playerSide && match.turn_started_at
        ? Math.max(0, now + serverOffset - Date.parse(match.turn_started_at))
        : 0;
    return stored - elapsed;
  };

  const handleAction = async (action: BattleshipAction, data: BattleshipActionData = {}) => {
    if (!match || !canAct || actionLock.current) return;
    if (
      action === 'fire' &&
      (!canFire || match.board.shots.some((shot) => shot.row === data.row && shot.column === data.column))
    )
      return;
    actionGeneration.current += 1;
    const generation = actionGeneration.current;
    const viewerId = self.id;
    const isCurrent = () =>
      generation === actionGeneration.current &&
      mounted.current &&
      currentViewer.current.authenticated === isAuthenticated &&
      currentViewer.current.userId === viewerId &&
      currentViewer.current.id === id;
    actionLock.current = true;
    if (action === 'fire') playSound('fire');
    setBusyAction(action);
    setActionError('');
    try {
      const updated = await performBattleshipAction(match, action, data);
      if (!isCurrent()) return;
      receiveMatch(updated);
      if (
        isAuthenticated &&
        (['accept', 'cancel', 'decline', 'resign', 'rematch'].includes(action) || updated.status === 'finished')
      ) {
        dispatch(getAllUserWallets()).catch(() => undefined);
      }
      if (action === 'rematch') navigate(`/shoal-survey/matches/${updated.id}`);
    } catch (error) {
      if (!isCurrent()) return;
      setActionError(getErrorMessage(error));
      try {
        const refreshed = await getBattleshipMatch(id);
        if (isCurrent()) receiveMatch(refreshed);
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

  const handlePlace = (cell: Cell) => {
    if (!canPlace) return;
    const ship: Ship = {...cell, id: selectedShip, orientation};
    if (!canPlaceShip(ship, ships)) {
      setActionError('That shoal overlaps another shoal or extends beyond the reef. Move or rotate it.');
      return;
    }
    const next = [...ships.filter(({id: shipId}) => shipId !== selectedShip), ship];
    setDraft({id, ships: next});
    setActionError('');
    const remaining = FLEET.find(({id: shipId}) => !next.some((placed) => placed.id === shipId));
    if (remaining) setSelectedShip(remaining.id);
  };

  const renderBattle = () => {
    if (!match || (match.phase !== 'battle' && status !== 'finished')) return null;
    const waitingLabel =
      match.mode === 'computer' ? 'The computer is scanning the waters…' : 'Waiting for your opponent to scan.';
    const scansUntilPulse = 5 - (match.board.shots.length % 5);
    const pulseReady = scansUntilPulse === 1;
    const scanPrompt = pulseReady
      ? 'Pick a square to count fish in all its neighbors, including diagonals.'
      : 'Choose an unscanned square to look for fish.';
    const yourTurnLabel = busyAction === 'fire' ? 'Scanning…' : 'Your turn to scan';
    const ownSunk = match.board.ships.filter((ship) =>
      shipCells(ship).every((cell) =>
        match.board.incoming_shots.some(
          (shot) => shot.row === cell.row && shot.column === cell.column && shot.result !== 'miss',
        ),
      ),
    ).length;
    const uncharted = match.board.ships.length - ownSunk;
    // A match can end during placement before this player locked a map, leaving nothing to count
    const ownSubtitle = match.board.ships.length
      ? `${uncharted} ${uncharted === 1 ? 'shoal' : 'shoals'} left to map`
      : 'No shoals placed';
    return (
      <>
        {status === 'active' && (
          <S.Status $tone={match.active_side === side ? 'fire' : 'wait'} aria-live="polite">
            {match.active_side === side ? <SurveyMark size="medium" /> : <RadarScope size="medium" />}
            <S.StatusCopy>
              <strong>
                {match.active_side === side ? yourTurnLabel : `${getPlayerName(match, match.active_side!)}’s turn`}
              </strong>
              <S.Small>{match.active_side === side ? scanPrompt : waitingLabel}</S.Small>
            </S.StatusCopy>
            <S.Badge>{pulseReady ? 'Pulse ready' : `Pulse in ${scansUntilPulse} scans`}</S.Badge>
          </S.Status>
        )}
        {match.last_shot && (
          <S.LastShot $result={match.last_shot.result} aria-live="polite">
            <span>Last scan</span>
            {getPlayerName(match, match.last_shot.side)} · {cellLabel(match.last_shot)} ·{' '}
            {describeScan(match.last_shot)}
          </S.LastShot>
        )}
        <S.PanelGrid>
          <Board
            disabled={!canFire}
            key={`target-${match.id}`}
            label="Survey area"
            onSelect={(cell) => handleAction('fire', cell)}
            pulseReady={canFire && pulseReady}
            ships={match.board.opponent_sunk_ships}
            shots={match.board.shots}
            subtitle={`${match.board.opponent_sunk_ships.length} of 5 shoals mapped`}
          />
          <Board
            key={`own-${match.id}`}
            label="Your reef"
            ships={match.board.ships}
            shots={match.board.incoming_shots}
            subtitle={ownSubtitle}
          />
        </S.PanelGrid>
      </>
    );
  };

  const renderPending = () => {
    if (!match || status !== 'pending') return null;
    const acceptLabel = match.stake_amount
      ? `Accept · ${match.stake_amount.toLocaleString()} TNB`
      : 'Accept free match';
    return (
      <S.Panel>
        <S.PanelHeader>
          <SurveyMark size="medium" />
          <S.TitleSmall>
            {side === 'guest' ? `A challenge from ${match.host.username}` : 'Waiting for your opponent'}
          </S.TitleSmall>
        </S.PanelHeader>
        <S.Detail>
          {getPlayerName(match, 'host')} challenged {getPlayerName(match, 'guest')} to Shoal Survey. Each player has{' '}
          {match.time_limit_seconds / 60} minutes of thinking time after placing their shoals.
        </S.Detail>
        <S.StatGroup>
          <S.Stat>
            <span>Stake per player</span>
            <strong>{match.stake_amount.toLocaleString()} TNB</strong>
          </S.Stat>
          <S.Stat>
            <span>Prize when accepted</span>
            <strong>{(match.stake_amount * 2).toLocaleString()} TNB</strong>
          </S.Stat>
          <S.Stat>
            <span>Invitation expires in</span>
            <strong>{formatClock(Date.parse(match.expires_at!) - now - serverOffset)}</strong>
          </S.Stat>
        </S.StatGroup>
        <S.Small>
          {match.stake_amount
            ? 'Accepting locks your stake until the match ends. The winner receives both stakes. An expired, declined, or canceled invitation refunds the challenger.'
            : 'This is a free match. No coins will be taken.'}
        </S.Small>
        <S.Small>
          After acceptance, both players have five minutes to lock their map. If only one is ready at the deadline, that
          player wins. If neither is ready, both stakes are refunded.
        </S.Small>
        <S.PanelActions>
          {side === 'guest' ? (
            <>
              <S.Button disabled={!canAct} onClick={() => handleAction('accept')} type="button">
                {busyAction === 'accept' ? 'Accepting…' : acceptLabel}
              </S.Button>
              <S.Button $secondary disabled={!canAct} onClick={() => handleAction('decline')} type="button">
                Decline
              </S.Button>
            </>
          ) : (
            <S.Button $secondary disabled={!canAct} onClick={() => handleAction('cancel')} type="button">
              Cancel challenge
            </S.Button>
          )}
        </S.PanelActions>
      </S.Panel>
    );
  };

  const renderPlacement = () => {
    if (!match || status !== 'active' || match.phase !== 'placing') return null;
    const remaining = match.placement_deadline ? Date.parse(match.placement_deadline) - now - serverOffset : 0;
    return (
      <>
        <S.Status $tone="deploy" aria-live="polite">
          <FishInsignia size="medium" />
          <S.StatusCopy>
            <strong>{ownReady ? 'Map locked. Waiting for your opponent.' : 'Hide your shoals'}</strong>
            <S.Small>
              {ownReady
                ? 'The survey begins when both maps are ready.'
                : 'Choose a species, then select its starting square. Rotate to change direction.'}
            </S.Small>
          </S.StatusCopy>
          <S.Deadline>
            <S.Caption>Placement deadline</S.Caption>
            <S.Timer $warning={remaining < 60000}>{formatClock(remaining)}</S.Timer>
          </S.Deadline>
        </S.Status>
        <S.PanelGrid>
          <Board
            disabled={!canPlace}
            label="Your reef"
            onSelect={handlePlace}
            placement={!ownReady ? {id: selectedShip, orientation} : undefined}
            ships={ownReady ? match.board.ships : ships}
            subtitle={ownReady ? 'Map locked' : `${ships.length} of 5 shoals placed`}
          />
          <S.Panel>
            <S.TitleSmall>{ownReady ? 'Ready to survey' : 'Your shoals'}</S.TitleSmall>
            <S.Detail>
              {ownReady
                ? 'Keep this board open. Your shoals stay hidden from your opponent.'
                : 'Place all five shoals. They can touch but cannot overlap. Select a species below to move its shoal.'}
            </S.Detail>
            <S.Fleet>
              {FLEET.map((ship) => {
                const isPlaced = ownReady || ships.some(({id: shipId}) => shipId === ship.id);
                const isSelected = ship.id === selectedShip && !ownReady;
                return (
                  <S.FleetButton
                    $placed={isPlaced}
                    $secondary
                    $selected={isSelected}
                    aria-pressed={isSelected}
                    disabled={!canPlace}
                    key={ship.id}
                    onClick={() => setSelectedShip(ship.id)}
                    type="button"
                  >
                    <S.FleetName>
                      {ship.name}
                      <S.VisuallyHidden> · {ship.length}</S.VisuallyHidden>
                    </S.FleetName>
                    <S.Hull aria-hidden="true">
                      {Array.from({length: ship.length}, (_, index) => (
                        <i key={index} />
                      ))}
                    </S.Hull>
                    <S.FleetCheck>{isPlaced ? ' ✓' : ''}</S.FleetCheck>
                  </S.FleetButton>
                );
              })}
            </S.Fleet>
            {!ownReady && (
              <>
                <S.Actions>
                  <S.Button
                    $secondary
                    disabled={!canPlace}
                    onClick={() => setOrientation((value) => (value === 'horizontal' ? 'vertical' : 'horizontal'))}
                    type="button"
                  >
                    <Icon aria-hidden path={mdiRotateRight} size="18px" />
                    Rotate · {orientation === 'horizontal' ? 'Horizontal →' : 'Vertical ↓'}
                  </S.Button>
                  <S.Button
                    $secondary
                    disabled={!canPlace}
                    onClick={() => {
                      setDraft({id, ships: randomFleet()});
                      setActionError('');
                    }}
                    type="button"
                  >
                    <Icon aria-hidden path={mdiShuffleVariant} size="18px" />
                    Randomize shoals
                  </S.Button>
                  <S.Button
                    $secondary
                    disabled={!canPlace || !ships.length}
                    onClick={() => {
                      setDraft({id, ships: []});
                      setSelectedShip('carrier');
                    }}
                    type="button"
                  >
                    <Icon aria-hidden path={mdiBroom} size="18px" />
                    Clear
                  </S.Button>
                </S.Actions>
                <S.Small>Your shoals stay in place once you lock the map.</S.Small>
                <S.PanelActions>
                  <S.LaunchButton
                    disabled={!canPlace || ships.length !== 5}
                    onClick={() => handleAction('place', {ships})}
                    type="button"
                  >
                    <Icon aria-hidden path={mdiLockOutline} size="18px" />
                    {busyAction === 'place' ? 'Locking map…' : 'Lock map & get ready'}
                  </S.LaunchButton>
                </S.PanelActions>
              </>
            )}
            <S.Small>
              If only one player locks their map before the deadline, that player wins. If neither does, both stakes are
              refunded.
            </S.Small>
            <S.StatGroup>
              <S.Stat>
                <span>{getPlayerName(match, side === 'host' ? 'guest' : 'host')}</span>
                <strong>
                  {(side === 'host' ? match.guest_ready : match.host_ready) ? 'Map ready' : 'Placing shoals'}
                </strong>
              </S.Stat>
            </S.StatGroup>
          </S.Panel>
        </S.PanelGrid>
      </>
    );
  };

  const renderResult = () => {
    if (!match || status !== 'finished') return null;
    const outcome = match.winner ? getGameResultOutcome(match.winner, side) : 'complete';
    const rematchLabel = match.mode === 'computer' ? 'Play again' : 'Offer rematch';
    return (
      <GameResultPanel
        artwork={<ResultArtwork outcome={outcome} />}
        description={RESULT_LABELS[match.result_reason] ?? 'Match complete'}
        game="Shoal Survey"
        outcome={outcome}
        share={{detail: RESULT_LABELS[match.result_reason], game: 'battleship', match}}
        title={match.winner ? `${getPlayerName(match, match.winner)} wins the survey` : 'Match ended · stakes refunded'}
      >
        {match.mode === 'computer' && <ComputerRewardNotice guest={match.guest_mode} reward={match.computer_reward} />}
        {match.prize_pool_total > 0 && (
          <strong>
            {match.winner
              ? `${match.prize_pool_total.toLocaleString()} TNB prize paid to ${getPlayerName(match, match.winner)}.`
              : 'Both players’ stakes have been refunded.'}
          </strong>
        )}
        <GameResultActions>
          <S.Button disabled={!canAct} onClick={() => handleAction('rematch')} type="button">
            {busyAction === 'rematch' ? 'Creating…' : rematchLabel}
          </S.Button>
          <S.TextLink to="/shoal-survey/home">Back to the reef</S.TextLink>
        </GameResultActions>
        {match.mode === 'human' && (
          <GameResultNote>
            A rematch uses the same stake and time limit. Your stake locks when you offer it. Your opponent must accept
            again.
          </GameResultNote>
        )}
      </GameResultPanel>
    );
  };

  if (!isAuthenticated && !isGuestSession)
    return (
      <S.Container>
        <S.Navigation>
          <S.TextLink to="/shoal-survey/home">← Shoal Survey</S.TextLink>
        </S.Navigation>
        <S.Panel>
          <S.PanelHeader>
            <SurveyMark size="medium" />
            <S.TitleSmall>Sign in to open your match</S.TitleSmall>
          </S.PanelHeader>
          <S.Detail>Only the two players can view this private board.</S.Detail>
          <S.PanelActions>
            <S.AuthButtons />
          </S.PanelActions>
        </S.Panel>
      </S.Container>
    );

  return (
    <S.Container>
      <S.Navigation>
        <S.TextLink to="/shoal-survey/home">← Back to the reef</S.TextLink>
        <S.Actions>
          <S.Badge>Shoal Survey {Number.isSafeInteger(id) ? `· Match ${id}` : ''}</S.Badge>
          <S.Sound>
            <GameSoundToggle onToggle={toggleSound} soundEnabled={soundEnabled} />
          </S.Sound>
        </S.Actions>
      </S.Navigation>
      {loadError && (
        <S.Error role="alert">
          <span>{loadError}</span>
          <S.GhostButton onClick={() => setRetryKey((value) => value + 1)} type="button">
            Reconnect
          </S.GhostButton>
          <S.Small>Moves are paused until the connection is restored. Match clocks continue to run.</S.Small>
        </S.Error>
      )}
      {actionError && <S.Error role="alert">{actionError}</S.Error>}
      {isLoading && (
        <S.Status role="status">
          <RadarScope size="small" />
          <span>Opening your match…</span>
        </S.Status>
      )}
      {match && (
        <>
          <S.PanelGrid>
            {(['host', 'guest'] as const).map((playerSide) => {
              const clockMs = getClockMs(playerSide);
              const isActive = status === 'active' && match.phase === 'battle' && match.active_side === playerSide;
              const isComputer = match.mode === 'computer' && playerSide === 'guest';
              return (
                <S.Player $active={isActive} key={playerSide}>
                  {isComputer ? (
                    <RadarScope size="medium" />
                  ) : (
                    <S.Avatar $active={isActive} size="44px" src={match[playerSide]?.avatar ?? null} />
                  )}
                  <S.PlayerIdentity>
                    <strong>
                      {getPlayerName(match, playerSide)}
                      {side === playerSide ? ' (you)' : ''}
                    </strong>
                    <S.Caption>{isComputer ? `${match.difficulty} computer` : 'Surveyor'}</S.Caption>
                  </S.PlayerIdentity>
                  <S.Clock>
                    <S.Timer
                      $warning={isActive && clockMs < 60000}
                      aria-label={`${getPlayerName(match, playerSide)} clock`}
                    >
                      {formatClock(clockMs)}
                    </S.Timer>
                    <S.ClockLabel $active={isActive}>{isActive ? 'On the clock' : 'Time left'}</S.ClockLabel>
                  </S.Clock>
                </S.Player>
              );
            })}
          </S.PanelGrid>
          <S.Tags>
            <S.Badge>
              {match.stake_amount ? `${match.stake_amount.toLocaleString()} TNB per player` : 'Free play'}
            </S.Badge>
            {match.stake_amount > 0 && <S.Badge>{match.prize_pool_total.toLocaleString()} TNB in prize pool</S.Badge>}
          </S.Tags>
          {renderPending()}
          {renderResult()}
          {renderPlacement()}
          {renderBattle()}
          {['cancelled', 'declined', 'expired'].includes(match.status) && (
            <S.Calm>
              <SonarPing />
              <S.CalmCopy>
                <strong>This challenge was {match.status}.</strong>
                <p>
                  {match.stake_amount ? 'The challenger’s stake has been refunded.' : 'No coins were taken.'}{' '}
                  <S.CalmLink to="/shoal-survey/home">Find your next match →</S.CalmLink>
                </p>
              </S.CalmCopy>
            </S.Calm>
          )}
          {status === 'active' && (
            <S.ResignBar $confirming={resigning}>
              {resigning ? (
                <>
                  <S.Detail>Resign and concede this match{match.stake_amount ? ' and your stake' : ''}?</S.Detail>
                  <S.Actions>
                    <S.Button $danger disabled={!canAct} onClick={() => handleAction('resign')} type="button">
                      Confirm resignation
                    </S.Button>
                    <S.Button $secondary disabled={!canAct} onClick={() => setResigning(false)} type="button">
                      Keep playing
                    </S.Button>
                  </S.Actions>
                </>
              ) : (
                <S.Button $secondary disabled={!canAct} onClick={() => setResigning(true)} type="button">
                  <Icon aria-hidden path={mdiFlagOutline} size="18px" />
                  Resign match
                </S.Button>
              )}
            </S.ResignBar>
          )}
        </>
      )}
      <Rules />
    </S.Container>
  );
};

export default Match;
