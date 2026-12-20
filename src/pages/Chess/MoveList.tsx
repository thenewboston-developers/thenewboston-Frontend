import {useEffect, useRef} from 'react';
import {mdiChevronLeft, mdiChevronRight, mdiHistory, mdiSkipNext, mdiSkipPrevious} from '@mdi/js';
import Icon from '@mdi/react';

import * as S from './MatchStyles';

interface Props {
  // Whether every earlier position is known, so a move can be looked at again
  canReview: boolean;
  history: string[];
  // Whether the game has ended, so there is no game in progress to go back to
  isOver: boolean;
  onView: (ply: number) => void;
  // How many moves into the game the board is showing
  ply: number;
}

const MoveList = ({canReview, history, isOver, onView, ply}: Props) => {
  const list = useRef<HTMLDivElement>(null);
  const total = history.length;

  useEffect(() => {
    // Keep the move on the board in sight without moving the page itself
    const container = list.current;
    if (!container) return;
    const row = container.querySelector<HTMLElement>('[data-current="true"]')?.parentElement;
    if (!row) {
      container.scrollTop = 0;
      return;
    }
    const top = row.offsetTop - container.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < container.scrollTop) container.scrollTop = top - 6;
    else if (bottom > container.scrollTop + container.clientHeight)
      container.scrollTop = bottom - container.clientHeight + 6;
  }, [ply, total]);

  const renderMove = (index: number) =>
    history[index] === undefined ? null : (
      <S.MoveButton
        aria-current={ply === index + 1 ? 'step' : undefined}
        data-current={ply === index + 1}
        disabled={!canReview}
        onClick={() => onView(index + 1)}
        type="button"
      >
        {history[index]}
      </S.MoveButton>
    );

  return (
    <S.Moves>
      <S.MovesHeader>
        <h2>Moves</h2>
        {ply < total ? (
          <>
            <span>
              Move {ply} of {total}
            </span>
            <S.Review onClick={() => onView(total)} type="button">
              <Icon aria-hidden path={mdiHistory} size="15px" />
              {isOver ? 'Back to the end' : 'Back to the game'}
            </S.Review>
          </>
        ) : (
          <span>{total} played</span>
        )}
      </S.MovesHeader>
      <S.MoveList aria-label="Move history" ref={list} role="region" tabIndex={0}>
        {!total && <p>No moves yet. White moves first.</p>}
        {history.map(
          (_, index) =>
            index % 2 === 0 && (
              <div key={index}>
                <span>{index / 2 + 1}.</span>
                {renderMove(index)}
                {renderMove(index + 1)}
              </div>
            ),
        )}
      </S.MoveList>
      <S.MoveNav aria-label="Look through the moves" role="group">
        <button aria-label="First move" disabled={!canReview || ply === 0} onClick={() => onView(0)} type="button">
          <Icon aria-hidden path={mdiSkipPrevious} size="20px" />
        </button>
        <button
          aria-label="Previous move"
          disabled={!canReview || ply === 0}
          onClick={() => onView(ply - 1)}
          type="button"
        >
          <Icon aria-hidden path={mdiChevronLeft} size="22px" />
        </button>
        <button
          aria-label="Next move"
          disabled={!canReview || ply >= total}
          onClick={() => onView(ply + 1)}
          type="button"
        >
          <Icon aria-hidden path={mdiChevronRight} size="22px" />
        </button>
        <button
          aria-label="Latest move"
          disabled={!canReview || ply >= total}
          onClick={() => onView(total)}
          type="button"
        >
          <Icon aria-hidden path={mdiSkipNext} size="20px" />
        </button>
      </S.MoveNav>
    </S.Moves>
  );
};

export default MoveList;
