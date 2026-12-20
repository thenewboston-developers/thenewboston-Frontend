import {useEffect, useState} from 'react';

// The room that is left under a column that is taller than the window
const GAP = 24;

/**
 * Where a column that stays in view while the page scrolls is held, as the `top` of its sticky position. A column that
 * fits into the window stays where the page starts. One that is taller is held higher up by as much as it is taller,
 * so that scrolling down brings its end into view before it stops moving.
 *
 * The browsers measure a sticky position from the padding of what scrolls, so zero is where the page starts.
 */
const useStickyTop = (column: HTMLElement | null, scroller: HTMLElement | null): number => {
  const [top, setTop] = useState(0);

  useEffect(() => {
    if (!column || !scroller || typeof ResizeObserver === 'undefined') return;

    const update = () => {
      const padding = parseFloat(window.getComputedStyle(scroller).paddingTop) || 0;
      setTop(Math.min(0, scroller.clientHeight - column.offsetHeight - padding - GAP));
    };
    const observer = new ResizeObserver(update);

    observer.observe(column);
    observer.observe(scroller);
    update();

    return () => observer.disconnect();
  }, [column, scroller]);

  return top;
};

export default useStickyTop;
