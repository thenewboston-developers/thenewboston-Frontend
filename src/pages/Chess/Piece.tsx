import {SVGProps} from 'react';

import {chess} from './theme';

export const PIECE_NAMES: Record<string, string> = {
  b: 'bishop',
  k: 'king',
  n: 'knight',
  p: 'pawn',
  q: 'queen',
  r: 'rook',
};

const Piece = ({piece, ...props}: {piece: string} & SVGProps<SVGSVGElement>) => {
  const white = piece === piece.toUpperCase();
  const detail = white ? chess.ink : chess.ivory;
  const kind = piece.toLowerCase();

  const renderBody = () => {
    switch (kind) {
      case 'b':
        return (
          <>
            <circle cx="24" cy="7" r="3" />
            <path d="M15 37Q19 32 18 26C10 19 19 13 24 9C30 14 38 19 30 26Q29 32 33 37Z" />
            <path d="M28 13L23 20M18 26H30" fill="none" stroke={detail} />
          </>
        );
      case 'k':
        return (
          <>
            <path d="M24 16V4M19 8H29" strokeWidth="5" />
            <path d="M24 16V4M19 8H29" stroke={white ? chess.ivory : chess.night} strokeWidth="2.2" />
            <path d="M14 37Q18 31 15 26C3 17 13 9 21 16L24 20L27 16C35 9 45 17 33 26Q30 31 34 37Z" />
            <path d="M15 26Q24 23 33 26M16 30Q24 27 32 30M24 20V23" fill="none" stroke={detail} />
          </>
        );
      case 'n':
        return (
          <>
            <path d="M11 38C11 29 24 29 23 20L14 25Q10 28 7 22L15 11L15 5L21 9L25 5V9Q39 14 36 38Z" />
            <path d="M26 13Q34 19 32 31" fill="none" stroke={detail} />
            <circle cx="18" cy="15" fill={detail} r="1.6" stroke="none" />
          </>
        );
      case 'p':
        return <path d="M14 37Q20 31 20 24A8 8 0 1 1 28 24Q28 31 34 37Z" />;
      case 'q':
        return (
          <>
            <path d="M14 37L8 14L17 22L15 10L22 20L24 7L27 20L33 10L31 22L40 14L34 37Z" />
            <path d="M13 29Q24 26 35 29M14 33Q24 30 34 33" fill="none" stroke={detail} />
            {[
              [8, 14],
              [15, 10],
              [24, 7],
              [33, 10],
              [40, 14],
            ].map(([x, y]) => (
              <circle cx={x} cy={y} key={x} r="2.4" />
            ))}
          </>
        );
      case 'r':
        return (
          <>
            <path d="M13 37L16 32V20L11 16V8H17V13H21V8H27V13H31V8H37V16L32 20V32L35 37Z" />
            <path d="M16 20H32M16 32H32" stroke={detail} />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <svg
      aria-hidden="true"
      fill={white ? chess.ivory : chess.night}
      stroke={white ? chess.ink : '#ede4cf'}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={white ? 2 : 1.4}
      viewBox="0 0 48 48"
      {...props}
    >
      {renderBody()}
      <path d="M12 37H36Q40 37 40 43H8Q8 37 12 37Z" />
    </svg>
  );
};

export default Piece;
