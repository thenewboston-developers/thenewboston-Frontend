import {KeyboardEvent, memo, PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState} from 'react';

import {ChessSide} from 'types/chess';

import * as S from './BoardStyles';
import {advanceBoard, boardKey, FILES, sideOf, squareIndex, squareName, trackBoard} from './engine';
import Piece, {PIECE_NAMES} from './Piece';
import {SIDE_LABELS} from './utils';

interface Props {
  board: string[];
  check: ChessSide | null;
  // The move that led to this position, in coordinate notation
  lastMove?: string;
  legalMoves?: string[];
  onMove?: (move: string) => void;
  perspective: ChessSide;
}

interface Choice {
  // The position the choice was made in. A choice never outlives its position.
  key: string;
  // A pawn move that still needs the piece it promotes to
  promotion: string;
  selected: string;
}

interface Drag {
  active: boolean;
  from: string;
  id: number;
  pointerId: number;
  startX: number;
  startY: number;
}

// Pointer travel (px) before a press on a piece becomes a drag rather than a click
const DRAG_THRESHOLD = 5;
const NO_CHOICE: Choice = {key: '', promotion: '', selected: ''};
const PROMOTIONS = ['q', 'n', 'r', 'b'];
const SQUARES = Array.from({length: 64}, (_, index) => index);

const place = (square: number, flipped: boolean) => {
  const shown = flipped ? 63 - square : square;
  return {column: shown % 8, row: Math.floor(shown / 8)};
};

const Board = ({board, check, lastMove, legalMoves, onMove, perspective}: Props) => {
  const [choice, setChoice] = useState(NO_CHOICE);
  const [dragging, setDragging] = useState('');
  const [focusIndex, setFocusIndex] = useState(52);
  const [over, setOver] = useState('');
  const [tracked, setTracked] = useState(() => trackBoard(board));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const dragRef = useRef<Drag | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const pieceElements = useRef(new Map<number, HTMLDivElement>());
  const promotionButton = useRef<HTMLButtonElement>(null);
  const suppressClick = useRef(false);
  const flipped = perspective === 'black';
  const key = boardKey(board);
  const moves = onMove ? (legalMoves ?? []) : [];
  const {promotion, selected} = onMove && choice.key === key ? choice : NO_CHOICE;

  // Follow each piece from one position to the next so a move slides instead of popping into place
  let display = tracked;
  if (key !== tracked.key) {
    display = advanceBoard(tracked, board);
    setTracked(display);
  }

  const attempt = (from: string, to: string): boolean => {
    const move = from + to;
    if (!onMove || !moves.some((candidate) => candidate.startsWith(move))) return false;
    if (moves.includes(move)) {
      setChoice(NO_CHOICE);
      onMove(move);
    } else {
      setChoice({key, promotion: move, selected: ''});
    }
    return true;
  };
  const isTarget = (from: string, to: string) => !!from && moves.some((move) => move.startsWith(from + to));
  const select = (square: string) => setChoice({key, promotion: '', selected: square});
  const latest = useRef({attempt, flipped, isTarget, select});
  latest.current = {attempt, flipped, isTarget, select};

  const squareAt = useCallback((clientX: number, clientY: number): string => {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return '';
    const column = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const row = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (column < 0 || column > 7 || row < 0 || row > 7) return '';
    const shown = row * 8 + column;
    return squareName(latest.current.flipped ? 63 - shown : shown);
  }, []);

  const releaseDrag = useCallback((drag: Drag) => {
    const element = pieceElements.current.get(drag.id);
    element?.style.removeProperty('--drag-x');
    element?.style.removeProperty('--drag-y');
    setDragging('');
    setOver('');
  }, []);

  const cancelDrag = useCallback(() => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.active) releaseDrag(drag);
  }, [releaseDrag]);

  useEffect(() => {
    if (!onMove) cancelDrag();
  }, [cancelDrag, onMove]);

  useEffect(() => {
    if (promotion) promotionButton.current?.focus();
  }, [promotion]);

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') cancelDrag();
    };
    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      if (!drag.active) {
        if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_THRESHOLD) return;
        drag.active = true;
        setDragging(drag.from);
        latest.current.select(drag.from);
      }
      const element = pieceElements.current.get(drag.id);
      const rect = layerRef.current?.getBoundingClientRect();
      if (!element || !rect?.width) return;
      // Measured on every move, so scrolling cannot detach the piece from the pointer
      const size = rect.width / 8;
      const {column, row} = place(squareIndex(drag.from), latest.current.flipped);
      element.style.setProperty('--drag-x', `${event.clientX - rect.left - (column + 0.5) * size}px`);
      element.style.setProperty('--drag-y', `${event.clientY - rect.top - (row + 0.5) * size}px`);
      const square = squareAt(event.clientX, event.clientY);
      setOver(latest.current.isTarget(drag.from, square) ? square : '');
    };
    const handlePointerUp = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      dragRef.current = null;
      // A press without movement is a click, which the square's own handler plays
      if (!drag.active) return;
      // The click that follows a drag must not select or move anything a second time
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      }, 0);
      const square = squareAt(event.clientX, event.clientY);
      if (square && square !== drag.from) latest.current.attempt(drag.from, square);
      releaseDrag(drag);
    };
    window.addEventListener('blur', cancelDrag);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointercancel', cancelDrag);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('blur', cancelDrag);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointercancel', cancelDrag);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      dragRef.current = null;
    };
  }, [cancelDrag, releaseDrag, squareAt]);

  const cancelPromotion = () => {
    setChoice(NO_CHOICE);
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
    if (event.key === 'Escape') setChoice(NO_CHOICE);
    if (Object.hasOwn(navigation, event.key)) {
      event.preventDefault();
      // The game's own arrow keys step through the moves; on the board they walk the squares
      event.stopPropagation();
      buttons.current[navigation[event.key]]?.focus();
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>, name: string) => {
    // Touch keeps tap-to-move so a finger on the board can still scroll the page
    if (event.button !== 0 || event.pointerType === 'touch' || !onMove || promotion || dragRef.current) return;
    if (!moves.some((move) => move.startsWith(name))) return;
    const piece = display.pieces.find(({square}) => squareName(square) === name);
    if (!piece) return;
    dragRef.current = {
      active: false,
      from: name,
      id: piece.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
  };

  const handleSelect = (square: string) => {
    if (!onMove || promotion || suppressClick.current) return;
    if (selected && attempt(selected, square)) return;
    select(selected !== square && moves.some((candidate) => candidate.startsWith(square)) ? square : '');
  };

  const renderSquare = (index: number) => {
    const position = flipped ? 63 - index : index;
    const row = Math.floor(position / 8);
    const column = position % 8;
    const name = FILES[column] + (8 - row);
    const piece = board[row][column];
    const occupied = piece !== '.';
    const color = sideOf(piece);
    const checked = piece.toLowerCase() === 'k' && color === check;
    const highlighted = name === lastMove?.slice(0, 2) || name === lastMove?.slice(2, 4);
    const movable = moves.some((move) => move.startsWith(name));
    const target = isTarget(selected, name);
    let label = name + ': ' + (occupied ? SIDE_LABELS[color] + ' ' + PIECE_NAMES[piece.toLowerCase()] : 'empty');
    if (checked) label += ', in check';
    if (highlighted) label += ', last move';
    if (movable) label += ', movable';
    if (target) label += ', legal move';

    return (
      <S.Square
        $dark={(row + column) % 2 === 1}
        aria-disabled={!movable && !target}
        aria-label={label}
        aria-pressed={name === selected}
        data-check={checked}
        data-last={highlighted}
        data-movable={movable}
        data-over={name === over}
        data-selected={name === selected}
        data-target={target}
        disabled={!onMove || !!promotion}
        key={name}
        onClick={() => handleSelect(name)}
        onFocus={() => setFocusIndex(index)}
        onKeyDown={(event) => handleKeyDown(event, index)}
        onPointerDown={(event) => handlePointerDown(event, name)}
        ref={(element) => {
          buttons.current[index] = element;
        }}
        tabIndex={index === focusIndex ? 0 : -1}
        type="button"
      >
        {index % 8 === 0 && <S.Rank aria-hidden="true">{8 - row}</S.Rank>}
        {index >= 56 && <S.File aria-hidden="true">{FILES[column]}</S.File>}
        {target && <S.Target $capture={occupied} />}
      </S.Square>
    );
  };

  const renderPromotion = () => {
    if (!promotion) return null;
    const from = squareIndex(promotion.slice(0, 2));
    const white = sideOf(board[Math.floor(from / 8)][from % 8]) === 'white';
    const {column, row} = place(squareIndex(promotion.slice(2, 4)), flipped);
    return (
      <>
        <S.Scrim aria-label="Cancel promotion" onClick={cancelPromotion} tabIndex={-1} type="button" />
        <S.Promotion
          $up={row === 7}
          aria-label="Promote pawn"
          onKeyDown={(event) => {
            if (event.key === 'Escape') cancelPromotion();
          }}
          role="dialog"
          style={{left: `${column * 12.5}%`}}
        >
          {PROMOTIONS.map((type) => (
            <button
              key={type}
              onClick={() => {
                setChoice(NO_CHOICE);
                onMove?.(promotion + type);
              }}
              ref={type === 'q' ? promotionButton : undefined}
              title={`Promote to a ${PIECE_NAMES[type]}`}
              type="button"
            >
              <Piece piece={white ? type.toUpperCase() : type} />
              <span>{PIECE_NAMES[type]}</span>
            </button>
          ))}
          <button data-cancel onClick={cancelPromotion} title="Keep the pawn where it is" type="button">
            <b aria-hidden="true">×</b>
            <span>Cancel</span>
          </button>
        </S.Promotion>
      </>
    );
  };

  const slots = [
    ...display.pieces.map((piece) => {
      let state = 'idle';
      if (display.entered.includes(piece.id)) state = 'entered';
      else if (display.moved.includes(piece.id)) state = 'moved';
      return {...piece, state};
    }),
    ...display.leaving.map((piece) => ({...piece, state: 'leaving'})),
  ].sort((first, second) => first.id - second.id);

  return (
    <S.Board>
      <S.Grid aria-label="Chess board" role="group">
        {SQUARES.map(renderSquare)}
      </S.Grid>
      <S.Pieces aria-hidden="true" key={perspective} ref={layerRef}>
        {slots.map(({id, piece, square, state}) => {
          const {column, row} = place(square, flipped);
          return (
            <S.PieceSlot
              data-dragging={state !== 'leaving' && squareName(square) === dragging}
              data-state={state}
              key={id}
              ref={(element) => {
                if (element) pieceElements.current.set(id, element);
                else pieceElements.current.delete(id);
              }}
              style={{
                transform: `translate(calc(${column * 100}% + var(--drag-x, 0px)), calc(${row * 100}% + var(--drag-y, 0px)))`,
              }}
            >
              <Piece piece={piece} />
            </S.PieceSlot>
          );
        })}
      </S.Pieces>
      {renderPromotion()}
    </S.Board>
  );
};

export default memo(Board);
