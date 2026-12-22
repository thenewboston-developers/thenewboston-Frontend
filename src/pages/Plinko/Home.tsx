import {FormEvent, useCallback, useEffect, useRef, useState} from 'react';
import {ShieldCheck, Sparkles, Volume2, VolumeX} from 'lucide-react';

import FundControls from 'components/Casino/FundControls';
import CasinoSession from 'components/Casino/Session';
import ShareRound from 'components/Casino/ShareRound';
import useCasinoWager from 'components/Casino/useCasinoWager';
import useMotion from 'pages/Slots/useMotion';
import {CasinoBet} from 'types/casino';
import {getCasinoGameName} from 'utils/casino';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';
import {getPlinkoRules, PLINKO_RULES} from 'utils/plinkoRules';

import Board from './Board';
import History from './History';
import * as S from './Styles';
import TracePuzzle from './TracePuzzle';
import usePlinkoSounds from './usePlinkoSounds';
import {isPlinkoResult, MAX_BEAMS} from './utils';

const PlinkoGame = () => {
  const [activeBets, setActiveBets] = useState<CasinoBet[]>([]);
  const [busy, setBusy] = useState(false);
  const [puzzleMode, setPuzzleMode] = useState(false);
  const [revealed, setRevealed] = useState<CasinoBet | null>(null);
  const {
    amount,
    availability,
    available,
    betIncrement,
    canPlace,
    error,
    game,
    handleFundSuccess,
    history,
    isAuthenticated,
    loadError,
    maxBet,
    minBet,
    pending,
    place,
    receipt,
    refresh,
    resumeGame,
    self,
    setAmount,
    stake,
    summary,
    unavailableMessage,
    validAmount,
    wallet,
  } = useCasinoWager({gameId: 'plinko'});
  const activeBetsRef = useRef<CasinoBet[]>([]);
  const animate = useMotion();
  const inFlight = useRef(false);
  const live = useRef(true);
  const processedRequests = useRef(new Set<string>());
  const wagerInitialized = useRef(false);
  const {playLaunch, playLanding, playTurn, soundEnabled, toggleSound, unlockSound} = usePlinkoSounds();
  const rules = getPlinkoRules(game?.rules_version ?? 1) ?? PLINKO_RULES[1];
  const supportedRules =
    !!game &&
    !!getPlinkoRules(game.rules_version) &&
    game.rows === rules.rows &&
    (game.bet_increment ?? 1) === rules.betIncrement &&
    game.payout_table?.length === rules.multipliers.length &&
    game.payout_table.every(
      (item, slot) =>
        item.slot === slot &&
        item.multiplier === rules.multipliers[slot] &&
        item.probability === rules.weights[slot] / rules.bound,
    );
  const finishingPreviousBoard = activeBets.some((bet) => bet.rules_version !== game?.rules_version);
  const displayedBalance = wallet?.balance;
  const atCapacity = activeBets.length >= MAX_BEAMS;
  const lastResult = isPlinkoResult(revealed) ? revealed : null;
  const boardVersion = activeBets[0]?.rules_version ?? rules.version;
  const boardRules = getPlinkoRules(boardVersion) ?? rules;
  const recentBets = history.filter(
    (bet) => bet.game === 'plinko' && !activeBets.some((active) => active.request_id === bet.request_id),
  );
  const validStake = Number.isSafeInteger(stake) && stake > 0;

  const handleComplete = useCallback(
    (bet: CasinoBet) => {
      if (!activeBetsRef.current.some((active) => active.request_id === bet.request_id)) return;
      activeBetsRef.current = activeBetsRef.current.filter((active) => active.request_id !== bet.request_id);
      setActiveBets(activeBetsRef.current);
      setRevealed(bet);
      playLanding(bet.result.multiplier);
    },
    [playLanding],
  );

  useEffect(() => {
    if (game && !wagerInitialized.current) {
      wagerInitialized.current = true;
      setAmount((current) => (Number(current) < minBet ? String(minBet) : current));
    }
  }, [game, minBet, setAmount]);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  useEffect(() => {
    if (!receipt || inFlight.current || processedRequests.current.has(receipt.request_id)) return;
    // Do not replay animation or sounds when recovering a receipt.
    processedRequests.current.add(receipt.request_id);
    setRevealed(receipt);
  }, [receipt]);

  const handleLaunch = async (event?: FormEvent) => {
    event?.preventDefault();
    if (
      inFlight.current ||
      activeBetsRef.current.length >= MAX_BEAMS ||
      (!pending && (!canPlace || !supportedRules || finishingPreviousBoard))
    )
      return;
    inFlight.current = true;
    setBusy(true);
    unlockSound();
    const bet = await place();
    if (!live.current) return;
    inFlight.current = false;
    setBusy(false);
    if (!bet || processedRequests.current.has(bet.request_id)) return;
    processedRequests.current.add(bet.request_id);
    if (isPlinkoResult(bet)) {
      activeBetsRef.current = [...activeBetsRef.current, bet];
      setActiveBets(activeBetsRef.current);
      playLaunch();
    } else {
      setRevealed(bet);
    }
  };

  const handleQuickBet = (value: number) => {
    setAmount(String(Math.max(minBet, Math.floor(Math.min(maxBet, value) / betIncrement) * betIncrement)));
  };

  let resultTitle = `One beam. ${rules.rows} turns.`;
  let resultDetail = 'Each crystal turns the beam clockwise or counterclockwise.';
  if (revealed) {
    resultTitle = `${revealed.payout.toLocaleString()} TNB returned`;
    resultDetail = lastResult
      ? `Exit ${lastResult.result.slot + 1} · ${lastResult.result.multiplier}× · Net ${lastResult.profit > 0 ? '+' : ''}${lastResult.profit.toLocaleString()} TNB`
      : `Your ${getCasinoGameName(revealed.game)} bet was confirmed.`;
  } else if (activeBets.length) {
    resultTitle = 'Tracing the light…';
    resultDetail = 'Each beam has its own wager and result.';
  } else if (busy) {
    resultTitle = 'Confirming your wager…';
    resultDetail = 'Your beam launches when its wager is confirmed.';
  }

  return (
    <S.Page>
      <S.BackLink to="/games">← All games</S.BackLink>
      <S.Header>
        <div>
          <h1>Lumen Switchback</h1>
          <p>Follow a beam of light through a spiral of crystals.</p>
        </div>
        <S.Status data-available={puzzleMode || available} role="status">
          {puzzleMode ? 'Free play' : availability}
        </S.Status>
      </S.Header>
      <S.Floor>
        <S.Modes aria-label="Play mode" role="group">
          <S.Button aria-pressed={!puzzleMode} onClick={() => setPuzzleMode(false)} type="button">
            TNB wagers
          </S.Button>
          <S.Button
            aria-pressed={puzzleMode}
            disabled={busy || !!pending || activeBets.length > 0}
            onClick={() => setPuzzleMode(true)}
            type="button"
          >
            Free puzzle
          </S.Button>
        </S.Modes>
        {puzzleMode ? (
          <TracePuzzle />
        ) : (
          <>
            <S.Layout>
              <S.Controls onSubmit={handleLaunch}>
                <div>
                  <S.Eyebrow>The thenewboston casino</S.Eyebrow>
                  <S.Stat>
                    <span>Your balance</span>
                    <strong>
                      {isAuthenticated && displayedBalance !== undefined
                        ? `${displayedBalance.toLocaleString()} TNB`
                        : '—'}
                    </strong>
                  </S.Stat>
                </div>
                {!isAuthenticated && (
                  <div>
                    <S.Note>Sign in to launch a beam with coins from your TNB wallet.</S.Note>
                    <S.AuthButtons />
                  </div>
                )}
                {isAuthenticated && pending && (
                  <div>
                    <S.Note>
                      A {pending.payload.amount.toLocaleString()} TNB {getCasinoGameName(pending.payload.game)} bet is
                      awaiting confirmation. Retry the same wager to safely recover its result.
                    </S.Note>
                    <S.LaunchButton disabled={busy || atCapacity} onClick={() => handleLaunch()} type="button">
                      {busy ? 'Checking your bet…' : 'Retry same bet'}
                    </S.LaunchButton>
                  </div>
                )}
                {isAuthenticated && !pending && (
                  <>
                    <S.Field>
                      <label htmlFor="lumen-bet-amount">Bet amount · TNB</label>
                      <S.Input
                        aria-describedby="lumen-bet-limit"
                        disabled={busy}
                        id="lumen-bet-amount"
                        inputMode="numeric"
                        max={maxBet}
                        min={minBet}
                        onChange={(event) => setAmount(event.target.value)}
                        required
                        step={betIncrement}
                        type="number"
                        value={amount}
                      />
                      <S.QuickBets aria-label="Quick bets" role="group">
                        <S.Button
                          disabled={busy || maxBet < minBet}
                          onClick={() => handleQuickBet(minBet)}
                          type="button"
                        >
                          Min
                        </S.Button>
                        <S.Button
                          aria-label="Halve bet"
                          disabled={busy || maxBet < minBet}
                          onClick={() => handleQuickBet(Math.floor((validStake ? stake : minBet) / 2))}
                          type="button"
                        >
                          ½
                        </S.Button>
                        <S.Button
                          aria-label="Double bet"
                          disabled={busy || maxBet < minBet}
                          onClick={() => handleQuickBet((validStake ? stake : minBet) * 2)}
                          type="button"
                        >
                          2×
                        </S.Button>
                        <S.Button
                          disabled={busy || maxBet < minBet}
                          onClick={() => handleQuickBet(Math.min(maxBet, wallet?.balance ?? 0))}
                          type="button"
                        >
                          Max
                        </S.Button>
                      </S.QuickBets>
                      <S.Note id="lumen-bet-limit">
                        {game
                          ? `Minimum ${minBet.toLocaleString()} · Maximum ${maxBet.toLocaleString()} TNB${betIncrement > 1 ? ` · Multiples of ${betIncrement}` : ''}`
                          : 'Loading bet limits…'}
                      </S.Note>
                    </S.Field>
                    <S.LaunchButton
                      disabled={busy || atCapacity || !canPlace || !supportedRules || finishingPreviousBoard}
                      type="submit"
                    >
                      <Sparkles aria-hidden size={18} />
                      {busy ? 'Confirming…' : 'Launch beam'}
                      {!busy && validStake && <span>{stake.toLocaleString()} TNB</span>}
                    </S.LaunchButton>
                    <S.Note>Each launch places a separate wager. You can have up to eight beams in play.</S.Note>
                  </>
                )}
                <S.Stats>
                  <S.Stat aria-live="polite">
                    <span>Beams in play</span>
                    <strong>
                      {activeBets.length} / {MAX_BEAMS}
                    </strong>
                  </S.Stat>
                  {atCapacity && <S.Note>Eight beams are in play. Wait for one to reach an exit.</S.Note>}
                  <S.Stat>
                    <span>Turns</span>
                    <strong>{rules.rows}</strong>
                  </S.Stat>
                  <S.Stat>
                    <span>Top total return</span>
                    <strong>{Math.max(...rules.multipliers).toLocaleString()}×</strong>
                  </S.Stat>
                  <S.Stat>
                    <span>Return to player</span>
                    <strong>{(rules.rtp * 100).toFixed(3)}%</strong>
                  </S.Stat>
                  <S.Note>Whole TNB wagers. Payouts include your stake. Each wager is independent.</S.Note>
                </S.Stats>
                <div>
                  {isAuthenticated && !pending && !busy && available && !validAmount && (
                    <S.Alert role="alert">
                      Enter a whole TNB amount within the current limits
                      {betIncrement > 1 ? `, in multiples of ${betIncrement}` : ''}.
                    </S.Alert>
                  )}
                  {isAuthenticated && !pending && !busy && wallet && stake > wallet.balance && (
                    <S.Alert role="alert">Your TNB wallet does not have enough coins for this wager.</S.Alert>
                  )}
                  {isAuthenticated && !wallet && <S.Note>No TNB balance available.</S.Note>}
                  {!available && summary && <S.Note>{unavailableMessage}</S.Note>}
                  {game && !supportedRules && (
                    <S.Alert role="alert">
                      This game has updated rules. Refresh the page before placing a new wager.
                    </S.Alert>
                  )}
                  {error && <S.Alert role="alert">{error}</S.Alert>}
                  {resumeGame && (
                    <S.Note>
                      <S.BackLink to={resumeGame.path}>Resume your {resumeGame.name} hand</S.BackLink> before placing
                      another wager.
                    </S.Note>
                  )}
                  {loadError && (
                    <S.Button onClick={refresh} type="button">
                      Refresh casino status
                    </S.Button>
                  )}
                </div>
              </S.Controls>
              <S.BoardColumn>
                <S.BoardHeader>
                  <span>
                    {boardRules.rows} turns · {boardRules.rows + 1} exits
                  </span>
                  <span>
                    <ShieldCheck aria-hidden size={14} /> Provably fair
                  </span>
                </S.BoardHeader>
                <S.BoardToolbar>
                  <span>
                    {activeBets.length} {activeBets.length === 1 ? 'beam' : 'beams'} in play
                  </span>
                  <S.SoundButton
                    aria-label="Lumen Switchback sound"
                    aria-pressed={soundEnabled}
                    onClick={toggleSound}
                    type="button"
                  >
                    {soundEnabled ? <Volume2 aria-hidden size={16} /> : <VolumeX aria-hidden size={16} />}
                    Sound {soundEnabled ? 'on' : 'off'}
                  </S.SoundButton>
                </S.BoardToolbar>
                <Board
                  animate={animate}
                  bets={activeBets}
                  lastBet={lastResult?.rules_version === boardVersion ? lastResult : null}
                  onComplete={handleComplete}
                  onTurn={playTurn}
                  rulesVersion={boardVersion}
                />
                <S.Result
                  aria-label="Lumen Switchback result"
                  data-won={!!lastResult && lastResult.profit > 0}
                  role="status"
                >
                  <strong>{resultTitle}</strong>
                  <span>{resultDetail}</span>
                  {lastResult && !busy && !activeBets.length && (
                    <ShareRound
                      bet={lastResult}
                      detail={`Exit ${lastResult.result.slot + 1} of ${lastResult.result.path.length + 1}`}
                    />
                  )}
                </S.Result>
              </S.BoardColumn>
            </S.Layout>
            <S.Lower>
              <History bets={recentBets} isAuthenticated={isAuthenticated} userId={self.id} />
              <S.Card>
                <S.Eyebrow>Know your game</S.Eyebrow>
                <h2>How the beam travels</h2>
                <S.Note>
                  From the center, the beam turns clockwise or counterclockwise at each crystal with equal probability.
                  Start at exit 1 and add one for each clockwise turn. Multiply your wager by the exit multiplier to get
                  your total return. Below 1× you lose part or all of the stake. At 1× you get it back.
                </S.Note>
                <S.Details
                  onToggle={(event) =>
                    captureGameplayEvent(event.currentTarget.open ? 'game_help_opened' : 'game_help_closed', 'plinko', {
                      help_topic: 'rules',
                    })
                  }
                >
                  <summary>All exits, payouts &amp; probabilities</summary>
                  <S.Note>
                    Exits run clockwise from the lower left. These multipliers apply to the current {rules.rows}-turn
                    board.
                  </S.Note>
                  <S.Table>
                    <thead>
                      <tr>
                        <th scope="col">Exit</th>
                        <th scope="col">Return</th>
                        <th scope="col">Chance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rules.multipliers.map((multiplier, slot) => (
                        <tr key={slot}>
                          <td>{slot + 1}</td>
                          <td>{multiplier}×</td>
                          <td>{((rules.weights[slot] / rules.bound) * 100).toFixed(3)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </S.Table>
                  <S.Note>
                    The theoretical return is {rules.rtp * 100}%. The house edge is {(1 - rules.rtp) * 100}%. These are
                    long-run averages, not a promise for a session.
                  </S.Note>
                </S.Details>
                <S.Details>
                  <summary>How to verify your path</summary>
                  <S.Note>
                    The casino commits to a secret seed before you bet. Your browser adds a fresh seed, then the casino
                    reveals its seed with the settled receipt. Open any receipt to independently check the commitment,
                    all steps, and payout.
                  </S.Note>
                  <S.Note>
                    The outcome is settled before the animation begins. The animation follows the recorded path and
                    never changes your result.
                  </S.Note>
                </S.Details>
                <S.Details>
                  <summary>The casino fund</summary>
                  <S.Note>
                    Every accepted wager has its payout covered. Limits adjust to the available casino balance, separate
                    from the board-game reward pool.
                  </S.Note>
                  <S.Note>Available: {summary ? summary.fund.available.toLocaleString() : '—'} TNB</S.Note>
                </S.Details>
                <S.Note>Play for fun. Decide your limit before you start.</S.Note>
              </S.Card>
            </S.Lower>
          </>
        )}
      </S.Floor>
      {!puzzleMode && summary?.can_manage && self.id && (
        <S.Admin>
          <FundControls onSuccess={handleFundSuccess} userId={self.id} />
        </S.Admin>
      )}
    </S.Page>
  );
};

const Home = () => (
  <CasinoSession>
    <PlinkoGame />
  </CasinoSession>
);

export default Home;
