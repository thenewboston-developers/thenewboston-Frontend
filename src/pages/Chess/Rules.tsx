import {captureGameRulesToggle} from 'utils/gameHelpAnalytics';

import * as S from './Styles';

const Rules = () => (
  <S.Rules onToggle={(event) => captureGameRulesToggle('chess', event)}>
    <summary>How to play Chess</summary>
    <p>
      White moves first. Select a piece to see its legal moves, then choose a destination. You win by
      <strong> checkmate</strong> when your opponent’s king is under attack and has no legal escape. You can never leave
      your own king in check.
    </p>
    <ul>
      <li>
        <strong>King</strong> moves one square in any direction. To castle, move the king two squares toward a rook.
        Neither piece can have moved, all squares between them must be empty, and the king can’t start in, pass through
        or end in check.
      </li>
      <li>
        <strong>Rooks</strong> move in straight lines along ranks or files. <strong>Bishops</strong> move diagonally.
        The <strong>queen</strong> can do both. All three stop at the first piece in their path.
      </li>
      <li>
        A <strong>knight</strong> moves two squares in one direction and one at a right angle. It can jump over pieces.
      </li>
      <li>
        <strong>Pawns</strong> advance one square, or two on their first move if the path is clear. They capture one
        square diagonally forward. On the last rank, choose a queen, rook, bishop or knight for promotion.
      </li>
      <li>
        <strong>En passant</strong> lets a pawn capture an opposing pawn that just advanced two squares to land beside
        it. Move diagonally onto the square it passed through. This is only available on your next move.
      </li>
    </ul>
    <p>
      <strong>Draws</strong> are automatic on stalemate (no legal move and no check), insufficient mating material, the
      third occurrence of the same position, or 50 moves by each player without a pawn move or capture.
    </p>
    <p>
      <strong>Clocks</strong> count down on your turn, even if you leave the page. Resigning loses the game. Running out
      of time also loses unless your opponent lacks mating material, in which case it’s a draw.
    </p>
    <p>
      <strong>Stakes and rewards.</strong> For a challenge, each player stakes the same amount of TNB. The winner
      receives both stakes. Draws and unaccepted challenges are refunded. Playing the computer is free. Signed-in
      players can earn TNB for eligible checkmates while the community game fund has coins.
    </p>
  </S.Rules>
);

export default Rules;
