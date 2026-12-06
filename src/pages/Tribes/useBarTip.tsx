import {MouseEvent, ReactNode, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';

import * as S from './Styles';

// How far the tip keeps from the bar, and from the edges of the window
const GAP = 10;
const MARGIN = 8;

// Where the pointer is over a bar
export interface BarPointer {
  // The box in the window the tip stands against: the bar's, or the part's for a tip that stands on its parts
  box: {bottom: number; left: number; right: number; top: number};
  // The `data-part` of the part of the bar under the pointer. Left out over the bar's empty track.
  part?: string;
  // How far along the bar the pointer is, from 0 to 1
  share: number;
  // Where the tip's arrow points: the pointer, or the middle of the part for a tip that stands on its parts
  x: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

// A tip for a bar drawn in parts, such as the work queue's timeline or a store's meter: pointing at a part says what
// it stands for. The parts name themselves with `data-part`. The tip floats over the page, so nothing moves to make
// room for it and no card can cut it off. It only repeats what the page says elsewhere, so it is left out for
// assistive technology. On a touch screen a tap shows it, as the browser sends the mouse's events for a tap.
//
// With `anchor: 'part'` the same tip serves a group of small things that each name themselves with `data-part`, such
// as the costs on the build menu's cards: it shows over a part only, and stands still over the middle of that part
// instead of following the pointer along the group.
const useBarTip = ({anchor = 'bar'}: {anchor?: 'bar' | 'part'} = {}) => {
  const [pointer, setPointer] = useState<BarPointer | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const open = !!pointer;

  // The tip is placed against the window, so a page that scrolls would leave it behind. A touch elsewhere closes it
  // too: a finger has no way to move off the bar.
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setPointer(null);
    const handleTouchStart = (event: TouchEvent) => {
      if (!barRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('touchstart', handleTouchStart, {passive: true});
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, {capture: true, passive: true});
    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, {capture: true});
    };
  }, [open]);

  // Centres the tip on the pointer above the bar, or below it when there is no room above. It stays between the bar's
  // ends where it fits there, and inside the window always. Its arrow stays on the pointer. A tip that stands on a
  // part is wider than the part, so only the window holds it.
  useLayoutEffect(() => {
    const tip = tipRef.current;
    if (!tip || !pointer) return;
    const {box, x} = pointer;
    const {offsetHeight: height, offsetWidth: width} = tip;
    const edge = Math.max(MARGIN, window.innerWidth - width - MARGIN);
    const start = anchor === 'part' ? MARGIN : clamp(box.left, MARGIN, edge);
    const left = clamp(x - width / 2, start, anchor === 'part' ? edge : clamp(box.right - width, start, edge));
    const above = box.top - GAP - height;
    const below = above < MARGIN;
    tip.dataset.side = below ? 'below' : 'above';
    tip.style.setProperty('--arrow', `${clamp(x - left, 14, Math.max(14, width - 14))}px`);
    tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(below ? box.bottom + GAP : above)}px)`;
  });

  const handleMouseLeave = () => setPointer(null);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const bar = event.currentTarget;
    const found = (event.target as Element).closest<HTMLElement>('[data-part]');
    const part = found && bar.contains(found) ? found : null;
    if (anchor === 'part') {
      if (!part) return setPointer(null);
      const {bottom, left, right, top} = part.getBoundingClientRect();
      // The mouse moving about on one part changes nothing, so nothing is drawn again
      return setPointer((current) =>
        current && current.part === part.dataset.part && current.box.left === left && current.box.top === top
          ? current
          : {box: {bottom, left, right, top}, part: part.dataset.part, share: 0, x: (left + right) / 2},
      );
    }
    const box = bar.getBoundingClientRect();
    return setPointer({
      box: {bottom: box.bottom, left: box.left, right: box.right, top: box.top},
      part: part?.dataset.part,
      share: box.width ? clamp((event.clientX - box.left) / box.width, 0, 1) : 0,
      x: event.clientX,
    });
  };

  // The tip for what is under the pointer, or nothing while the pointer is off the bar
  const renderTip = (content: (pointer: BarPointer) => ReactNode) =>
    pointer
      ? createPortal(
          <S.Tip aria-hidden ref={tipRef}>
            {content(pointer)}
          </S.Tip>,
          document.body,
        )
      : null;

  return {bar: {onMouseLeave: handleMouseLeave, onMouseMove: handleMouseMove, ref: barRef}, renderTip};
};

export default useBarTip;
