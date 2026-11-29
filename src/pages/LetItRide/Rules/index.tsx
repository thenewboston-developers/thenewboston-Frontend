import useAnalyticsExposure from 'hooks/useAnalyticsExposure';
import {CasinoGame} from 'types/casino';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';
import {getLetItRidePaytable} from 'utils/letItRide';

import * as P from '../Styles';

import * as S from './Styles';

// How a hand is played, the best way to play it, and why it can be trusted
const Rules = ({game, rulesVersion}: {game?: CasinoGame; rulesVersion?: number}) => {
  const version = rulesVersion ?? game?.rules_version ?? 1;
  const maxOdds = getLetItRidePaytable(version)[0].odds;
  const historicalHouseEdge = version === 2 ? 37963 / 1082900 : 7979 / 249900;
  const houseEdge = game?.rules_version === version ? game.house_edge_per_bet : historicalHouseEdge;
  const exposure = useAnalyticsExposure<HTMLElement>('let_it_ride_rules', () =>
    captureGameplayEvent('game_help_viewed', 'let_it_ride', {help_topic: 'rules'}),
  );
  return (
    <S.Rules aria-labelledby="let-it-ride-rules-heading" id="let-it-ride-rules" ref={exposure} tabIndex={-1}>
      <P.PanelEyebrow>The house rules</P.PanelEyebrow>
      <P.PanelHeading id="let-it-ride-rules-heading">Three bets down. Two chances to change your mind.</P.PanelHeading>
      <S.Columns>
        <div>
          <h3>How a hand goes</h3>
          <ol>
            <li>Place three equal bets and deal. You get three cards; two community cards wait face down.</li>
            <li>Look at your three cards, then let bet 1 ride or pull it back.</li>
            <li>The first community card turns over. Let bet 2 ride or pull it back.</li>
            <li>The last card turns. Your five cards are paid on every bet still on the table.</li>
          </ol>
          <p>
            Bet 3 always plays. A bet you pull back returns to your wallet when the hand ends, a moment later. You need
            a pair of tens or better to win, and you are not playing against a dealer.
          </p>
        </div>
        <div>
          <h3>When to let it ride</h3>
          <p>With three cards, let bet 1 ride when you hold:</p>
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
          <p>With four cards, let bet 2 ride when you hold:</p>
          <ul>
            <li>any hand that already pays</li>
            <li>four cards of one suit</li>
            <li>four cards in a row, from 2-3-4-5 up to 10-J-Q-K</li>
            <li>four different cards that are all tens or higher</li>
          </ul>
          <p>
            Aces count high here. Otherwise pull the bet back. This is the best play for every possible deal; turn on
            Hints at the table to have it pointed out.
          </p>
        </div>
        <div>
          <h3>Fair, and paid in full</h3>
          <p>
            One fresh 52-card deck is used for every hand. All five cards are fixed the moment you bet, by a seed the
            casino commits to beforehand and one your browser adds. The casino reveals its seed when the hand ends; open
            a receipt under Recent hands to deal the same cards in your browser.
          </p>
          <p>
            {game
              ? `Played the best way, this paytable keeps about ${((houseEdge ?? 0) * 100).toFixed(2)}% of one bet per hand. A royal flush pays ${maxOdds.toLocaleString()} to 1 on every riding bet.`
              : 'The paytable and table limits load from the casino before you can deal.'}{' '}
            Every accepted hand has its biggest possible payout covered. A hand already in play keeps the paytable it
            was dealt with; its hints follow that paytable too.
          </p>
          <p>
            A hand left unfinished for 10 minutes is completed for you: an undecided bet rides only if your cards
            already pay, and is pulled back otherwise.
          </p>
        </div>
      </S.Columns>
    </S.Rules>
  );
};

export default Rules;
