import {TribesState} from 'types/tribes';

export type Entry = TribesState['activity'][number];
export type Topic = 'land' | 'market' | 'stores' | 'tribe' | 'work';
export interface Line {
  icon?: string;
  text: string;
  topic?: Topic;
}

// The backend writes human-readable activity. Keep amounts and loss reports intact.
export const describe = (entry: Entry): Line => {
  const text = entry.user_id ? entry.text.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase()) : entry.text;
  let topic: Topic = 'tribe';
  if (/queued|completed|cancelled.*work|gather|craft|overflow|lost|upgrad|collect/i.test(text)) topic = 'work';
  if (/listing|order|bought|sold|trade/i.test(text)) topic = 'market';
  if (/treasury|withdrew|deposited|stored|sent.*goods|transferred.*goods/i.test(text)) topic = 'stores';
  if (/claim|purchased land|deploy|target|demolish/i.test(text)) topic = 'land';
  return {text, topic};
};
