type TextField = HTMLInputElement | HTMLTextAreaElement;

export interface TextInsertion {
  // Where the cursor belongs after the insertion
  caret: number;
  value: string;
}

/**
 * The value of a text field after the text is typed into it: the text replaces the selection or goes where the
 * cursor is. Without a field, or when the field does not hold the value (it has not been rendered yet), the text is
 * added to the end.
 */
export const insertText = (field: TextField | null | undefined, value: string, text: string): TextInsertion => {
  const hasSelection = !!field && field.value === value && field.selectionStart !== null;
  const start = hasSelection ? field.selectionStart! : value.length;
  const end = hasSelection ? (field.selectionEnd ?? start) : value.length;

  return {caret: start + text.length, value: value.slice(0, start) + text + value.slice(end)};
};

/**
 * Puts the cursor in a field once React has written the new value to it, which would otherwise move the cursor to
 * the end. React writes the value at the end of the event that changed it, or a moment later when the change did not
 * come from an event, so the cursor is placed at both times.
 */
export const moveCaret = (getField: () => TextField | null | undefined, caret: number): void => {
  const placeCaret = () => {
    const field = getField();
    if (!field) return;
    field.focus();
    field.setSelectionRange(caret, caret);
  };

  queueMicrotask(placeCaret);
  setTimeout(placeCaret, 0);
};

/**
 * Whether the device is used by touch alone, like a phone. Its keyboard has no Shift+Enter, so Enter has to start a
 * new line there, and the button of a form sends what was written.
 */
export const isTouchOnly = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;

interface KeyPress {
  key: string;
  keyCode: number;
  nativeEvent: {isComposing: boolean};
  shiftKey: boolean;
}

/**
 * Whether a key pressed in a field of several lines asks to send what is written: Enter on its own, wherever
 * Shift+Enter is there to start a new line instead. Never while a word is being composed, which Enter completes.
 */
export const isSendKey = (event: KeyPress): boolean => {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return false;
  return !isTouchOnly();
};
