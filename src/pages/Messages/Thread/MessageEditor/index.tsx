import {KeyboardEvent, useEffect, useLayoutEffect, useRef, useState} from 'react';

import {SFC} from 'types';
import {getDirectMessageError, MESSAGE_MAX_LENGTH} from 'utils/directMessages';

import * as S from './Styles';

export interface MessageEditorProps {
  content: string;
  onClose(): void;
  // Rejects when the message could not be changed
  onSave(content: string): Promise<void>;
}

/** A message of the member's own, open for rewriting. Enter saves it, Escape leaves it as it was. */
const MessageEditor: SFC<MessageEditorProps> = ({className, content, onClose, onSave}) => {
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [value, setValue] = useState(content);
  const field = useRef<HTMLTextAreaElement>(null);
  const text = value.trim();

  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);

  useEffect(() => {
    const element = field.current;
    if (!element) return;
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      // Only the editing ends, not whatever else Escape would close
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat) save();
  };

  const save = async () => {
    if (!text || isSaving) return;
    if (text === content) {
      onClose();
      return;
    }
    setIsSaving(true);

    try {
      await onSave(text);
      onClose();
    } catch (failure) {
      setError(getDirectMessageError(failure, 'This message could not be changed.'));
      setIsSaving(false);
    }
  };

  return (
    <S.Container className={className}>
      <S.Textarea
        aria-label="Edit message"
        maxLength={MESSAGE_MAX_LENGTH}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        readOnly={isSaving}
        ref={field}
        rows={1}
        value={value}
      />
      <S.Footer>
        {/* One line for the hint or for what went wrong, so the buttons stay where they are */}
        <S.Help $isError={!!error} role={error ? 'alert' : undefined}>
          {error ?? 'Enter to save, Esc to cancel'}
        </S.Help>
        <S.Button onClick={onClose} type="button">
          Cancel
        </S.Button>
        <S.Save disabled={!text || isSaving} onClick={save} type="button">
          Save
        </S.Save>
      </S.Footer>
    </S.Container>
  );
};

export default MessageEditor;
