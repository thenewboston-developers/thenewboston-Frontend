import {TribesState} from 'types/tribes';

export type Entry = TribesState['activity'][number];
export type Topic = NonNullable<Entry['topic']>;
export interface Line {
  text: string;
  topic: Topic;
}

// The server writes every entry in plain words and says what it is about. What a player did starts with a verb and is
// shown after their name ("queued a barricade."); what nobody did is a sentence of its own ("The tournament began.").
// An entry from before entries carried a topic counts as news of the country.
export const describe = (entry: Entry): Line => ({text: entry.text, topic: entry.topic ?? 'tribe'});
