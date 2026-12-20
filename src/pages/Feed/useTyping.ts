import {useEffect, useState} from 'react';

import {TYPING_LIFETIME} from 'utils/directMessages';
import {FeedTypist, listenForFeedTyping} from 'utils/feedTyping';

interface Typist extends FeedTypist {
  // When they are taken to have stopped, unless they are heard from again
  until: number;
}

export const getTypingLabel = (typists: FeedTypist[]): {names: string; rest: string} | null => {
  if (!typists.length) return null;
  if (typists.length === 1) return {names: typists[0].username, rest: ' is typing…'};
  if (typists.length === 2) return {names: `${typists[0].username} and ${typists[1].username}`, rest: ' are typing…'};
  return {names: 'Several people', rest: ' are typing…'};
};

/**
 * Who is writing a post in the channel right now, apart from the member, in the order they started. Someone is
 * forgotten a moment after they were last heard from, and at once when their post arrives.
 */
const useTyping = (selfId: number | null, latestPost?: {id: number; owner: {id: number}}): FeedTypist[] => {
  const [typists, setTypists] = useState<Typist[]>([]);
  const latestId = latestPost?.id;
  const latestOwnerId = latestPost?.owner.id;

  useEffect(() => {
    return listenForFeedTyping((typist) => {
      if (typist.id === selfId) return;
      const until = Date.now() + TYPING_LIFETIME;
      setTypists((current) =>
        current.some(({id}) => id === typist.id)
          ? current.map((known) => (known.id === typist.id ? {...known, until} : known))
          : [...current, {...typist, until}],
      );
    });
  }, [selfId]);

  useEffect(() => {
    if (!typists.length) return;
    const next = Math.min(...typists.map(({until}) => until));
    const timer = window.setTimeout(
      () => setTypists((current) => current.filter(({until}) => until > Date.now())),
      Math.max(0, next - Date.now()) + 50,
    );
    return () => window.clearTimeout(timer);
  }, [typists]);

  useEffect(() => {
    if (!latestOwnerId) return;
    setTypists((current) =>
      current.some(({id}) => id === latestOwnerId) ? current.filter(({id}) => id !== latestOwnerId) : current,
    );
  }, [latestId, latestOwnerId]);

  return typists;
};

export default useTyping;
