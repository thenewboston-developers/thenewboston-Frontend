import {useRef} from 'react';
import {CircleHelp, X} from 'lucide-react';

import useAnalyticsExposure from 'hooks/useAnalyticsExposure';
import {CasinoGame} from 'types/casino';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';
import {getLetItRidePaytable} from 'utils/letItRide';

import * as P from '../Styles';

import * as S from './Styles';

// How a hand is played, the best way to play it, and why it can be trusted
const Rules = ({game, rulesVersion}: {game?: CasinoGame; rulesVersion?: number}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const version = rulesVersion ?? game?.rules_version ?? 1;
  const maxOdds = getLetItRidePaytable(version)[0].odds;
  const historicalHouseEdge = version === 2 ? 37963 / 1082900 : 7979 / 249900;
  const houseEdge = game?.rules_version === version ? game.house_edge_per_bet : historicalHouseEdge;
  const exposure = useAnalyticsExposure<HTMLDivElement>('let_it_ride_rules', () =>
    captureGameplayEvent('game_help_viewed', 'let_it_ride', {help_topic: 'rules'}),
  );
  return (
    <>
      <S.Help aria-haspopup="dialog" aria-label="How to play" onClick={() => dialog.current?.showModal()} type="button">
        <CircleHelp aria-hidden size={18} />
        <span>How to play</span>
      </S.Help>
      <S.Rules aria-labelledby="lantern-five-rules-heading" id="lantern-five-rules" ref={dialog}>
        <S.Header ref={exposure}>
          <P.PanelHeading id="lantern-five-rules-heading">How to play Lantern Five</P.PanelHeading>
          <S.Close aria-label="Close rules" onClick={() => dialog.current?.close()} type="button">
            <X aria-hidden size={20} />
          </S.Close>
        </S.Header>
        <S.Body>
          <p>
            Make a five-card poker hand with <strong>a pair of tens or better</strong>. You play against the paytable.
          </p>
          <ol>
            <li>
              <strong>Deal.</strong> Place three equal bets to see your three cards. Two lantern cards stay face down.
            </li>
            <li>
              <strong>Decide on bet 1.</strong> Choose Keep to leave it in play or Bank to set it aside. Then flip the
              first lantern card.
            </li>
            <li>
              <strong>Decide on bet 2.</strong> Make the same choice with four cards showing. Bet 3 always stays in
              play.
            </li>
            <li>
              <strong>Reveal the last card.</strong> Each bet still in play wins or loses with your final hand. Banked
              bets return to your wallet now.
            </li>
          </ol>
          <p>
            Turn on Hints to see the best play. For a free puzzle, open <strong>Light the lanterns</strong> and identify
            the strongest finish possible before each card turns over. Each correct answer lights one lantern. Your
            answers have no effect on your cards or payout. You can also practice without a wager.
          </p>
          <details>
            <summary>When to keep a bet</summary>
            <p>With three cards, keep bet 1 if you have one of the following.</p>
            <ul>
              <li>a pair of tens or better, or three of a kind</li>
              {version === 2 ? (
                <>
                  <li>three suited cards in a row, except ace-two-three or two-three-four</li>
                  <li>three suited cards with one gap, at least one of them a ten or higher</li>
                </>
              ) : (
                <li>three suited cards in a row or with one gap, at least one of them a ten or higher</li>
              )}
              <li>three suited cards with two gaps, at least two of them tens or higher</li>
              {version !== 2 && <li>a ten, jack and queen of any suits</li>}
            </ul>
            <p>With four cards, keep bet 2 if you have one of the following.</p>
            <ul>
              <li>any hand that already pays</li>
              <li>four cards of one suit</li>
              <li>four cards in a row, from 2-3-4-5 up to 10-J-Q-K</li>
              <li>four different cards that are all tens or higher</li>
            </ul>
            <p>Aces count high here. Otherwise, bank the bet.</p>
          </details>
          <details>
            <summary>Provably fair deals and payouts</summary>
            <p>
              One fresh 52-card deck is used for every hand. All five cards are fixed the moment you bet, by a seed the
              casino commits to beforehand and one your browser adds. The casino reveals its seed when the hand ends.
              Open a receipt under Recent hands to deal the same cards in your browser.
            </p>
            <p>
              {game
                ? `Played the best way, this paytable keeps about ${((houseEdge ?? 0) * 100).toFixed(2)}% of one bet per hand. A royal flush pays ${maxOdds.toLocaleString()} to 1 on each active bet.`
                : 'The paytable and table limits load from the casino before you can deal.'}{' '}
              Every accepted hand has its biggest possible payout covered. A hand already in play keeps the paytable it
              was dealt with. Its hints follow that paytable too.
            </p>
          </details>
          <details>
            <summary>What if I leave?</summary>
            <p>
              You can come back to an unfinished hand. After 10 minutes the casino finishes it for you. An undecided bet
              stays in play only if your cards already pay. Otherwise the casino banks it.
            </p>
          </details>
        </S.Body>
      </S.Rules>
    </>
  );
};

export default Rules;
