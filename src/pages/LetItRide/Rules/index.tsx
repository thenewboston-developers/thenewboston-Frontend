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
      <S.Rules aria-labelledby="let-it-ride-rules-heading" id="let-it-ride-rules" ref={dialog}>
        <S.Header ref={exposure}>
          <P.PanelHeading id="let-it-ride-rules-heading">How to play Let It Ride</P.PanelHeading>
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
              <strong>Deal.</strong> Place three equal bets to see your three cards. The two community cards stay face
              down.
            </li>
            <li>
              <strong>Decide on bet 1.</strong> Let it ride to keep it in play, or pull it back. Then the first
              community card turns over.
            </li>
            <li>
              <strong>Decide on bet 2.</strong> Make the same choice with four cards showing. Bet 3 always stays in
              play.
            </li>
            <li>
              <strong>Reveal the last card.</strong> Each bet still riding wins or loses with your final hand. Any bets
              you pulled back return to your wallet now.
            </li>
          </ol>
          <p>Turn on Hints at the table to see the best play for your cards.</p>
          <details>
            <summary>When to let it ride</summary>
            <p>With three cards, let bet 1 ride if you have one of the following.</p>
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
            <p>With four cards, let bet 2 ride if you have one of the following.</p>
            <ul>
              <li>any hand that already pays</li>
              <li>four cards of one suit</li>
              <li>four cards in a row, from 2-3-4-5 up to 10-J-Q-K</li>
              <li>four different cards that are all tens or higher</li>
            </ul>
            <p>Aces count high here. Otherwise pull the bet back.</p>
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
                ? `Played the best way, this paytable keeps about ${((houseEdge ?? 0) * 100).toFixed(2)}% of one bet per hand. A royal flush pays ${maxOdds.toLocaleString()} to 1 on every riding bet.`
                : 'The paytable and table limits load from the casino before you can deal.'}{' '}
              Every accepted hand has its biggest possible payout covered. A hand already in play keeps the paytable it
              was dealt with. Its hints follow that paytable too.
            </p>
          </details>
          <details>
            <summary>What if I leave?</summary>
            <p>
              You can come back to an unfinished hand. After 10 minutes the casino finishes it for you. An undecided bet
              rides only if your cards already pay. Otherwise it is pulled back.
            </p>
          </details>
        </S.Body>
      </S.Rules>
    </>
  );
};

export default Rules;
