import {RefObject, useLayoutEffect, useRef} from 'react';
import {useLocation, useNavigationType} from 'react-router-dom';

import {ANALYTICS_SCROLL_ROOT_SELECTOR} from 'utils/analyticsAttributes';

const MAX_REMEMBERED_POSITIONS = 50;

// Most pages scroll in the main area, some in a container of their own
const SCROLL_ROOT_SELECTOR = `${ANALYTICS_SCROLL_ROOT_SELECTOR}, #main-scrollable-area`;

// How far the page was scrolled when it was left, by entry of the browser history
const scrollTops = new Map<string, number>();

export const clearRememberedScrollPositions = () => {
  scrollTops.clear();
};

const rememberScrollTop = (key: string, top: number) => {
  // Setting a key again moves it to the end, which leaves the entry that was left longest ago in front
  scrollTops.delete(key);
  scrollTops.set(key, top);

  if (scrollTops.size > MAX_REMEMBERED_POSITIONS) scrollTops.delete(scrollTops.keys().next().value as string);
};

// Puts a visitor who comes back to a list (the back button of the browser) on the spot they left it at. The ref goes
// on an element of the list. `canRestore` says whether the list is on display again as it was left (its items were
// remembered); a list that has to load first starts where the page is
const useScrollRestoration = <T extends HTMLElement = HTMLDivElement>(canRestore: boolean): RefObject<T | null> => {
  const containerRef = useRef<T>(null);
  const {key} = useLocation();
  const keyRef = useRef(key);
  const navigationType = useNavigationType();

  keyRef.current = key;

  // A layout effect, so the position is read before the page that comes next changes it, and the listener is gone
  // before the browser reports that change
  useLayoutEffect(() => {
    const scrollRoot = containerRef.current?.closest<HTMLElement>(SCROLL_ROOT_SELECTOR);
    if (!scrollRoot) return;

    const top = scrollTops.get(keyRef.current);
    if (canRestore && navigationType === 'POP' && top !== undefined) scrollRoot.scrollTop = top;

    let {scrollTop} = scrollRoot;

    const handleScroll = () => {
      scrollTop = scrollRoot.scrollTop;
    };

    scrollRoot.addEventListener('scroll', handleScroll, {passive: true});

    return () => {
      scrollRoot.removeEventListener('scroll', handleScroll);
      rememberScrollTop(keyRef.current, scrollTop);
    };
    // Only the arrival counts, later changes of the list start from where the visitor is
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return containerRef;
};

export default useScrollRestoration;
