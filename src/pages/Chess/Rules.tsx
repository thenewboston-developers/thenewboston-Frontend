import {captureGameRulesToggle} from 'utils/gameHelpAnalytics';

import Piece from './Piece';
import * as S from './Styles';
import {chess} from './theme';

interface Movement {
  // Squares the piece can take on but not simply move to, as [column, row] steps from the piece
  captures?: number[][];
  moves: number[][];
  piece: string;
  // Where the piece stands on the five-by-five diagram
  start: number[];
}

interface Guide extends Movement {
  description: string;
  name: string;
}

const line = (stepX: number, stepY: number): number[][] => [1, 2].map((reach) => [stepX * reach, stepY * reach]);
const DIAGONALS = [...line(1, 1), ...line(1, -1), ...line(-1, 1), ...line(-1, -1)];
const STRAIGHTS = [...line(1, 0), ...line(-1, 0), ...line(0, 1), ...line(0, -1)];

const GUIDES: Guide[] = [
  {
    description:
      'One square in any direction. To castle, move it two squares toward a rook when neither has moved, the squares between are empty and the king is never in check on the way.',
    moves: [-1, 0, 1].flatMap((x) => [-1, 0, 1].filter((y) => x || y).map((y) => [x, y])),
    name: 'King',
    piece: 'K',
    start: [2, 2],
  },
  {
    description: 'Any number of squares in a straight line or along a diagonal. The strongest piece on the board.',
    moves: [...STRAIGHTS, ...DIAGONALS],
    name: 'Queen',
    piece: 'Q',
    start: [2, 2],
  },
  {
    description: 'Any number of squares along a rank or a file, until another piece is in the way.',
    moves: STRAIGHTS,
    name: 'Rook',
    piece: 'R',
    start: [2, 2],
  },
  {
    description: 'Any number of squares along a diagonal, so it stays on squares of one color all game.',
    moves: DIAGONALS,
    name: 'Bishop',
    piece: 'B',
    start: [2, 2],
  },
  {
    description: 'Two squares one way and one to the side, in an L. It is the only piece that jumps over others.',
    moves: [
      [1, 2],
      [2, 1],
      [2, -1],
      [1, -2],
      [-1, -2],
      [-2, -1],
      [-2, 1],
      [-1, 2],
    ],
    name: 'Knight',
    piece: 'N',
    start: [2, 2],
  },
  {
    captures: [
      [-1, -1],
      [1, -1],
    ],
    description:
      'Forward one square, or two on its first move. It takes one square diagonally forward, shown as rings. On the last rank it becomes a queen, rook, bishop or knight.',
    moves: [
      [0, -1],
      [0, -2],
    ],
    name: 'Pawn',
    piece: 'P',
    start: [2, 3],
  },
];

const Diagram = ({captures = [], moves, piece, start}: Movement) => (
  <svg aria-hidden="true" viewBox="0 0 5 5">
    {Array.from({length: 25}, (_, index) => (
      <rect
        fill={(Math.floor(index / 5) + (index % 5)) % 2 ? chess.boardDark : chess.boardLight}
        height="1"
        key={index}
        width="1"
        x={index % 5}
        y={Math.floor(index / 5)}
      />
    ))}
    {moves.map(([x, y]) => (
      <circle cx={start[0] + x + 0.5} cy={start[1] + y + 0.5} fill="#0a2a2e" key={`${x}:${y}`} opacity="0.5" r="0.17" />
    ))}
    {captures.map(([x, y]) => (
      <circle
        cx={start[0] + x + 0.5}
        cy={start[1] + y + 0.5}
        fill="none"
        key={`${x}:${y}`}
        opacity="0.55"
        r="0.33"
        stroke="#0a2a2e"
        strokeWidth="0.1"
      />
    ))}
    <Piece height="1" piece={piece} width="1" x={start[0]} y={start[1]} />
  </svg>
);

const Rules = () => (
  <S.Rules onToggle={(event) => captureGameRulesToggle('chess', event)}>
    <summary>
      <Piece piece="N" />
      How to play Chess
    </summary>
    <S.RulesBody>
      <p>
        White moves first. Select a piece to see its legal moves, then choose a destination, or drag the piece there.
        You win by <strong>checkmate</strong> when your opponent’s king is under attack and has no legal escape. You can
        never leave your own king in check.
      </p>
      <h3>How the pieces move</h3>
      <S.RulesPieces>
        {GUIDES.map((guide) => (
          <S.RulesPiece key={guide.name}>
            <Diagram captures={guide.captures} moves={guide.moves} piece={guide.piece} start={guide.start} />
            <p>
              <strong>{guide.name}</strong>
              {guide.description}
            </p>
          </S.RulesPiece>
        ))}
      </S.RulesPieces>
      <h3>Ratings and progress</h3>
      <p>
        Games against another member count toward your <strong>Blitz</strong> (5 minutes), <strong>Rapid</strong> (10 or
        15 minutes) or <strong>Classical</strong> (30 minutes) rating. Resignations and timeouts count too. Computer
        games and challenges that never start are unrated.
      </p>
      <p>
        Each Elo rating starts at 1200 and changes faster for the first 10 results. Beating a stronger opponent earns
        more points. A draw can earn points against a stronger player or cost points against a weaker one.
      </p>
      <p>
        <strong>Puzzles</strong> have their own rating. Solve the entire line on your first try to earn points. A wrong
        move or revealing the solution counts as a miss. You can replay the puzzle for practice.
      </p>
      <h3>Good to know</h3>
      <S.RulesNotes>
        <p>
          <strong>En passant</strong> lets a pawn capture an opposing pawn that just advanced two squares to land beside
          it. Move diagonally onto the square it passed through. This is only available on your next move.
        </p>
        <p>
          <strong>Draws</strong> are automatic on stalemate (no legal move and no check), insufficient mating material,
          the third occurrence of the same position, or 50 moves by each player without a pawn move or capture.
        </p>
        <p>
          <strong>Clocks</strong> count down on your turn, even if you leave the page. Resigning loses the game. Running
          out of time also loses unless your opponent lacks mating material, in which case it’s a draw.
        </p>
        <p>
          <strong>Stakes and rewards.</strong> For a challenge, each player stakes the same amount of TNB. The winner
          receives both stakes. Draws and unaccepted challenges are refunded. Playing the computer is free. Signed-in
          players can earn TNB for eligible checkmates while the community game fund has coins.
        </p>
      </S.RulesNotes>
    </S.RulesBody>
  </S.Rules>
);

export default Rules;
