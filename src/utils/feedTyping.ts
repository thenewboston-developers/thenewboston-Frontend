// Who is writing a post in the home channel is news for the page that shows the channel and for nothing else, so it
// goes from the socket to that page directly and is forgotten there a moment later
const FEED_TYPING = 'tnb:feed-typing';

export interface FeedTypist {
  id: number;
  username: string;
}

export const announceFeedTyping = (detail: FeedTypist) => window.dispatchEvent(new CustomEvent(FEED_TYPING, {detail}));

export const listenForFeedTyping = (onTyping: (typist: FeedTypist) => void) => {
  const listener = (event: Event) => onTyping((event as CustomEvent<FeedTypist>).detail);
  window.addEventListener(FEED_TYPING, listener);
  return () => window.removeEventListener(FEED_TYPING, listener);
};
