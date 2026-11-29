// Small helpers for the sentences this section writes about items

export const a = (word: string) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;

export const list = (words: string[], joiner: string) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} ${joiner} ${words[words.length - 1]}` : (words[0] ?? '');

export const sentence = (text: string) => text.replace(/^./, (char) => char.toUpperCase());
