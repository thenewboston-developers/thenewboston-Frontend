import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, Layers, Lightbulb, Minus, Plus, Volume2, VolumeX, Wallet} from 'lucide-react';

import FundControls from 'components/Casino/FundControls';
import ShareRound from 'components/Casino/ShareRound';
import {CasinoBet, LetItRideAction} from 'types/casino';
import {getCasinoGameLink} from 'utils/casino';
import {BETS, getBestPlay, getMadeHand} from 'utils/letItRide';

import Bank from '../Bank';
import Felt from '../Felt';
import Hands from '../Hands';
import {prefersReducedMotion, useCountUp} from '../hooks';
import Paytable from '../Paytable';
import Puzzle from '../Puzzle';
import Rules from '../Rules';
import useLetItRide, {isLetItRideBet} from '../useLetItRide';
import useSounds from '../useSounds';
import {describeOutcome, formatCountdown, formatTnb, getBet, getHandLabel, getPulled, getVisibleCards} from '../utils';

import * as S from './Styles';

export const HINTS_STORAGE_KEY = 'thenewboston.letItRide.hints';

const BET_CHIPS = [1, 2, 5, 10, 25, 100];
// A card turning over, and a beat to take it in before anything else can be pressed
const TURN_DURATION = 750;

const readHints = () => {
  try {
    return window.localStorage.getItem(HINTS_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

/**
 * The Lantern Five table: five cards, three bets and the two decisions in between. The casino fixes the whole deal when
 * the bets are placed; the table shows three cards, turns a community card after each decision, and only shows what a
 * hand paid once its last card has finished turning.
 */
const Table = () => {
  const [clearedHandId, setClearedHandId] = useState<number | null>(null);
  const [heldBalance, setHeldBalance] = useState<number | null>(null);
  const [hintsOn, setHintsOn] = useState(readHints);
  const [isRecovering, setIsRecovering] = useState(false);
  const [isTurning, setIsTurning] = useState(false);
  const [now, setNow] = useState(Date.now());
  const balanceLoaded = useRef(false);
  const felt = useRef<HTMLDivElement>(null);
  const live = useRef(true);
  const seat = useLetItRide();
  const {soundEnabled, sounds, toggleSound} = useSounds();
  const turnTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const {game, hand, otherBet, pendingAction, pendingBet, summary, wallet} = seat;
  const balance = heldBalance ?? wallet?.balance ?? 0;
  const isOpen = hand?.status === 'open';
  // A finished hand is only "over" on screen once its last card has turned
  const isOver = hand?.status === 'settled' && !isTurning;
  const tableRulesVersion = hand && !isOver ? hand.rules_version : (game?.rules_version ?? 1);
  const showingOldResult = !!hand && isOver && hand.rules_version !== tableRulesVersion;
  const isLocked = seat.isBusy || isTurning || !!pendingAction || !!pendingBet || seat.storageError;
  // Changing the next bet clears the old layout. The result remains in the history.
  const shownHand = hand?.id === clearedHandId ? null : hand;
  const bet = shownHand ? getBet(shownHand) : seat.unit;
  const decision = hand?.result.decisions.length ?? 0;
  const remaining = hand?.result.expires_at
    ? Math.max(0, Math.ceil((Date.parse(hand.result.expires_at) - now) / 1000))
    : 0;
  const shownBalance = useCountUp(balance, 700, balanceLoaded.current);
  const visibleCards = hand ? getVisibleCards(hand) : [];
  const madeHand = !isTurning && visibleCards.length >= 3 ? getMadeHand(visibleCards) : null;
  const walletBalance = wallet?.balance;
  const winnings = useCountUp(isOver && hand ? hand.payout : 0, 900);

  useEffect(() => {
    live.current = true;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      live.current = false;
      clearInterval(timer);
      clearTimeout(turnTimer.current);
    };
  }, []);

  // A saved deal or decision only needs the player once a send has ended without confirming it; while the first send
  // is still on its way the table simply waits
  useEffect(() => {
    if (!pendingAction && !pendingBet) setIsRecovering(false);
    else if (!seat.isBusy) setIsRecovering(true);
  }, [pendingAction, pendingBet, seat.isBusy]);

  // The balance appears as soon as the wallet loads; only later changes roll
  useEffect(() => {
    if (walletBalance !== undefined) balanceLoaded.current = true;
  }, [walletBalance]);

  const handleAct = async (action?: LetItRideAction) => {
    if (seat.isBusy || isTurning) return;
    sounds.chip();
    setHeldBalance(walletBalance ?? null);
    present(await seat.act(action));
  };

  const handleDeal = async () => {
    if (seat.isBusy || isTurning) return;
    sounds.chips();
    showFelt();
    present(await seat.deal());
  };

  const handleHintsToggle = () => {
    setHintsOn((value) => {
      try {
        window.localStorage.setItem(HINTS_STORAGE_KEY, String(!value));
      } catch {
        // The preference simply lasts for this visit
      }
      return !value;
    });
  };

  const handleUnitChange = (value: number) => {
    if (isLocked || isOpen) return;
    const next = Math.max(seat.minUnit, Math.min(seat.maxUnit, Math.floor(value)));
    if (next !== seat.unit) {
      if (hand && isOver) setClearedHandId(hand.id);
      sounds.chip();
    }
    // An explicit selection takes precedence over a late response with the member's last bet.
    seat.setUnit(next);
  };

  // After a deal or a decision is confirmed: let the cards finish moving before anything else can be pressed, and hold
  // the balance where it was so the payout never arrives before the card that explains it
  const present = (confirmed: CasinoBet | null) => {
    if (!live.current) return;
    if (!isLetItRideBet(confirmed)) {
      setHeldBalance(null);
      return;
    }
    if (confirmed.result.decisions.length) sounds.flip();
    else sounds.card();

    const finish = () => {
      setHeldBalance(null);
      setIsTurning(false);
      if (confirmed.status === 'settled') {
        if (confirmed.profit > 0) sounds.win();
        else sounds.lose();
      }
    };
    if (prefersReducedMotion()) {
      finish();
      return;
    }
    setIsTurning(true);
    clearTimeout(turnTimer.current);
    turnTimer.current = setTimeout(finish, TURN_DURATION);
  };

  // On a phone the Deal button sits below the cards: bring the felt back into view for the deal
  const showFelt = () => {
    const element = felt.current;
    if (!element?.scrollIntoView) return;
    const {bottom, top} = element.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    element.scrollIntoView({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'});
  };

  let availability = 'Opening the table…';
  if (seat.loadError) availability = 'Casino status unavailable';
  else if (summary && !summary.fund.enabled) availability = 'Casino closed';
  else if (game && !game.enabled) availability = 'Table closed';
  else if (game) availability = seat.available ? 'Table open' : 'Table unavailable';

  let blocker = '';
  if (seat.loadError) blocker = 'Refresh the casino status before placing a bet.';
  else if (!summary || !game) blocker = 'Opening the table…';
  else if (!summary.fund.enabled) blocker = 'The casino is closed to new wagers.';
  else if (!game.enabled) blocker = 'Lantern Five is currently closed.';
  else if (!seat.isSupported) blocker = 'This table has updated rules. Refresh the page before placing a new wager.';
  else if (seat.maxUnit < seat.minUnit)
    blocker = 'The casino fund cannot cover the minimum bets right now. Please check back later.';
  else if (!wallet) blocker = 'You need TNB in your wallet to play.';
  else if (seat.stake > wallet.balance)
    blocker = 'Your TNB wallet does not have enough coins for three bets this size.';

  const renderBalance = () =>
    seat.isAuthenticated && (
      <S.Balance aria-label={`Wallet balance ${formatTnb(balance)}`}>
        <Wallet aria-hidden size={16} />
        <strong>{wallet || heldBalance !== null ? shownBalance.toLocaleString() : '—'}</strong>
        TNB
      </S.Balance>
    );

  const renderDecision = () => {
    const advice = hintsOn && hand && !isTurning ? getBestPlay(visibleCards, hand.rules_version) : null;
    const timer = remaining
      ? `Finishes on its own in ${formatCountdown(remaining)}. Your hand is saved if you leave.`
      : 'Time is up. The casino is finishing this hand…';
    return (
      <>
        <S.Meta>
          <S.Prompt>
            Decision {Math.min(decision + 1, 2)} of 2 · {formatTnb(bet)}
          </S.Prompt>
          {renderBalance()}
        </S.Meta>
        <S.Choices>
          <S.ChoiceButton
            $suggested={advice === 'pull'}
            disabled={isLocked || !hand?.result.available_actions.includes('pull')}
            onClick={() => handleAct('pull')}
            type="button"
          >
            Bank
            <small>Return {formatTnb(bet)} at the end</small>
          </S.ChoiceButton>
          <S.ChoiceButton
            $primary
            $suggested={advice === 'ride'}
            disabled={isLocked || !hand?.result.available_actions.includes('ride')}
            onClick={() => handleAct('ride')}
            type="button"
          >
            Keep
            <small>Leave {formatTnb(bet)} in play</small>
          </S.ChoiceButton>
        </S.Choices>
        {advice && (
          <S.Advice>
            <Lightbulb aria-hidden size={16} />
            Best play is to {advice === 'ride' ? 'keep' : 'bank'}
            {madeHand ? ' — this hand already pays and cannot lose.' : '.'}
          </S.Advice>
        )}
        <S.Note>{isTurning ? 'Revealing cards…' : timer}</S.Note>
      </>
    );
  };

  const renderBetting = () => (
    <>
      <S.Meta>
        <S.BetLabel id="lantern-five-bet-label">
          Each bet
          {seat.maxUnit >= seat.minUnit && (
            <span>
              Limit {seat.minUnit.toLocaleString()} to {seat.maxUnit.toLocaleString()} TNB a bet
            </span>
          )}
        </S.BetLabel>
        {renderBalance()}
      </S.Meta>
      <S.BetRow>
        <S.Stepper>
          <S.StepButton
            aria-label="Lower each bet"
            disabled={isLocked || seat.unit <= seat.minUnit}
            onClick={() => handleUnitChange(seat.unit - 1)}
            type="button"
          >
            <Minus aria-hidden size={18} />
          </S.StepButton>
          <S.BetValue aria-labelledby="lantern-five-bet-label" aria-live="polite" role="status">
            {seat.unit.toLocaleString()} <span>TNB</span>
          </S.BetValue>
          <S.StepButton
            aria-label="Raise each bet"
            disabled={isLocked || seat.unit >= seat.maxUnit}
            onClick={() => handleUnitChange(seat.unit + 1)}
            type="button"
          >
            <Plus aria-hidden size={18} />
          </S.StepButton>
        </S.Stepper>
        <S.Rack aria-label="Quick bet sizes" role="group">
          {BET_CHIPS.filter((value) => value >= seat.minUnit && value <= Math.max(seat.maxUnit, seat.minUnit)).map(
            (value) => (
              <S.RackButton
                $selected={seat.unit === value}
                aria-label={`Bet ${value} TNB on each spot`}
                aria-pressed={seat.unit === value}
                disabled={isLocked || value > seat.maxUnit}
                key={value}
                onClick={() => handleUnitChange(value)}
                type="button"
              >
                {value}
              </S.RackButton>
            ),
          )}
          <S.RackButton
            disabled={isLocked || seat.maxUnit < seat.minUnit || seat.unit === seat.maxUnit}
            onClick={() => handleUnitChange(seat.maxUnit)}
            type="button"
          >
            Max
          </S.RackButton>
        </S.Rack>
        <S.DealButton disabled={!seat.canDeal || isTurning} onClick={handleDeal} type="button">
          <Layers aria-hidden size={20} />
          {seat.isBusy ? 'Dealing…' : `${hand ? 'Deal again' : 'Deal'} · ${formatTnb(seat.stake)}`}
        </S.DealButton>
      </S.BetRow>
      {blocker && <S.Note>{blocker}</S.Note>}
    </>
  );

  const renderControls = () => {
    if (!seat.isAuthenticated) {
      return (
        <S.Guest>
          <div>
            <S.Prompt>Sign in to take a seat</S.Prompt>
            <S.Note>Play with TNB from your wallet.</S.Note>
          </div>
          <S.AuthButtons />
        </S.Guest>
      );
    }
    if (pendingAction && isRecovering) {
      return (
        <>
          <S.Note>
            Your decision to {pendingAction.payload.action === 'ride' ? 'keep' : 'bank'} the bet is awaiting
            confirmation. Retrying sends the same decision, which can only be applied once.
          </S.Note>
          <S.DealButton disabled={seat.isBusy || seat.storageError} onClick={() => handleAct()} type="button">
            {seat.isBusy ? 'Confirming…' : 'Retry same decision'}
          </S.DealButton>
        </>
      );
    }
    if (pendingBet && isRecovering) {
      const pendingGame = getCasinoGameLink(pendingBet.payload.game);
      return (
        <>
          <S.Note>
            Your {formatTnb(pendingBet.payload.amount)} {pendingGame.name} wager is awaiting confirmation. Retrying uses
            the same wager, even after refreshing this page.
          </S.Note>
          <S.DealButton disabled={seat.isBusy || seat.storageError} onClick={handleDeal} type="button">
            {seat.isBusy ? 'Confirming…' : 'Retry same bet'}
          </S.DealButton>
        </>
      );
    }
    if (!seat.isReady) {
      return (
        <>
          <S.Note>Checking for your unfinished hand…</S.Note>
          <S.GhostButton disabled={seat.isBusy || seat.storageError} onClick={seat.reconnect} type="button">
            Reconnect
          </S.GhostButton>
        </>
      );
    }
    if (isOpen || isTurning) return renderDecision();
    if (otherBet?.status === 'open') {
      const other = getCasinoGameLink(otherBet.game);
      return (
        <S.Note>
          <S.TextLink to={other.path}>Finish your {other.name} hand</S.TextLink> before dealing here. One casino game
          can be in play at a time.
        </S.Note>
      );
    }
    return renderBetting();
  };

  const renderSummary = () => {
    if (!hand || !isOver || !shownHand) return null;
    const pulled = getPulled(hand);
    return (
      <S.Outcome $won={hand.profit > 0} data-testid="lantern-five-outcome">
        <strong>{hand.profit > 0 ? `${winnings.toLocaleString()} TNB returned` : describeOutcome(hand)}</strong>
        <span>
          {hand.profit > 0 ? describeOutcome(hand) : `${formatTnb(hand.total_stake)} staked`}
          {hand.profit > 0 && pulled > 0 && ` · ${pulled === 1 ? '1 bet' : '2 bets'} banked`}
          {hand.settlement_reason === 'timeout' && ' · finished for you when the time ran out'}
        </span>
        <ShareRound bet={hand} detail={getHandLabel(hand.result.hand)} />
      </S.Outcome>
    );
  };

  return (
    <>
      <S.Console aria-label="Lantern Five table" id="lantern-five-table">
        <S.Header>
          <S.Navigation>
            <S.BackLink aria-label="All games" to="/games">
              <ArrowLeft aria-hidden size={18} />
              <span>All games</span>
            </S.BackLink>
            <S.Status $open={seat.available} role="status">
              {availability}
            </S.Status>
          </S.Navigation>
          <S.Tools>
            <S.Toggle
              aria-label="Best-play hints"
              aria-pressed={hintsOn}
              onClick={handleHintsToggle}
              title={hintsOn ? 'Best-play hints are on' : 'Best-play hints are off'}
              type="button"
            >
              <Lightbulb aria-hidden size={18} />
              <span>Hints</span>
            </S.Toggle>
            <S.Toggle
              aria-label={soundEnabled ? 'Sound on' : 'Sound off'}
              aria-pressed={soundEnabled}
              onClick={toggleSound}
              title={soundEnabled ? 'Sound on' : 'Sound off'}
              type="button"
            >
              {soundEnabled ? <Volume2 aria-hidden size={19} /> : <VolumeX aria-hidden size={19} />}
              <span>Sound {soundEnabled ? 'on' : 'off'}</span>
            </S.Toggle>
            <Rules game={game} rulesVersion={tableRulesVersion} />
          </S.Tools>
        </S.Header>
        <S.Play>
          <S.FeltColumn ref={felt}>
            <Felt bet={bet} hand={shownHand} isTurning={isTurning} />
            <S.Rail>
              {renderSummary()}
              {renderControls()}
              {otherBet?.status === 'settled' && (
                <S.Note>
                  Your {getCasinoGameLink(otherBet.game).name} wager was confirmed: {formatTnb(otherBet.payout)}{' '}
                  returned. Its receipt is on the{' '}
                  <S.TextLink to={getCasinoGameLink(otherBet.game).path}>
                    {getCasinoGameLink(otherBet.game).name} page
                  </S.TextLink>
                  .
                </S.Note>
              )}
              {seat.error && <S.Error role="alert">{seat.error}</S.Error>}
              {seat.loadError && (
                <S.GhostButton onClick={seat.refresh} type="button">
                  Refresh casino status
                </S.GhostButton>
              )}
              <Puzzle
                cards={shownHand ? visibleCards : []}
                isTurning={isTurning}
                key={shownHand?.request_id ?? 'practice'}
              />
            </S.Rail>
          </S.FeltColumn>
          <Paytable
            bet={showingOldResult ? seat.unit : bet}
            held={hand && !isOver ? madeHand : null}
            riding={shownHand && !showingOldResult ? shownHand.result.riding : BETS}
            rulesVersion={tableRulesVersion}
            won={shownHand && isOver && !showingOldResult ? shownHand.result.hand : null}
          />
        </S.Play>
      </S.Console>
      {hand && game && hand.rules_version !== game.rules_version && (
        <S.VersionNote>
          {showingOldResult
            ? 'This hand settled on its original paytable. The table now shows the payouts for your next hand.'
            : `The paytable above belongs to this hand. New hands pay ${(game.max_multiplier - 1).toLocaleString()} to 1 for a royal flush.`}
        </S.VersionNote>
      )}
      <S.Panels>
        <Hands
          bets={seat.history.filter((item) => isOver || item.id !== hand?.id)}
          isAuthenticated={seat.isAuthenticated}
          userId={seat.self.id}
        />
        <Bank game={game} summary={summary} />
      </S.Panels>
      {summary?.can_manage && seat.self.id && (
        <S.Admin>
          <FundControls onSuccess={seat.handleFundSuccess} userId={seat.self.id} />
        </S.Admin>
      )}
    </>
  );
};

export default Table;
