import {memo} from 'react';

import {ChessSide} from 'types/chess';

import {INITIAL_BOARD, sideOf, squareIndex} from './engine';
import Piece from './Piece';
import {chess} from './theme';

interface Props {
  board?: string[];
  className?: string;
  // The move that was just played, in coordinate notation
  lastMove?: string;
  perspective?: ChessSide;
}

// A position at a glance. The match beside it is described in words, so this picture is decoration.
const MiniBoard = ({board, className, lastMove, perspective = 'white'}: Props) => {
  const cells = (board?.length === 8 ? board : INITIAL_BOARD).join('');
  const marked = lastMove ? [squareIndex(lastMove.slice(0, 2)), squareIndex(lastMove.slice(2, 4))] : [];
  const squares = Array.from({length: 64}, (_, index) => {
    const column = index % 8;
    const row = Math.floor(index / 8);
    return perspective === 'white' ? {column, index, row} : {column: 7 - column, index, row: 7 - row};
  });
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 8 8">
      {squares.map(({column, index, row}) => (
        <rect
          fill={(Math.floor(index / 8) + (index % 8)) % 2 ? chess.boardDark : chess.boardLight}
          height="1"
          key={index}
          width="1"
          x={column}
          y={row}
        />
      ))}
      {squares.map(
        ({column, index, row}) =>
          marked.includes(index) && (
            <rect fill="#f3d361" height="1" key={index} opacity="0.62" width="1" x={column} y={row} />
          ),
      )}
      {squares.map(
        ({column, index, row}) =>
          cells[index] !== '.' && (
            <Piece
              height="1"
              key={index}
              piece={cells[index]}
              // At this size the pale outline of a black piece would make it look white
              stroke={sideOf(cells[index]) === 'white' ? chess.ink : chess.night}
              width="1"
              x={column}
              y={row}
            />
          ),
      )}
    </svg>
  );
};

export default memo(MiniBoard);
