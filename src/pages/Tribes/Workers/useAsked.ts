import {useEffect, useRef} from 'react';
import {useLocation} from 'react-router-dom';

import {TribesAccount} from 'types/tribes';

import {prefersReducedMotion} from '../IsoMap/support';

// What a link from another page asked a form on this page to open on. The build menu sends a player here for the
// material it is short of: `?gather=timber` or `?craft=lumber`, with `&to=personal` when it should go to their pack.
// Without that the form sends the goods where it would by itself, so `place` is null. The form that was asked for
// comes into view, as it can sit below the work queue.
export const useAsked = (kind: 'craft' | 'gather', items: string[]) => {
  const card = useRef<HTMLElement>(null);
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const wanted = params.get(kind);
  const item = wanted && items.includes(wanted) ? wanted : null;
  const place: TribesAccount | null = item && params.get('to') === 'personal' ? 'personal' : null;

  useEffect(() => {
    if (!item) return undefined;
    // After the page has put its own top in view, which it does when a section opens
    const frame = window.requestAnimationFrame(() =>
      card.current?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'}),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [item]);

  return {card, item, place};
};
