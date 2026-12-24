import {KeyboardEvent, useEffect, useRef} from 'react';
import {Check, Circle, Mountain, Orbit, Rocket, Star} from 'lucide-react';

import {StartrailBoard} from 'types/startrail';

import {canMoveTo, nextCell} from './engine';
import * as S from './Styles';

interface Props {
  board: StartrailBoard;
  completed: boolean;
  onMove(cell: number): void;
  onUndo(): void;
  path: number[];
}

const Board = ({board, completed, onMove, onUndo, path}: Props) => {
  const element = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);
  const current = path[path.length - 1];
  const {finish, size, start} = board;
  const points = path.map((cell) => `${(cell % size) * 100 + 50},${Math.floor(cell / size) * 100 + 50}`).join(' ');

  useEffect(() => {
    if (shouldFocus.current)
      element.current?.querySelector<HTMLButtonElement>('[aria-current="location"]')?.focus({preventScroll: true});
    shouldFocus.current = false;
  }, [current]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (['Backspace', 'Delete', 'z', 'Z'].includes(event.key)) {
      event.preventDefault();
      shouldFocus.current = true;
      onUndo();
      return;
    }
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    if (completed) return;
    const target = nextCell(current, event.key, size);
    if (target !== null) {
      shouldFocus.current = true;
      onMove(target);
    }
  };

  const renderCell = (cell: number) => {
    const isCurrent = cell === current;
    const rock = board.rocks.includes(cell);
    const star = board.stars.includes(cell);
    const visited = path.includes(cell);
    const legal = !completed && canMoveTo(board, path, cell);
    let content = 'empty space';
    let icon = visited ? <S.Dot /> : null;
    if (star) {
      content = visited ? 'collected star' : 'star';
      icon = visited ? <Check aria-hidden size={18} /> : <Star aria-hidden fill="currentColor" strokeWidth={1.5} />;
    }
    if (rock) {
      content = 'asteroid, blocked';
      icon = <Mountain aria-hidden strokeWidth={1.7} />;
    }
    if (cell === start) {
      content = 'launch pad';
      icon = <Circle aria-hidden size={18} />;
    }
    if (cell === finish) {
      content = 'portal';
      icon = (
        <S.Portal>
          <Orbit aria-hidden strokeWidth={1.8} />
        </S.Portal>
      );
    }
    if (isCurrent) icon = <Rocket aria-hidden color="#ddfff4" fill="#235c60" strokeWidth={1.8} />;
    const label = [
      `Row ${Math.floor(cell / size) + 1}, column ${(cell % size) + 1}: ${content}`,
      isCurrent ? 'your ship' : '',
      legal ? 'available move' : '',
      visited && !isCurrent ? 'already visited' : '',
    ]
      .filter(Boolean)
      .join(', ');
    return (
      <S.Cell
        $current={isCurrent}
        $legal={legal}
        $rock={rock}
        $visited={visited}
        aria-current={isCurrent ? 'location' : undefined}
        aria-disabled={!legal && !isCurrent}
        aria-label={label}
        data-cell={cell}
        key={cell}
        onClick={() => onMove(cell)}
        tabIndex={isCurrent ? 0 : -1}
        type="button"
      >
        <span>{icon}</span>
      </S.Cell>
    );
  };

  return (
    <S.Board
      $size={size}
      aria-describedby="startrail-controls-help"
      aria-label={`${size} by ${size} Startrail board`}
      onKeyDown={handleKeyDown}
      ref={element}
      role="group"
    >
      <svg aria-hidden preserveAspectRatio="none" viewBox={`0 0 ${size * 100} ${size * 100}`}>
        <polyline
          fill="none"
          points={points}
          stroke="#0a252b"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="16"
        />
        <polyline
          fill="none"
          points={points}
          stroke="#80cabe"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="6"
        />
      </svg>
      {Array.from({length: size ** 2}, (_, cell) => renderCell(cell))}
    </S.Board>
  );
};

export default Board;
