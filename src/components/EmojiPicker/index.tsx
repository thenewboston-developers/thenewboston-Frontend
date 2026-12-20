import {CSSProperties, ReactNode, RefObject, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {mdiEmoticonOutline} from '@mdi/js';
import Icon from '@mdi/react';

import {SFC} from 'types';
import {insertText, moveCaret} from 'utils/textFields';

import {emojiData} from './emojiData';
import * as S from './Styles';

export type EmojiPickerDisplayMode = 'inline' | 'plain' | 'textarea' | 'toolbar';

interface EmojiPickerProps {
  // What the picker must leave in view, such as the form being written in. The picker then opens under it, or over
  // it where there is no room underneath. Without it the picker is placed by its button alone.
  anchorRef?: RefObject<HTMLElement | null>;
  // What the button shows in place of the face
  children?: ReactNode;
  disabled?: boolean;
  // A plain button brings no look of its own, and is the only one that small screens get to see
  displayMode?: EmojiPickerDisplayMode;
  field?: string;
  // The field the emoji goes into. With it an emoji lands where the cursor is, without it at the end of the text.
  inputRef?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  // What the button is for, when that is something else than writing an emoji
  label?: string;
  // Takes the emoji that was picked, after which the picker closes. Without it the emoji goes into the field.
  onSelect?(emoji: string): void;
  // Offered above the search, for a pick that needs none
  quickEmojis?: string[];
  setFieldValue?: (field: string, value: string) => void;
  value?: string;
}

// Whoever has a keyboard at hand can start searching right away. On a touchscreen that would cover the emojis.
const CAN_TYPE_AT_ONCE = '(hover: hover) and (pointer: fine)';

const dropDownRoot = document.getElementById('dropdown-root') as HTMLElement;

const EmojiPicker: SFC<EmojiPickerProps> = ({
  anchorRef,
  children,
  className,
  disabled = false,
  displayMode = 'inline',
  field = '',
  inputRef,
  label = 'Add an emoji',
  onSelect,
  quickEmojis,
  setFieldValue,
  value = '',
}) => {
  const [emojiPickerPosition, setEmojiPickerPosition] = useState<CSSProperties | undefined>(undefined);
  const [isOpenEmojiPicker, setIsOpenEmojiPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState(0);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const picksOne = !!onSelect;
  const searchInputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (!isOpenEmojiPicker) {
      setEmojiPickerPosition(undefined);
      return;
    }

    const updateEmojiPickerPosition = () => {
      const button = emojiButtonRef.current;
      const picker = emojiPickerRef.current;

      if (!button || !picker) {
        return;
      }

      const buttonRect = button.getBoundingClientRect();
      const anchorRect = anchorRef?.current?.getBoundingClientRect() ?? buttonRect;
      const pickerRect = picker.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const viewportOffset = 8;

      const preferredTop = anchorRect.bottom + viewportOffset;
      const fitsBelow = preferredTop + pickerRect.height <= viewportHeight;
      // A toolbar sits under the text it belongs to, so a picker that opened above it would hide what is being
      // written. Without room below, that picker opens beside its button instead, at the bottom of the window.
      // A picker that was told what to leave in view opens over that instead.
      const opensBeside = displayMode === 'toolbar' && !fitsBelow && !anchorRef;

      let top = preferredTop;
      if (opensBeside) top = Math.max(viewportOffset, viewportHeight - pickerRect.height - viewportOffset);
      else if (!fitsBelow) top = Math.max(viewportOffset, anchorRect.top - pickerRect.height - viewportOffset);

      let desiredLeft = buttonRect.left;
      if (displayMode === 'inline') desiredLeft = buttonRect.right + 50 - pickerRect.width;
      else if (opensBeside) desiredLeft = buttonRect.right + viewportOffset;

      const maxLeft = viewportWidth - pickerRect.width - viewportOffset;
      const left = Math.min(Math.max(viewportOffset, desiredLeft), Math.max(viewportOffset, maxLeft));

      setEmojiPickerPosition({
        left: `${left}px`,
        position: 'fixed',
        right: 'auto',
        top: `${top}px`,
        zIndex: 1102,
      });
    };

    updateEmojiPickerPosition();

    window.addEventListener('resize', updateEmojiPickerPosition);
    window.addEventListener('scroll', updateEmojiPickerPosition, true);

    return () => {
      window.removeEventListener('resize', updateEmojiPickerPosition);
      window.removeEventListener('scroll', updateEmojiPickerPosition, true);
    };
  }, [anchorRef, displayMode, isOpenEmojiPicker]);

  useEffect(() => {
    if (!isOpenEmojiPicker) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target as Node) &&
        emojiButtonRef.current &&
        !emojiButtonRef.current.contains(event.target as Node)
      ) {
        setIsOpenEmojiPicker(false);
      }
    };

    // Escape closes the picker and nothing behind it, such as the modal the picker was opened from
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setIsOpenEmojiPicker(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpenEmojiPicker]);

  // After the picker has its place, and without scrolling the page to where it was before that
  useEffect(() => {
    if (isOpenEmojiPicker && picksOne && window.matchMedia?.(CAN_TYPE_AT_ONCE).matches) {
      searchInputRef.current?.focus({preventScroll: true});
    }
  }, [isOpenEmojiPicker, picksOne]);

  const getFilteredEmojis = () => {
    if (!searchQuery) {
      return emojiData[selectedGroup].emojis;
    }

    const query = searchQuery.toLowerCase();
    const allEmojis = emojiData.flatMap((group) => group.emojis);

    return allEmojis.filter(
      (emoji) =>
        emoji.name.toLowerCase().includes(query) ||
        emoji.keywords.some((keyword) => keyword.toLowerCase().includes(query)),
    );
  };

  const handleEmojiButtonClick = () => {
    setIsOpenEmojiPicker((prevIsOpen) => !prevIsOpen);
  };

  const handleEmojiClick = (emoji: string) => {
    if (onSelect) {
      onSelect(emoji);
      setIsOpenEmojiPicker(false);
      setSearchQuery('');
      emojiButtonRef.current?.focus();
      return;
    }

    if (!inputRef) {
      setFieldValue?.(field, value + emoji);
      return;
    }

    const insertion = insertText(inputRef.current, value, emoji);
    setFieldValue?.(field, insertion.value);
    moveCaret(() => inputRef.current, insertion.caret);
  };

  const filteredEmojis = getFilteredEmojis();

  return (
    <S.Container $displayMode={displayMode} className={className}>
      <S.EmojiButton
        $displayMode={displayMode}
        $isOpenEmojiPicker={isOpenEmojiPicker}
        aria-expanded={isOpenEmojiPicker}
        aria-haspopup="dialog"
        aria-label={label}
        disabled={disabled}
        onClick={handleEmojiButtonClick}
        ref={emojiButtonRef}
        title={label}
        type="button"
      >
        {children ?? <Icon path={mdiEmoticonOutline} size={displayMode === 'toolbar' ? '22px' : '24px'} />}
      </S.EmojiButton>
      {isOpenEmojiPicker &&
        !disabled &&
        createPortal(
          <S.EmojiPicker
            $displayMode={displayMode}
            aria-label={label}
            ref={emojiPickerRef}
            role="dialog"
            style={emojiPickerPosition}
          >
            {!!quickEmojis?.length && (
              <S.QuickEmojis aria-label="Often used">
                {quickEmojis.map((emoji) => (
                  <S.EmojiItem aria-label={emoji} key={emoji} onClick={() => handleEmojiClick(emoji)} type="button">
                    {emoji}
                  </S.EmojiItem>
                ))}
              </S.QuickEmojis>
            )}
            <S.SearchContainer>
              <S.SearchInput
                aria-label="Search emojis"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search emojis..."
                ref={searchInputRef}
                type="text"
                value={searchQuery}
              />
            </S.SearchContainer>

            {!searchQuery && (
              <S.GroupTabs>
                {emojiData.map((group, index) => (
                  <S.GroupTab
                    $isActive={selectedGroup === index}
                    aria-label={group.name}
                    key={group.name}
                    onClick={() => setSelectedGroup(index)}
                    type="button"
                  >
                    {group.emojis[0]?.emoji}
                  </S.GroupTab>
                ))}
              </S.GroupTabs>
            )}

            <S.EmojiGrid>
              {filteredEmojis.map((emoji, index) => (
                <S.EmojiItem
                  key={`${emoji.emoji}-${index}`}
                  onClick={() => handleEmojiClick(emoji.emoji)}
                  title={emoji.name}
                  type="button"
                >
                  {emoji.emoji}
                </S.EmojiItem>
              ))}
              {filteredEmojis.length === 0 && <S.NoResults>No emojis found</S.NoResults>}
            </S.EmojiGrid>
          </S.EmojiPicker>,
          dropDownRoot,
        )}
    </S.Container>
  );
};

export default EmojiPicker;
