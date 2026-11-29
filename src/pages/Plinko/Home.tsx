import {FormEvent, useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ShieldCheck, Volume2, VolumeX} from 'lucide-react';

import FundControls from 'components/Casino/FundControls';
import CasinoSession from 'components/Casino/Session';
import useCasinoWager from 'components/Casino/useCasinoWager';
import useMotion from 'pages/Slots/useMotion';
import {CasinoBet} from 'types/casino';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';
import {getPlinkoRules, PLINKO_RULES} from 'utils/plinkoRules';

import Board from './Board';
import History from './History';
import * as S from './Styles';
import usePlinkoSounds from './usePlinkoSounds';
import {isPlinkoResult, MAX_BALLS} from './utils';

const PlinkoGame = () => {
  const [activeBets, setActiveBets] = useState<CasinoBet[]>([]);
  const [busy, setBusy] = useState(false);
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
  const {playDrop, playLanding, playPeg, soundEnabled, toggleSound, unlockSound} = usePlinkoSounds();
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
  const atCapacity = activeBets.length >= MAX_BALLS;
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
    // Recovery is a receipt, not a new drop: do not replay animation or sounds after a reload.
    processedRequests.current.add(receipt.request_id);
    setRevealed(receipt);
  }, [receipt]);

  const handleDrop = async (event?: FormEvent) => {
    event?.preventDefault();
    if (
      inFlight.current ||
      activeBetsRef.current.length >= MAX_BALLS ||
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
      playDrop();
    } else {
      setRevealed(bet);
    }
  };

  const handleQuickBet = (value: number) => {
    setAmount(String(Math.max(minBet, Math.floor(Math.min(maxBet, value) / betIncrement) * betIncrement)));
  };

  let resultTitle = `One ball. ${rules.rows} bounces.`;
  let resultDetail = 'Choose your wager and let it drop.';
  if (revealed) {
    resultTitle = `${revealed.payout.toLocaleString()} TNB returned`;
    resultDetail = lastResult
      ? `Pocket ${lastResult.result.slot + 1} · ${lastResult.result.multiplier}× · Net ${lastResult.profit > 0 ? '+' : ''}${lastResult.profit.toLocaleString()} TNB`
      : `Your ${revealed.game} bet was confirmed.`;
  } else if (activeBets.length) {
    resultTitle = 'Finding their way…';
    resultDetail = 'Each ball has its own wager and result.';
  } else if (busy) {
    resultTitle = 'Confirming your wager…';
    resultDetail = 'Your ball drops when its wager is confirmed.';
  }

  return (
    <S.Page>
      <S.BackLink to="/games">← All games</S.BackLink>
      <S.Header>
        <div>
          <h1>Plinko</h1>
          <p>A little bounce. A little suspense. A pocket of possibility.</p>
        </div>
        <S.Status data-available={available} role="status">
          {availability}
        </S.Status>
      </S.Header>
      <S.Floor>
        <S.Layout>
          <S.Controls onSubmit={handleDrop}>
            <div>
              <S.Eyebrow>The thenewboston casino</S.Eyebrow>
              <S.Stat>
                <span>Your balance</span>
                <strong>
                  {isAuthenticated && displayedBalance !== undefined ? `${displayedBalance.toLocaleString()} TNB` : '—'}
                </strong>
              </S.Stat>
            </div>
            {!isAuthenticated && (
              <div>
                <S.Note>Sign in to drop a ball with coins from your TNB wallet.</S.Note>
                <S.AuthButtons />
              </div>
            )}
            {isAuthenticated && pending && (
              <div>
                <S.Note>
                  A {pending.payload.amount.toLocaleString()} TNB {pending.payload.game.replace(/_/g, ' ')} bet is
                  awaiting confirmation. Retry the same wager to safely recover its result.
                </S.Note>
                <S.DropButton disabled={busy || atCapacity} onClick={() => handleDrop()} type="button">
                  {busy ? 'Checking your bet…' : 'Retry same bet'}
                </S.DropButton>
              </div>
            )}
            {isAuthenticated && !pending && (
              <>
                <S.Field>
                  <label htmlFor="plinko-bet-amount">Bet amount · TNB</label>
                  <S.Input
                    aria-describedby="plinko-bet-limit"
                    disabled={busy}
                    id="plinko-bet-amount"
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
                    <S.Button disabled={busy || maxBet < minBet} onClick={() => handleQuickBet(minBet)} type="button">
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
                  <S.Note id="plinko-bet-limit">
                    {game
                      ? `Minimum ${minBet.toLocaleString()} · Maximum ${maxBet.toLocaleString()} TNB${betIncrement > 1 ? ` · Multiples of ${betIncrement}` : ''}`
                      : 'Loading bet limits…'}
                  </S.Note>
                </S.Field>
                <S.DropButton
                  disabled={busy || atCapacity || !canPlace || !supportedRules || finishingPreviousBoard}
                  type="submit"
                >
                  <ArrowDown aria-hidden size={18} />
                  {busy ? 'Confirming…' : 'Drop ball'}
                  {!busy && validStake && <span>{stake.toLocaleString()} TNB</span>}
                </S.DropButton>
                <S.Note>
                  Each click places one separate wager. Drop again as soon as it is confirmed, while other balls are
                  still bouncing.
                </S.Note>
              </>
            )}
            <S.Stats>
              <S.Stat aria-live="polite">
                <span>Balls in play</span>
                <strong>
                  {activeBets.length} / {MAX_BALLS}
                </strong>
              </S.Stat>
              {atCapacity && <S.Note>Eight balls are in play. Wait for one to land before dropping another.</S.Note>}
              <S.Stat>
                <span>Rows</span>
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
              <S.Note>Whole TNB wagers. Payouts include your stake. Each drop is independent.</S.Note>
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
                {boardRules.rows} rows · {boardRules.rows + 1} pockets
              </span>
              <span>
                <ShieldCheck aria-hidden size={14} /> Provably fair
              </span>
            </S.BoardHeader>
            <S.BoardToolbar>
              <span>
                {activeBets.length} {activeBets.length === 1 ? 'ball' : 'balls'} in play
              </span>
              <S.SoundButton aria-label="Plinko sound" aria-pressed={soundEnabled} onClick={toggleSound} type="button">
                {soundEnabled ? <Volume2 aria-hidden size={16} /> : <VolumeX aria-hidden size={16} />}
                Sound {soundEnabled ? 'on' : 'off'}
              </S.SoundButton>
            </S.BoardToolbar>
            <Board
              animate={animate}
              bets={activeBets}
              lastBet={lastResult?.rules_version === boardVersion ? lastResult : null}
              onComplete={handleComplete}
              onPeg={playPeg}
              rulesVersion={boardVersion}
            />
            <S.Result aria-label="Plinko result" data-won={!!lastResult && lastResult.profit > 0} role="status">
              <strong>{resultTitle}</strong>
              <span>{resultDetail}</span>
            </S.Result>
          </S.BoardColumn>
        </S.Layout>
        <S.Lower>
          <History bets={recentBets} isAuthenticated={isAuthenticated} userId={self.id} />
          <S.Card>
            <S.Eyebrow>Know your game</S.Eyebrow>
            <h2>Every bounce has a 50/50 chance.</h2>
            <S.Note>
              The ball moves left or right at each peg. Its final pocket sets your total return: wager × multiplier. A
              multiplier below 1× returns part of your stake; 1× returns your stake.
            </S.Note>
            <S.Details
              onToggle={(event) =>
                captureGameplayEvent(event.currentTarget.open ? 'game_help_opened' : 'game_help_closed', 'plinko', {
                  help_topic: 'rules',
                })
              }
            >
              <summary>All pockets, payouts &amp; probabilities</summary>
              <S.Note>
                Pockets run left to right. The displayed multipliers apply to the current {rules.rows}-row board.
              </S.Note>
              <S.Table>
                <thead>
                  <tr>
                    <th scope="col">Pocket</th>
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
              <summary>How to verify your drop</summary>
              <S.Note>
                The casino commits to a secret seed before you bet. Your browser adds a fresh seed, then the casino
                reveals its seed with the settled receipt. Open any receipt to independently check the commitment, all
                steps, and payout.
              </S.Note>
              <S.Note>
                The outcome is settled before the animation begins. The animation follows the recorded path and never
                changes your result.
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
      </S.Floor>
      {summary?.can_manage && self.id && (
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
