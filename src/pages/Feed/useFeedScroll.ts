import {useCallback, useLayoutEffect, useRef, useState} from 'react';

import {FeedPosition} from 'types';

interface Anchor extends FeedPosition {
  element: Element;
  top: number;
}

const FOLLOW_DISTANCE = 48;
const HIGHLIGHT_MS = 2400;

const findMessage = (content: Element | null, id: number) => content?.querySelector(`[data-message="${id}"]`) ?? null;

const useFeedScroll = (latestId: number | undefined, ownLatest: boolean, initialPosition: FeedPosition | null) => {
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const [isFollowing, setIsFollowing] = useState(!initialPosition);
  const anchor = useRef<Anchor | null>(null);
  const following = useRef(!initialPosition);
  const lastAdjustment = useRef<number | null>(null);
  const lastBottom = useRef(0);
  const list = useRef<HTMLDivElement>(null);
  const previousLatestId = useRef<number | undefined>(undefined);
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
    setIsFollowing(true);
    pinToBottom();
  }, [pinToBottom]);

  const trackScroll = useCallback(() => {
    const area = viewport.current;
    const content = list.current;
    if (!area || !content) return;
    // The reader is still where our last pin left them. How far that is from the bottom by now says nothing about them:
    // a late image can have made the content taller, or a tab from the background can have got its real size just now,
    // which moves the position a bit as well.
    if (following.current && Math.abs(area.scrollTop - lastBottom.current) < FOLLOW_DISTANCE) return;
    // The same goes for a correction: measuring again by now would take the next shift for the reader's own scrolling
    if (!following.current && area.scrollTop === lastAdjustment.current) return;
    lastAdjustment.current = null;
    following.current = area.scrollHeight - area.clientHeight - area.scrollTop < FOLLOW_DISTANCE;
    setIsFollowing(following.current);
    anchor.current = null;
    if (following.current) return;

    const {top} = area.getBoundingClientRect();
    for (const element of Array.from(content.querySelectorAll('[data-message]'))) {
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom > top) {
        const id = Number(element.getAttribute('data-message'));
        anchor.current = {element, id, offset: bounds.top - top, top: bounds.top};
        break;
      }
    }
  }, []);

  // Keep an actual message in the same spot when older pages arrive or their images finish loading.
  // The browser's automatic scroll anchoring is disabled so it cannot compensate a second time.
  useLayoutEffect(() => {
    const area = viewport.current;
    const content = list.current;
    if (!area || !content || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      const saved = anchor.current;
      if (following.current) pinToBottom();
      else if (saved?.element.isConnected) {
        area.scrollTop += saved.element.getBoundingClientRect().top - saved.top;
        lastAdjustment.current = area.scrollTop;
      }
    });
    observer.observe(area);
    observer.observe(content);
    return () => observer.disconnect();
  }, [pinToBottom]);

  useLayoutEffect(() => {
    if (latestId === undefined) return;
    const previousId = previousLatestId.current;
    previousLatestId.current = latestId;

    if (previousId === undefined && initialPosition) {
      const area = viewport.current;
      const message = findMessage(list.current, initialPosition.id);
      if (area && message) {
        area.scrollTop +=
          message.getBoundingClientRect().top - area.getBoundingClientRect().top - initialPosition.offset;
        trackScroll();
        return;
      }
      following.current = true;
    }

    const isOwnNewMessage = ownLatest && previousId !== undefined && latestId > previousId;
    if (following.current || isOwnNewMessage) jumpToLatest();
  }, [initialPosition, jumpToLatest, latestId, ownLatest, trackScroll]);

  const getPosition = useCallback((): FeedPosition | null => {
    return anchor.current && {id: anchor.current.id, offset: anchor.current.offset};
  }, []);

  /**
   * Goes to a message and marks it for a moment. Returns false when the message is not loaded.
   * The move is not animated: older posts and images that arrive on the way would make it end somewhere else.
   */
  const showMessage = (id: number): boolean => {
    const area = viewport.current;
    const message = findMessage(list.current, id);
    if (!area || !message) return false;

    message.scrollIntoView({block: 'center'});
    following.current = area.scrollHeight - area.clientHeight - area.scrollTop < FOLLOW_DISTANCE;
    setIsFollowing(following.current);

    // Hold on to the message itself while what surrounds it still loads
    const {top} = message.getBoundingClientRect();
    anchor.current = following.current
      ? null
      : {element: message, id, offset: top - area.getBoundingClientRect().top, top};
    lastAdjustment.current = area.scrollTop;
    lastBottom.current = area.scrollTop;
    setHighlightedId(id);
    window.setTimeout(() => setHighlightedId((current) => (current === id ? null : current)), HIGHLIGHT_MS);
    return true;
  };

  return {getPosition, highlightedId, isFollowing, jumpToLatest, list, showMessage, trackScroll, viewport};
};

export default useFeedScroll;
