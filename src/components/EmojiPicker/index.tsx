import {CSSProperties, RefObject, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {mdiEmoticonOutline} from '@mdi/js';
import Icon from '@mdi/react';

import {SFC} from 'types';
import {insertText, moveCaret} from 'utils/textFields';

import {emojiData} from './emojiData';
import * as S from './Styles';

export type EmojiPickerDisplayMode = 'inline' | 'textarea' | 'toolbar';

interface EmojiPickerProps {
  // What the picker must leave in view, such as the form being written in. The picker then opens under it, or over
  // it where there is no room underneath. Without it the picker is placed by its button alone.
  anchorRef?: RefObject<HTMLElement | null>;
  disabled?: boolean;
  displayMode?: EmojiPickerDisplayMode;
  field: string;
  // The field the emoji goes into. With it an emoji lands where the cursor is, without it at the end of the text.
  inputRef?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  setFieldValue: (field: string, value: string) => void;
  value: string;
}

const dropDownRoot = document.getElementById('dropdown-root') as HTMLElement;

const EmojiPicker: SFC<EmojiPickerProps> = ({
  anchorRef,
  className,
  disabled = false,
  displayMode = 'inline',
  field,
  inputRef,
  setFieldValue,
  value,
}) => {
  const [emojiPickerPosition, setEmojiPickerPosition] = useState<CSSProperties | undefined>(undefined);
  const [isOpenEmojiPicker, setIsOpenEmojiPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState(0);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);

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
    if (!inputRef) {
      setFieldValue(field, value + emoji);
      return;
    }

    const insertion = insertText(inputRef.current, value, emoji);
    setFieldValue(field, insertion.value);
    moveCaret(() => inputRef.current, insertion.caret);
  };

  const filteredEmojis = getFilteredEmojis();

  return (
    <S.Container $displayMode={displayMode} className={className}>
      <S.EmojiButton
        $displayMode={displayMode}
        $isOpenEmojiPicker={isOpenEmojiPicker}
        aria-expanded={isOpenEmojiPicker}
        aria-label="Add an emoji"
        disabled={disabled}
        onClick={handleEmojiButtonClick}
        ref={emojiButtonRef}
        title="Add an emoji"
        type="button"
      >
        <Icon path={mdiEmoticonOutline} size={displayMode === 'toolbar' ? '22px' : '24px'} />
      </S.EmojiButton>
      {isOpenEmojiPicker &&
        !disabled &&
        createPortal(
          <S.EmojiPicker $displayMode={displayMode} ref={emojiPickerRef} style={emojiPickerPosition}>
            <S.SearchContainer>
              <S.SearchInput
                aria-label="Search emojis"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search emojis..."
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
