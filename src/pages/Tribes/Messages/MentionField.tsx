import {
  ChangeEvent,
  FocusEvent,
  KeyboardEvent,
  RefObject,
  SyntheticEvent,
  TextareaHTMLAttributes,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {createPortal} from 'react-dom';

import {TribesMember} from 'types/tribes';

import PlayerAvatar from '../components/PlayerAvatar';

import * as S from './Styles';

// Someone who can be tagged in a conversation. Their tribe is named where a conversation has two of them.
export interface Taggable extends TribesMember {
  tribe?: string;
}

interface MentionFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  // The textarea itself, for a parent that sizes or focuses it
  field?: RefObject<HTMLTextAreaElement | null>;
  // For a parent that holds the text: what the text became when a name was put into it
  onInsert?: (text: string) => void;
  people: Taggable[];
}

interface Tag {
  query: string;
  // Where the @ stands in the text
  start: number;
}

// The tag being typed ends at the caret: an @ that does not follow a letter or a digit, and what was typed of a name
const OPEN_TAG = /(?:^|\W)@(\w*)$/;
const MOST = 8;
// Below this much room above the field, the names are listed under it instead
const ROOM = 230;

const readTag = (element: HTMLTextAreaElement): Tag | null => {
  const caret = element.selectionStart ?? element.value.length;
  if (element.selectionEnd !== caret) return null;
  const match = OPEN_TAG.exec(element.value.slice(0, caret));
  return match ? {query: match[1], start: caret - match[1].length - 1} : null;
};

// A message field that offers the people of the conversation after an @. The names float over the page, so the
// list never moves what is being read, and it follows the field into whichever corner of the chat it is in.
const MentionField = ({field, onInsert, people, ...props}: MentionFieldProps) => {
  const [active, setActive] = useState(0);
  // Where the tag stands that the list was dismissed for: Escape closes the list until something else is typed
  const [dismissed, setDismissed] = useState<number | null>(null);
  const [place, setPlace] = useState<{bottom?: number; left: number; top?: number; width: number} | null>(null);
  const [tag, setTag] = useState<Tag | null>(null);
  const caret = useRef<number | null>(null);
  const closing = useRef<number | null>(null);
  const id = useId();
  const own = useRef<HTMLTextAreaElement>(null);
  const element = field ?? own;
  const query = tag?.query.toLowerCase() ?? '';
  const matches = tag
    ? [
        ...people.filter((person) => person.username.toLowerCase().startsWith(query)),
        ...people.filter((person) => person.username.toLowerCase().indexOf(query) > 0),
      ].slice(0, MOST)
    : [];
  const open = !!tag && tag.start !== dismissed && matches.length > 0;
  const chosen = Math.min(active, matches.length - 1);

  const locate = useCallback(() => {
    const rect = element.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(300, Math.max(200, rect.width));
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    setPlace(
      rect.top > ROOM ? {bottom: window.innerHeight - rect.top + 6, left, width} : {left, top: rect.bottom + 6, width},
    );
  }, [element]);

  const sync = () => {
    const next = element.current ? readTag(element.current) : null;
    setTag((current) => (current?.start === next?.start && current?.query === next?.query ? current : next));
    if (next?.start === tag?.start && next?.query === tag?.query) return;
    // Anything typed after the list was dismissed brings it back
    setActive(0);
    setDismissed(null);
  };

  const handleBlur = (event: FocusEvent<HTMLTextAreaElement>) => {
    props.onBlur?.(event);
    // A tap on a name can take the focus for a moment before it is chosen
    closing.current = window.setTimeout(() => setTag(null), 160);
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    props.onChange?.(event);
    sync();
  };

  const handlePick = (person: Taggable) => {
    const input = element.current;
    if (!input || !tag) return;
    if (closing.current) window.clearTimeout(closing.current);
    const end = input.selectionStart ?? input.value.length;
    const before = input.value.slice(0, tag.start);
    const after = input.value.slice(end);
    const text = `${before}@${person.username}${after.startsWith(' ') ? '' : ' '}${after}`;
    const position = before.length + person.username.length + 2;
    setTag(null);
    if (onInsert) {
      // The parent redraws the field with the new text; the caret is put back after that
      caret.current = position;
      onInsert(text);
    } else {
      input.value = text;
      input.setSelectionRange(position, position);
    }
    input.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (open && !event.nativeEvent.isComposing) {
      const step = {ArrowDown: 1, ArrowUp: -1}[event.key];
      if (step) {
        event.preventDefault();
        setActive((chosen + step + matches.length) % matches.length);
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        handlePick(matches[chosen]);
        return;
      }
      if (event.key === 'Escape') {
        // Only the list closes: the message being written or edited stays as it is
        event.preventDefault();
        event.stopPropagation();
        setDismissed(tag.start);
        return;
      }
    }
    props.onKeyDown?.(event);
  };

  const handleSelect = (event: SyntheticEvent<HTMLTextAreaElement>) => {
    props.onSelect?.(event);
    sync();
  };

  useEffect(
    () => () => {
      if (closing.current) window.clearTimeout(closing.current);
    },
    [],
  );

  // After a parent took in the text with the name in it, the caret goes behind the name
  useLayoutEffect(() => {
    if (caret.current === null || !element.current) return;
    element.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [element, props.value]);

  // The list is pinned to the window, so it is placed again whenever the field moves under it
  useLayoutEffect(() => {
    if (!open) return undefined;
    locate();
    window.addEventListener('resize', locate);
    window.addEventListener('scroll', locate, true);
    return () => {
      window.removeEventListener('resize', locate);
      window.removeEventListener('scroll', locate, true);
    };
  }, [locate, open]);

  return (
    <>
      <textarea
        {...props}
        aria-activedescendant={open ? `${id}-${matches[chosen].id}` : undefined}
        aria-autocomplete="list"
        aria-controls={open ? id : undefined}
        onBlur={handleBlur}
        onChange={handleChange}
        onClick={sync}
        onKeyDown={handleKeyDown}
        onKeyUp={sync}
        onSelect={handleSelect}
        ref={element}
      />
      {open &&
        place &&
        createPortal(
          <S.MentionList aria-label="People you can tag" id={id} role="listbox" style={place}>
            {matches.map((person, index) => (
              <S.MentionOption
                $active={index === chosen}
                aria-selected={index === chosen}
                id={`${id}-${person.id}`}
                key={person.id}
                onClick={() => handlePick(person)}
                // Keeps the caret in the message while a name is clicked
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                role="option"
              >
                <PlayerAvatar avatar={person.avatar} name={person.username} size={24} />
                <strong>{person.username}</strong>
                {person.tribe && <small>{person.tribe}</small>}
              </S.MentionOption>
            ))}
          </S.MentionList>,
          document.body,
        )}
    </>
  );
};

export default MentionField;
