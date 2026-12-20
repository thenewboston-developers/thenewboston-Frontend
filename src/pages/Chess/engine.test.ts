import {
  advanceBoard,
  applyMove,
  boardKey,
  capturedBy,
  capturedFromBoard,
  INITIAL_BOARD,
  materialBalance,
  replay,
  squareIndex,
  squareName,
  trackBoard,
} from './engine';

const EMPTY = '........';

const pieceAt = (board: string[], square: string) => board.join('')[squareIndex(square)];

it('names the squares in the order the server sends the board', () => {
  expect(squareIndex('a8')).toBe(0);
  expect(squareIndex('h1')).toBe(63);
  expect(squareName(squareIndex('e4'))).toBe('e4');
});

describe('applyMove', () => {
  it('moves a piece and leaves the board it was given untouched', () => {
    const {board, captured} = applyMove(INITIAL_BOARD, 'e2e4');
    expect(captured).toBe('');
    expect(pieceAt(board, 'e4')).toBe('P');
    expect(pieceAt(board, 'e2')).toBe('.');
    expect(pieceAt(INITIAL_BOARD, 'e2')).toBe('P');
  });

  it('reports the piece that was taken', () => {
    const start = replay(['e2e4', 'd7d5']).pop()!.board;
    const {board, captured} = applyMove(start, 'e4d5');
    expect(captured).toBe('p');
    expect(pieceAt(board, 'd5')).toBe('P');
  });

  it('removes the pawn that is passed when taking en passant', () => {
    const start = replay(['e2e4', 'a7a6', 'e4e5', 'd7d5']).pop()!.board;
    const {board, captured} = applyMove(start, 'e5d6');
    expect(captured).toBe('p');
    expect(pieceAt(board, 'd6')).toBe('P');
    expect(pieceAt(board, 'd5')).toBe('.');
  });

  it.each([
    ['e1g1', 'f1', 'h1', 'R'],
    ['e1c1', 'd1', 'a1', 'R'],
    ['e8g8', 'f8', 'h8', 'r'],
    ['e8c8', 'd8', 'a8', 'r'],
  ])('brings the rook across when castling with %s', (move, rookTo, rookFrom, rook) => {
    const start = ['r...k..r', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 'R...K..R'];
    const {board} = applyMove(start, move);
    expect(pieceAt(board, move.slice(2, 4)).toLowerCase()).toBe('k');
    expect(pieceAt(board, rookTo)).toBe(rook);
    expect(pieceAt(board, rookFrom)).toBe('.');
  });

  it('promotes to the chosen piece in the color of the pawn', () => {
    const start = ['.n.....k', 'P.......', EMPTY, EMPTY, EMPTY, EMPTY, '.......p', 'K.....R.'];
    expect(pieceAt(applyMove(start, 'a7a8q').board, 'a8')).toBe('Q');
    const taking = applyMove(start, 'a7b8n');
    expect(pieceAt(taking.board, 'b8')).toBe('N');
    expect(taking.captured).toBe('n');
    expect(pieceAt(applyMove(start, 'h2g1r').board, 'g1')).toBe('r');
  });
});

describe('a game replayed from its moves', () => {
  const plies = replay(['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5a5', 'c3d5', 'a5d2']);

  it('has one position for every move', () => {
    expect(plies).toHaveLength(8);
    expect(plies[0].board).toEqual(applyMove(INITIAL_BOARD, 'e2e4').board);
    expect(pieceAt(plies[7].board, 'd2')).toBe('q');
  });

  it('lists what each side has taken from the least to the most valuable piece', () => {
    expect(capturedBy(plies)).toEqual({black: ['p', 'p'], white: ['p']});
    expect(capturedBy(plies.slice(0, 2))).toEqual({black: [], white: []});
  });

  it('works out the same list from the position alone when the moves are not known', () => {
    expect(capturedFromBoard(plies[7].board)).toEqual({black: ['p', 'p'], white: ['p']});
    expect(capturedFromBoard(INITIAL_BOARD)).toEqual({black: [], white: []});
  });

  it('weighs the material on the board', () => {
    expect(materialBalance(INITIAL_BOARD)).toBe(0);
    expect(materialBalance(plies[7].board)).toBe(-1);
    expect(materialBalance(['....k...', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 'R..QK...'])).toBe(14);
  });
});

describe('following pieces from one position to the next', () => {
  const idAt = (tracked: ReturnType<typeof trackBoard>, square: string) =>
    tracked.pieces.find((piece) => piece.square === squareIndex(square))?.id;

  it('keeps every piece that stays where it is and moves the one that travelled', () => {
    const before = trackBoard(INITIAL_BOARD);
    const pawn = idAt(before, 'e2');
    const after = advanceBoard(before, applyMove(INITIAL_BOARD, 'e2e4').board);
    expect(after.key).toBe(boardKey(applyMove(INITIAL_BOARD, 'e2e4').board));
    expect(idAt(after, 'e4')).toBe(pawn);
    expect(after.moved).toEqual([pawn]);
    expect(after.entered).toEqual([]);
    expect(after.leaving).toEqual([]);
    expect(idAt(after, 'a1')).toBe(idAt(before, 'a1'));
    expect(after.pieces).toHaveLength(32);
  });

  it('lets a taken piece leave while the piece that took it arrives', () => {
    const start = replay(['e2e4', 'd7d5']).pop()!.board;
    const before = trackBoard(start);
    const taker = idAt(before, 'e4');
    const taken = idAt(before, 'd5');
    const after = advanceBoard(before, applyMove(start, 'e4d5').board);
    expect(idAt(after, 'd5')).toBe(taker);
    expect(after.leaving.map((piece) => piece.id)).toEqual([taken]);
    expect(after.pieces).toHaveLength(31);
  });

  it('moves both the king and the rook when castling', () => {
    const start = ['r...k..r', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 'R...K..R'];
    const before = trackBoard(start);
    const after = advanceBoard(before, applyMove(start, 'e1g1').board);
    expect(idAt(after, 'g1')).toBe(idAt(before, 'e1'));
    expect(idAt(after, 'f1')).toBe(idAt(before, 'h1'));
    expect(after.moved).toHaveLength(2);
  });

  it('turns the same pawn into the piece it was promoted to', () => {
    const start = ['.......k', 'P.......', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, 'K.......'];
    const before = trackBoard(start);
    const after = advanceBoard(before, applyMove(start, 'a7a8q').board);
    expect(idAt(after, 'a8')).toBe(idAt(before, 'a7'));
    expect(after.pieces.find((piece) => piece.id === idAt(before, 'a7'))?.piece).toBe('Q');
    expect(after.entered).toEqual([]);
  });

  it('follows a jump of several moves, forwards and back, without inventing pieces', () => {
    const plies = replay(['e2e4', 'd7d5', 'e4d5', 'd8d5']);
    const start = trackBoard(INITIAL_BOARD);
    const forward = advanceBoard(start, plies[3].board);
    expect(forward.pieces).toHaveLength(30);
    expect(forward.leaving).toHaveLength(2);
    expect(idAt(forward, 'd5')).toBe(idAt(start, 'd8'));
    const back = advanceBoard(forward, INITIAL_BOARD);
    expect(back.pieces).toHaveLength(32);
    expect(back.entered).toHaveLength(2);
    expect(idAt(back, 'd8')).toBe(idAt(start, 'd8'));
    expect(new Set(back.pieces.map((piece) => piece.id)).size).toBe(32);
  });
});
