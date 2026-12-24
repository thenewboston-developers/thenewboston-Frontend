import {type RefObject, useCallback, useEffect, useRef, useState} from 'react';
import {GripHorizontal} from 'lucide-react';

const STORAGE_KEY = 'hearthfront.hand-height.v1';
const DEFAULT_HEIGHT = 178;

function savedHeight() {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY));
    if (Number.isFinite(value) && value > 0) return value;
  } catch {
    // Browser storage can be unavailable; keep the current in-memory height.
  }
  return DEFAULT_HEIGHT;
}

export default function HandResizeHandle({layoutRef}: {layoutRef: RefObject<HTMLDivElement | null>}) {
  const [initialHeight] = useState(savedHeight);
  const requestedHeight = useRef(initialHeight);
  const bounds = useRef({min: 0, max: 0, height: 0, total: 0});
  const handleRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(bounds.current);
  const session = useRef<{
    pointerId: number;
    source: HTMLDivElement;
    startY: number;
    startHeight: number;
    originalHeight: number;
  } | null>(null);

  const measure = useCallback(() => {
    const layout = layoutRef.current;
    if (!layout) return;
    const total = window.innerHeight;
    const min = 178;
    const max = Math.max(min, Math.min(260, total * 0.26));
    const height = Math.max(min, Math.min(max, requestedHeight.current));
    bounds.current = {min, max, height, total};
    layout.style.setProperty('--hand-panel-height', `${height}px`);
    setSize(bounds.current);
  }, [layoutRef]);
  const save = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(requestedHeight.current));
    } catch {
      // Browser storage can be unavailable; keep the current in-memory height.
    }
  }, []);
  const changeHeight = useCallback(
    (height: number, persist = false) => {
      requestedHeight.current = Math.max(bounds.current.min, Math.min(bounds.current.max, height));
      measure();
      if (persist) save();
    },
    [measure, save],
  );
  const finish = useCallback(
    (cancel = false) => {
      const {current} = session;
      if (!current) return;
      session.current = null;
      if (cancel) {
        requestedHeight.current = current.originalHeight;
        measure();
      } else {
        save();
      }
      if (current.source.hasPointerCapture(current.pointerId)) {
        current.source.releasePointerCapture(current.pointerId);
      }
      layoutRef.current?.removeAttribute('data-hand-resizing');
    },
    [layoutRef, measure, save],
  );

  useEffect(() => {
    const layout = layoutRef.current;
    if (!layout) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(layout);
    const cancel = () => finish(true);
    const handle = handleRef.current;
    const reset = () => changeHeight(DEFAULT_HEIGHT, true);
    // Keep keyboard interaction on the focusable separator alongside its resize lifecycle.
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && session.current) {
        event.preventDefault();
        event.stopPropagation();
        finish(true);
        return;
      }
      const next = {
        ArrowDown: bounds.current.height - (event.shiftKey ? 32 : 12),
        ArrowUp: bounds.current.height + (event.shiftKey ? 32 : 12),
        Home: bounds.current.min,
        End: bounds.current.max,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      changeHeight(next, true);
    };
    handle?.addEventListener('dblclick', reset);
    handle?.addEventListener('keydown', keyDown);
    window.addEventListener('blur', cancel);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('blur', cancel);
      window.removeEventListener('resize', measure);
      handle?.removeEventListener('dblclick', reset);
      handle?.removeEventListener('keydown', keyDown);
      const {current} = session;
      session.current = null;
      if (current?.source.hasPointerCapture(current.pointerId)) {
        current.source.releasePointerCapture(current.pointerId);
      }
      layout.removeAttribute('data-hand-resizing');
      layout.style.removeProperty('--hand-panel-height');
    };
  }, [changeHeight, finish, layoutRef, measure]);

  return (
    <div
      ref={handleRef}
      className="battle-hand-resizer"
      role="separator"
      tabIndex={0}
      aria-label="Resize hand height"
      aria-orientation="horizontal"
      aria-controls="battle-hand-panel"
      aria-valuemin={Math.round(size.min)}
      aria-valuemax={Math.round(size.max)}
      aria-valuenow={Math.round(size.height)}
      aria-valuetext={`${Math.round(size.height)} pixels high`}
      title="Drag up to enlarge your hand. Use Up/Down arrow keys, or double-click to reset."
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary || session.current) return;
        event.preventDefault();
        event.currentTarget.focus();
        session.current = {
          pointerId: event.pointerId,
          source: event.currentTarget,
          startY: event.clientY,
          startHeight: bounds.current.height,
          originalHeight: requestedHeight.current,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
        layoutRef.current?.setAttribute('data-hand-resizing', 'true');
      }}
      onPointerMove={(event) => {
        const {current} = session;
        if (!current || current.pointerId !== event.pointerId) return;
        changeHeight(current.startHeight - (event.clientY - current.startY));
      }}
      onPointerUp={(event) => {
        if (session.current?.pointerId === event.pointerId) finish();
      }}
      onPointerCancel={(event) => {
        if (session.current?.pointerId === event.pointerId) finish(true);
      }}
      onLostPointerCapture={(event) => {
        if (session.current?.pointerId === event.pointerId) finish();
      }}
    >
      <span className="hand-resize-grip" aria-hidden="true">
        <GripHorizontal size={15} />
      </span>
    </div>
  );
}
