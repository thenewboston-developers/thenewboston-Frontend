import {KeyboardEvent, memo, useEffect, useRef, useState} from 'react';

import {ChessSide} from 'types/chess';

import * as S from './BoardStyles';
import Piece, {PIECE_NAMES} from './Piece';
import {SIDE_LABELS} from './utils';

interface Props {
  board: string[];
  check: ChessSide | null;
  lastMove?: string;
  legalMoves?: string[];
  onMove?: (move: string) => void;
  perspective: ChessSide;
}

const FILES = 'abcdefgh';
const SQUARES = Array.from({length: 64}, (_, index) => index);

const Board = ({board, check, lastMove, legalMoves, onMove, perspective}: Props) => {
  const [focusIndex, setFocusIndex] = useState(52);
  const [promotion, setPromotion] = useState('');
  const [selected, setSelected] = useState('');
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const flipped = perspective === 'black';
  const moves = onMove ? (legalMoves ?? []) : [];
  const promotionButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (promotion) promotionButton.current?.focus();
  }, [promotion]);

  const cancelPromotion = () => {
    setPromotion('');
    // Restore focus once the board is enabled again.
    requestAnimationFrame(() => buttons.current[focusIndex]?.focus());
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const row = Math.floor(index / 8);
    const column = index % 8;
    const navigation: Record<string, number> = {
      ArrowDown: row === 7 ? index : index + 8,
      ArrowLeft: column === 0 ? index : index - 1,
      ArrowRight: column === 7 ? index : index + 1,
      ArrowUp: row === 0 ? index : index - 8,
    };
    if (event.key === 'Escape') setSelected('');
    if (Object.hasOwn(navigation, event.key)) {
      event.preventDefault();
      buttons.current[navigation[event.key]]?.focus();
    }
  };

  const handleSelect = (square: string) => {
    if (!onMove || promotion) return;
    const move = selected + square;
    if (selected && moves.some((candidate) => candidate.startsWith(move))) {
      if (moves.includes(move)) onMove(move);
      else setPromotion(move);
      setSelected('');
      return;
    }
    setSelected(selected !== square && moves.some((candidate) => candidate.startsWith(square)) ? square : '');
  };

  const renderSquare = (index: number) => {
    const position = flipped ? 63 - index : index;
    const row = Math.floor(position / 8);
    const column = position % 8;
    const name = FILES[column] + (8 - row);
    const piece = board[row][column];
    const occupied = piece !== '.';
    const color = piece === piece.toUpperCase() ? 'white' : 'black';
    const checked = piece.toLowerCase() === 'k' && color === check;
    const highlighted = name === lastMove?.slice(0, 2) || name === lastMove?.slice(2, 4);
    const movable = moves.some((move) => move.startsWith(name));
    const target = !!selected && moves.some((move) => move.startsWith(selected + name));
    let label = name + ': ' + (occupied ? SIDE_LABELS[color] + ' ' + PIECE_NAMES[piece.toLowerCase()] : 'empty');
    if (checked) label += ', in check';
    if (highlighted) label += ', last move';
    if (movable) label += ', movable';
    if (target) label += ', legal move';

    return (
      <S.Square
        $checked={checked}
        $dark={(row + column) % 2 === 1}
        $last={highlighted}
        $selected={name === selected}
        aria-disabled={!movable && !target}
        aria-label={label}
        aria-pressed={name === selected}
        disabled={!onMove || !!promotion}
        draggable={movable}
        key={name}
        onClick={() => handleSelect(name)}
        onDragOver={(event) => {
          if (target) event.preventDefault();
        }}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', name);
          setSelected(name);
        }}
        onDrop={(event) => {
          event.preventDefault();
          if (target && event.dataTransfer.getData('text/plain') === selected) handleSelect(name);
        }}
        onFocus={() => setFocusIndex(index)}
        onKeyDown={(event) => handleKeyDown(event, index)}
        ref={(element) => {
          buttons.current[index] = element;
        }}
        tabIndex={index === focusIndex ? 0 : -1}
        type="button"
      >
        {index % 8 === 0 && <S.Rank aria-hidden="true">{8 - row}</S.Rank>}
        {index >= 56 && <S.File aria-hidden="true">{FILES[column]}</S.File>}
        {occupied && <Piece piece={piece} />}
        {target && <S.Target $capture={occupied} />}
      </S.Square>
    );
  };

  return (
    <S.Surface>
      <S.Grid aria-label="Chess board" role="group">
        {SQUARES.map(renderSquare)}
      </S.Grid>
      {promotion && (
        <S.Promotion
          aria-label="Promote pawn"
          onKeyDown={(event) => {
            if (event.key === 'Escape') cancelPromotion();
          }}
          role="dialog"
        >
          <strong>Promote pawn to</strong>
          <div>
            {['q', 'r', 'b', 'n'].map((type) => (
              <button
                key={type}
                onClick={() => {
                  setPromotion('');
                  onMove?.(promotion + type);
                }}
                ref={type === 'q' ? promotionButton : undefined}
                type="button"
              >
                <Piece piece={flipped ? type : type.toUpperCase()} />
                {PIECE_NAMES[type]}
              </button>
            ))}
          </div>
          <button onClick={cancelPromotion} type="button">
            Cancel
          </button>
        </S.Promotion>
      )}
    </S.Surface>
  );
};

export default memo(Board);
