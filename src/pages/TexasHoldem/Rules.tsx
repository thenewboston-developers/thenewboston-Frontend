import {captureGameRulesToggle} from 'utils/gameHelpAnalytics';

import Rankings from './Rankings';
import * as S from './Styles';

const Rules = () => (
  <S.Rules onToggle={(event) => captureGameRulesToggle('texas_holdem', event)}>
    <summary>How to play Texas Hold’em</summary>
    <S.RuleGrid>
      <div>
        <h3>A hand, step by step</h3>
        <ol>
          <li>
            <b>Chips and blinds.</b> Everyone starts with 1,000 play chips. They have no cash value and never leave the
            table. Two players post the blinds, 5 and 10, and the dealer button moves one seat clockwise each hand.
            Heads up, the dealer posts the small blind.
          </li>
          <li>
            <b>Your cards.</b> You get two private cards. After the first bets, three shared cards appear (the flop),
            then one more (the turn) and a last one (the river), with a round of betting after each.
          </li>
          <li>
            <b>Your move.</b> Check to pass when you owe nothing, call to match the bet, or fold to give up the hand. To
            raise, choose the total you want to have in for the round, counting chips you already bet. A player who is
            all in can win only the part of each bet they matched.
          </li>
          <li>
            <b>Winning.</b> Win when everyone else folds, or make the best five cards from your two and the five shared
            ones. Tied hands split the pot.
          </li>
          <li>
            <b>The clock.</b> At a table with other members you have 60 seconds to act. If time runs out you check when
            you can and fold when you cannot. Computer games have no clock. Come back through the lobby to keep your
            seat. A table closes after 24 hours with no play.
          </li>
        </ol>
      </div>
      <div>
        <h3>Hands, strongest first</h3>
        <Rankings />
      </div>
    </S.RuleGrid>
  </S.Rules>
);

export default Rules;
