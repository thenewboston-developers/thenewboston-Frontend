/**
 * What the site knows about Tribes conversations outside the game: which one the player is reading at this moment,
 * and news of a message for the game pages that are open.
 *
 * A conversation is named by the tournament, the player's country and the country that writes in it, which is the
 * player's own for their country's chat.
 */

type Listener = (tournamentId: number) => void;

const listeners = new Set<Listener>();
let reading: string | null = null;

export const getConversationKey = (tournamentId: number, tribeId: number, fromTribeId: number) =>
  `${tournamentId}:${tribeId}:${fromTribeId}`;

/**
 * The conversation the player is reading now: open, on screen, and showing its latest message. Null when none is.
 * A message that arrives in it needs no bubble, since it appears in front of the player.
 */
export const setReadingConversation = (key: string | null) => {
  reading = key;
};

export const isReadingConversation = (key: string) => reading === key;

/**
 * Listens for messages in the Tribes tournaments the player takes part in, so an open game can read them at once
 * rather than at its next regular reading. Returns the function that stops listening.
 */
export const onTribesMessage = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const announceTribesMessage = (tournamentId: number) => {
  listeners.forEach((listener) => listener(tournamentId));
};
