import {SFC} from 'types';
import {captureGameRulesToggle} from 'utils/gameHelpAnalytics';

import * as S from './Styles';

const Rules: SFC = ({className}) => (
  <S.Rules className={className} onToggle={(event) => captureGameRulesToggle('battleship', event)}>
    <summary>How to play Shoal Survey</summary>
    <ol>
      <li>
        Hide five shoals on your 10 × 10 reef. Line up 5 sardines, 4 anchovies, 3 mackerel, 3 snapper and 2 tuna in
        separate horizontal or vertical groups. Shoals can touch but cannot overlap.
      </li>
      <li>
        Both players have five minutes to lock their maps. If only one is ready at the deadline, that player wins. If
        neither is ready, both stakes are refunded.
      </li>
      <li>
        Take turns scanning one square of the other reef. A scan shows a fish or open water. Find every fish in a shoal
        to reveal its species.
      </li>
      <li>
        Every fifth scan you make sends a pulse. The number counts all fish in the surrounding squares, including
        diagonals and fish already found. The center square is excluded. A zero means you can skip every neighbor.
      </li>
      <li>
        Find all 17 fish first to win. Your clock runs only during your turn. Running out of time or resigning loses the
        match.
      </li>
      <li>
        Computer games are free. Human matches can be free or use equal, fixed TNB stakes. The winner receives both
        stakes. A canceled, declined, or expired invitation refunds the challenger.
      </li>
      <li>
        Only the two players can open a match. Both players see scans, pulse counts and completed shoals. Unscanned fish
        stay hidden from the other player.
      </li>
    </ol>
  </S.Rules>
);

export default Rules;
