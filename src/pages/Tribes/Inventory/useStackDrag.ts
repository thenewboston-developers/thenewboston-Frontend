import {
  PointerEvent as ReactPointerEvent,
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import {Side, Stack} from './model';

// How far the pointer travels before a press counts as carrying the stack instead of picking it
const THRESHOLD = 7;

// Carrying a stack from the pack to the country's storage, or back, with a mouse or a pen. A finger keeps scrolling the
// page and taps a stack to pick it instead. Each side of the page marks itself with a data-side attribute.
export const useStackDrag = ({
  area,
  enabled,
  ghost,
  onDrop,
}: {
  area: RefObject<HTMLElement | null>;
  enabled: boolean;
  ghost: RefObject<HTMLElement | null>;
  onDrop: (stack: Stack) => void;
}) => {
  const [carried, setCarried] = useState<Stack | null>(null);
  const [over, setOver] = useState<Side | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const latest = useRef({enabled, onDrop});
  const pointer = useRef({x: 0, y: 0});
  const released = useRef(false);
  latest.current = {enabled, onDrop};

  const follow = useCallback(() => {
    const element = ghost.current;
    const origin = area.current?.getBoundingClientRect();
    if (!element || !origin) return;
    const left = pointer.current.x - origin.left - element.offsetWidth / 2;
    const top = pointer.current.y - origin.top - element.offsetHeight / 2;
    element.style.transform = `translate(${left}px, ${top}px)`;
  }, [area, ghost]);

  const handlePress = useCallback(
    (event: ReactPointerEvent<HTMLElement>, stack: Stack) => {
      if (!latest.current.enabled || event.pointerType === 'touch' || event.button !== 0) return;
      const start = {x: event.clientX, y: event.clientY};
      let active = false;
      let hovered: Side | null = null;

      const handleMove = (move: PointerEvent) => {
        if (!active) {
          if (Math.hypot(move.clientX - start.x, move.clientY - start.y) < THRESHOLD) return;
          active = true;
          setCarried(stack);
        }
        pointer.current = {x: move.clientX, y: move.clientY};
        follow();
        const side = document
          .elementFromPoint(move.clientX, move.clientY)
          ?.closest('[data-side]')
          ?.getAttribute('data-side') as Side | null | undefined;
        const next = side && side !== stack.side ? side : null;
        if (next !== hovered) {
          hovered = next;
          setOver(next);
        }
      };

      const handleStop = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleEnd);
        window.removeEventListener('pointercancel', handleEnd);
        cleanup.current = null;
      };

      function handleEnd(end: PointerEvent) {
        handleStop();
        if (!active) return;
        // The click that follows a drag must not also pick the stack
        released.current = true;
        window.setTimeout(() => {
          released.current = false;
        }, 0);
        setCarried(null);
        setOver(null);
        if (end.type === 'pointerup' && hovered && latest.current.enabled) latest.current.onDrop(stack);
      }

      cleanup.current?.();
      cleanup.current = handleStop;
      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleEnd);
      window.addEventListener('pointercancel', handleEnd);
    },
    [follow],
  );

  const wasDragged = useCallback(() => released.current, []);

  // The carried stack appears under the pointer on the frame it is created
  useLayoutEffect(() => {
    if (carried) follow();
  }, [carried, follow]);

  useEffect(() => () => cleanup.current?.(), []);

  return {carried, handlePress, over, wasDragged};
};
