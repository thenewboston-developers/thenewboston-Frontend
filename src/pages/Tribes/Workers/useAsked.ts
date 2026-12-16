import {useEffect, useRef} from 'react';
import {useLocation} from 'react-router-dom';

import {prefersReducedMotion} from '../IsoMap/support';

// What a link from another page asked a form on this page to open on. The build menu sends a player here for the
// material it is short of: `?gather=timber` or `?craft=lumber`. The form that was asked for comes into view, as it
// can sit below the work queue. On the world map the forms open in a panel over the map, which hands them what was
// asked for as `given`.
export const useAsked = (kind: 'craft' | 'gather', items: string[], given?: string | null) => {
  const card = useRef<HTMLElement>(null);
  const location = useLocation();
  const wanted = given ?? new URLSearchParams(location.search).get(kind);
  const item = wanted && items.includes(wanted) ? wanted : null;

  useEffect(() => {
    if (!item) return undefined;
    // After the page has put its own top in view, which it does when a section opens
    const frame = window.requestAnimationFrame(() =>
      card.current?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'}),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [item]);

  return {card, item};
};
