import {useCallback, useLayoutEffect, useRef, useState} from 'react';

interface Anchor {
  element: Element;
  top: number;
}

const useFeedScroll = (latestId: number | undefined, ownLatest: boolean) => {
  const [showJump, setShowJump] = useState(false);
  const anchor = useRef<Anchor | null>(null);
  const following = useRef(true);
  const lastBottom = useRef(0);
  const list = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);

  const pinToBottom = useCallback(() => {
    const area = viewport.current;
    if (!area) return;
    area.scrollTop = area.scrollHeight;
    lastBottom.current = area.scrollTop;
  }, []);

  const jumpToLatest = useCallback(() => {
    following.current = true;
    anchor.current = null;
    setShowJump(false);
    pinToBottom();
  }, [pinToBottom]);

  // Keep an actual message in the same spot when older pages arrive or their images finish loading.
  // The browser's automatic scroll anchoring is disabled so it cannot compensate a second time.
  useLayoutEffect(() => {
    const area = viewport.current;
    const content = list.current;
    if (!area || !content || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      const saved = anchor.current;
      if (following.current) pinToBottom();
      else if (saved?.element.isConnected) area.scrollTop += saved.element.getBoundingClientRect().top - saved.top;
    });
    observer.observe(area);
    observer.observe(content);
    return () => observer.disconnect();
  }, [pinToBottom]);

  useLayoutEffect(() => {
    if (following.current || ownLatest) jumpToLatest();
  }, [jumpToLatest, latestId, ownLatest]);

  const trackScroll = () => {
    const area = viewport.current;
    const content = list.current;
    if (!area || !content) return;
    // A late image can increase the height before the scroll event from our last pin is delivered.
    if (following.current && area.scrollTop === lastBottom.current) return;
    following.current = area.scrollHeight - area.clientHeight - area.scrollTop < 48;
    setShowJump(!following.current);
    anchor.current = null;
    if (following.current) return;

    const {top} = area.getBoundingClientRect();
    for (const element of Array.from(content.querySelectorAll('[data-message]'))) {
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom > top) {
        anchor.current = {element, top: bounds.top};
        break;
      }
    }
  };

  return {jumpToLatest, list, showJump, trackScroll, viewport};
};

export default useFeedScroll;
