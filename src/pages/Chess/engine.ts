import {ChessSide} from 'types/chess';

// The page never decides what is legal: the server sends every legal move. These helpers only
// replay moves that were already played or offered, so the board can move before the server answers.

export const FILES = 'abcdefgh';
export const INITIAL_BOARD = [
  'rnbqkbnr',
  'pppppppp',
  '........',
  '........',
  '........',
  '........',
  'PPPPPPPP',
  'RNBQKBNR',
];
export const PIECE_VALUES: Record<string, number> = {b: 3, k: 0, n: 3, p: 1, q: 9, r: 5};
// Captured pieces are listed from the least to the most valuable
const CAPTURE_ORDER = 'pnbrq';

export interface Ply {
  board: string[];
  // The piece taken by this move, or an empty string
  captured: string;
  move: string;
}

export interface TrackedPiece {
  id: number;
  piece: string;
  // From 0 (a8) to 63 (h1), the order the server sends the board in
  square: number;
}

export interface TrackedBoard {
  // Pieces that were not on the board before the latest change, so they can fade in
  entered: number[];
  key: string;
  // Pieces that were taken by the latest change, kept so they can fade out
  leaving: TrackedPiece[];
  // Pieces that travelled in the latest change, drawn above the others while they slide
  moved: number[];
  nextId: number;
  pieces: TrackedPiece[];
}

export const boardKey = (board: string[]): string => board.join('');

export const sideOf = (piece: string): ChessSide => (piece === piece.toUpperCase() ? 'white' : 'black');

export const squareIndex = (name: string): number => (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]);

export const squareName = (index: number): string => FILES[index % 8] + (8 - Math.floor(index / 8));

const toRows = (cells: string[]): string[] =>
  Array.from({length: 8}, (_, row) => cells.slice(row * 8, row * 8 + 8).join(''));

/** Plays a move in coordinate notation (e2e4, e7e8q) that is known to be legal. */
export const applyMove = (board: string[], move: string): {board: string[]; captured: string} => {
  const cells = board.join('').split('');
  const from = squareIndex(move.slice(0, 2));
  const to = squareIndex(move.slice(2, 4));
  const piece = cells[from];
  const pawn = piece.toLowerCase() === 'p';
  let captured = cells[to] === '.' ? '' : cells[to];
  cells[from] = '.';
  if (pawn && from % 8 !== to % 8 && !captured) {
    // En passant: the pawn that is taken stands beside the square the capturing pawn started on
    const passed = Math.floor(from / 8) * 8 + (to % 8);
    captured = cells[passed];
    cells[passed] = '.';
  }
  if (piece.toLowerCase() === 'k' && Math.abs(to - from) === 2) {
    const rook = to > from ? from + 3 : from - 4;
    cells[(from + to) / 2] = cells[rook];
    cells[rook] = '.';
  }
  const promotion = move[4];
  if (promotion) cells[to] = piece === 'P' ? promotion.toUpperCase() : promotion.toLowerCase();
  else cells[to] = piece;
  return {board: toRows(cells), captured};
};

/** Every position of a game, one entry for each move played. */
export const replay = (moves: string[]): Ply[] => {
  const plies: Ply[] = [];
  let board = INITIAL_BOARD;
  moves.forEach((move) => {
    const next = applyMove(board, move);
    board = next.board;
    plies.push({...next, move});
  });
  return plies;
};

const sortCaptures = (pieces: string[]): string[] =>
  [...pieces].sort((first, second) => CAPTURE_ORDER.indexOf(first) - CAPTURE_ORDER.indexOf(second));

/** The pieces each side has taken, as lowercase letters, read from the moves that were played. */
export const capturedBy = (plies: Ply[]): Record<ChessSide, string[]> => {
  const taken: Record<ChessSide, string[]> = {black: [], white: []};
  plies.forEach(({captured}) => {
    if (captured) taken[sideOf(captured) === 'white' ? 'black' : 'white'].push(captured.toLowerCase());
  });
  return {black: sortCaptures(taken.black), white: sortCaptures(taken.white)};
};

/** The same list worked out from one position, for a game whose moves are not known. */
export const capturedFromBoard = (board: string[]): Record<ChessSide, string[]> => {
  const start: Record<string, number> = {b: 2, n: 2, p: 8, q: 1, r: 2};
  const cells = board.join('');
  const missing = (white: boolean): string[] =>
    Object.keys(start).flatMap((kind) => {
      const piece = white ? kind.toUpperCase() : kind;
      const left = cells.split('').filter((cell) => cell === piece).length;
      return Array(Math.max(0, start[kind] - left)).fill(kind);
    });
  // What White has taken is what Black is missing
  return {black: sortCaptures(missing(true)), white: sortCaptures(missing(false))};
};

/** White's material minus Black's in pawns: a queen is 9, a rook 5, a bishop or knight 3. */
export const materialBalance = (board: string[]): number =>
  board
    .join('')
    .split('')
    .reduce((total, piece) => {
      if (piece === '.') return total;
      const value = PIECE_VALUES[piece.toLowerCase()];
      return total + (sideOf(piece) === 'white' ? value : -value);
    }, 0);

const distance = (first: number, second: number): number =>
  Math.hypot((first % 8) - (second % 8), Math.floor(first / 8) - Math.floor(second / 8));

export const trackBoard = (board: string[]): TrackedBoard => {
  const pieces: TrackedPiece[] = [];
  board
    .join('')
    .split('')
    .forEach((piece, square) => {
      if (piece !== '.') pieces.push({id: pieces.length + 1, piece, square});
    });
  return {entered: [], key: boardKey(board), leaving: [], moved: [], nextId: pieces.length + 1, pieces};
};

/**
 * Follows each piece from one position to the next so a move slides instead of popping into place.
 * It works for a single move and for a jump of several moves while a finished game is looked through.
 */
export const advanceBoard = (tracked: TrackedBoard, board: string[]): TrackedBoard => {
  const cells = board.join('').split('');
  const entered: number[] = [];
  const moved: number[] = [];
  const pieces: TrackedPiece[] = [];
  let {nextId} = tracked;
  // A piece that stands where it stood keeps its place
  let waiting = tracked.pieces.filter((piece) => {
    if (cells[piece.square] !== piece.piece) return true;
    pieces.push(piece);
    cells[piece.square] = '.';
    return false;
  });
  const arrivals = cells.flatMap((piece, square) => (piece === '.' ? [] : [{piece, square}]));
  const settle = (matches: (arrival: {piece: string; square: number}, candidate: TrackedPiece) => boolean) => {
    const pairs = arrivals
      .flatMap((arrival) =>
        waiting
          .filter((candidate) => matches(arrival, candidate))
          .map((candidate) => ({arrival, candidate, length: distance(arrival.square, candidate.square)})),
      )
      .sort((first, second) => first.length - second.length);
    pairs.forEach(({arrival, candidate}) => {
      if (!arrivals.includes(arrival) || !waiting.includes(candidate)) return;
      pieces.push({id: candidate.id, piece: arrival.piece, square: arrival.square});
      moved.push(candidate.id);
      arrivals.splice(arrivals.indexOf(arrival), 1);
      waiting = waiting.filter((piece) => piece !== candidate);
    });
  };
  // The same piece on another square moved there, nearest first
  settle((arrival, candidate) => arrival.piece === candidate.piece);
  // A new piece with a pawn of its color missing was promoted, or the promotion was taken back
  settle(
    (arrival, candidate) =>
      sideOf(arrival.piece) === sideOf(candidate.piece) &&
      (arrival.piece.toLowerCase() === 'p') !== (candidate.piece.toLowerCase() === 'p'),
  );
  arrivals.forEach(({piece, square}) => {
    entered.push(nextId);
    pieces.push({id: nextId, piece, square});
    nextId += 1;
  });
  return {entered, key: boardKey(board), leaving: waiting, moved, nextId, pieces};
};
