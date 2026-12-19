import {
  ChangeEvent,
  ClipboardEvent,
  CSSProperties,
  KeyboardEvent,
  RefObject,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {createPortal} from 'react-dom';

import {searchUsers} from 'api/userSearch';
import Loader from 'components/Loader';
import {SFC, UserReadSerializer} from 'types';
import {getCaretCoordinates} from 'utils/caretCoordinates';
import {displayErrorToast} from 'utils/toasts';

import * as S from './Styles';

const extractMentionUsernames = (text: string): string[] => {
  if (!text) return [];

  const regex = /@(\w+)/g;
  const usernames: string[] = [];
  let match: RegExpExecArray | null = regex.exec(text);

  while (match !== null) {
    usernames.push(match[1]);
    match = regex.exec(text);
  }

  return usernames;
};

// The space between the dropdown and the line being typed, and between the dropdown and the edge of the window
const DROPDOWN_GAP = 6;
const DROPDOWN_MARGIN = 8;

// The element that scrolls the field, which keeps its position while the height of the field is measured
const getScrollParent = (element: HTMLElement): HTMLElement | null => {
  let parent = element.parentElement;

  while (parent) {
    const {overflowY} = window.getComputedStyle(parent);
    if (overflowY === 'auto' || overflowY === 'scroll') return parent;
    parent = parent.parentElement;
  }

  return null;
};

export interface MentionTextareaProps {
  ariaLabel?: string;
  // Puts the cursor at the end of the text when the field appears
  autoFocus?: boolean;
  // The field is as tall as its text instead of scrolling
  autoGrow?: boolean;
  errors: {[field: string]: string};
  initialMentionedUsers?: UserReadSerializer[];
  // Leave out for a field without a label above it
  label?: string;
  maxLength?: number;
  mentionsEnabled?: boolean;
  name: string;
  onChange?(e: ChangeEvent<HTMLTextAreaElement>): void;
  onMentionedUsersChange?(users: UserReadSerializer[]): void;
  onPaste?(e: ClipboardEvent<HTMLTextAreaElement>): void;
  placeholder?: string;
  readOnly?: boolean;
  // Gives the parent the textarea, to insert text where the cursor is
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  touched: {[field: string]: boolean};
  value?: string;
}

const MentionTextarea: SFC<MentionTextareaProps> = ({
  ariaLabel,
  autoFocus = false,
  autoGrow = false,
  className,
  errors,
  initialMentionedUsers,
  label,
  maxLength,
  mentionsEnabled = true,
  name,
  onChange,
  onMentionedUsersChange,
  onPaste,
  placeholder = '',
  readOnly = false,
  textareaRef: parentTextareaRef,
  touched,
  value = '',
}) => {
  const [dropdownPosition, setDropdownPosition] = useState<CSSProperties | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionStartIndex, setMentionStartIndex] = useState<number | null>(null);
  const [mentionedUsers, setMentionedUsers] = useState<UserReadSerializer[]>(initialMentionedUsers ?? []);
  const [searchResults, setSearchResults] = useState<UserReadSerializer[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownId = useId();
  const dropdownItemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mentionCacheRef = useRef<Map<string, UserReadSerializer | null>>(new Map());
  const pendingLookupsRef = useRef<Set<string>>(new Set());
  const initialMentionedUsersRef = useRef<string | null>(null);

  const addMentionedUser = useCallback((user: UserReadSerializer) => {
    mentionCacheRef.current.set(user.username.toLowerCase(), user);
    setMentionedUsers((prev) => {
      if (prev.some((existing) => existing.id === user.id)) {
        return prev;
      }
      return [...prev, user];
    });
  }, []);

  const fetchUsersForMentions = useCallback(
    async (usernames: string[]) => {
      const normalized = Array.from(new Set(usernames.map((username) => username.toLowerCase())));
      await Promise.all(
        normalized.map(async (username) => {
          if (mentionCacheRef.current.has(username) || pendingLookupsRef.current.has(username)) return;
          pendingLookupsRef.current.add(username);

          try {
            const results = await searchUsers(username);
            const exactMatch = results.find((user) => user.username.toLowerCase() === username) ?? null;
            mentionCacheRef.current.set(username, exactMatch);

            if (exactMatch) {
              addMentionedUser(exactMatch);
            }
          } catch {
            mentionCacheRef.current.set(username, null);
          } finally {
            pendingLookupsRef.current.delete(username);
          }
        }),
      );
    },
    [addMentionedUser],
  );

  const detectMention = (text: string, cursorPosition: number) => {
    const textBeforeCursor = text.substring(0, cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');

    if (lastAtIndex === -1) {
      setShowDropdown(false);
      setMentionStartIndex(null);
      setMentionQuery('');
      return;
    }

    const textAfterAt = textBeforeCursor.substring(lastAtIndex + 1);
    if (textAfterAt.includes(' ')) {
      setShowDropdown(false);
      setMentionStartIndex(null);
      setMentionQuery('');
      return;
    }

    setMentionStartIndex(lastAtIndex);
    setMentionQuery(textAfterAt);

    if (!textAfterAt) {
      setShowDropdown(false);
      return;
    }

    setShowDropdown(true);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(() => {
      handleSearch(textAfterAt);
    }, 300);
  };

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const {selectionStart, value: newValue} = e.target;
    onChange?.(e);
    if (mentionsEnabled) detectMention(newValue, selectionStart);
  };

  const handleClickOutside = useCallback((event: MouseEvent) => {
    const target = event.target as Node;
    if (containerRef.current?.contains(target) || dropdownRef.current?.contains(target)) return;
    setShowDropdown(false);
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showDropdown) return;

    // Escape closes the suggestions and nothing else, even while they are loading or there are none
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setShowDropdown(false);
      return;
    }

    if (isSearching || searchResults.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % searchResults.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
        break;
      case 'Enter':
      case 'Tab':
        e.preventDefault();
        handleSelectUser(searchResults[selectedIndex]);
        break;
      default:
        break;
    }
  };

  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    try {
      const results = await searchUsers(query);
      setSearchResults(results);
    } catch (error) {
      displayErrorToast('Error searching users');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSelectUser = (user: UserReadSerializer) => {
    if (!textareaRef.current || mentionStartIndex === null) return;

    const textarea = textareaRef.current;
    const currentValue = textarea.value;
    const beforeMention = currentValue.substring(0, mentionStartIndex);
    const afterCursor = currentValue.substring(textarea.selectionStart);

    const newValue = `${beforeMention}@${user.username} ${afterCursor}`;

    const syntheticEvent = {
      target: {
        name: textarea.name,
        value: newValue,
      },
    } as ChangeEvent<HTMLTextAreaElement>;

    onChange?.(syntheticEvent);
    addMentionedUser(user);

    setShowDropdown(false);
    setMentionStartIndex(null);
    setMentionQuery('');
    setSearchResults([]);
    setSelectedIndex(0);

    setTimeout(() => {
      if (textareaRef.current) {
        const newCursorPosition = beforeMention.length + user.username.length + 2;
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
      }
    }, 0);
  };

  const renderDropdownContent = () => {
    if (isSearching) {
      return (
        <S.LoaderWrapper>
          <Loader size={20} />
        </S.LoaderWrapper>
      );
    }

    if (searchResults.length > 0) {
      return searchResults.map((user, index) => (
        <S.DropdownItem
          key={user.id}
          $isSelected={index === selectedIndex}
          aria-selected={index === selectedIndex}
          id={`${dropdownId}-${index}`}
          onClick={() => handleSelectUser(user)}
          ref={(el) => {
            dropdownItemRefs.current[index] = el;
          }}
          role="option"
        >
          <S.UserLabel
            avatar={user.avatar}
            avatarSize="32px"
            clickable={false}
            description=""
            id={user.id}
            username={user.username}
          />
        </S.DropdownItem>
      ));
    }

    if (mentionQuery.trim()) {
      return <S.NoResultsMessage>No users found</S.NoResultsMessage>;
    }

    return null;
  };

  useEffect(() => {
    const incoming = initialMentionedUsers ?? [];
    const incomingIds = incoming
      .map((user) => user.id)
      .sort((a, b) => a - b)
      .join(',');

    if (incomingIds === initialMentionedUsersRef.current) return;
    initialMentionedUsersRef.current = incomingIds;

    setMentionedUsers(incoming);
    incoming.forEach((user) => {
      mentionCacheRef.current.set(user.username.toLowerCase(), user);
    });
  }, [initialMentionedUsers]);

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [handleClickOutside]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!autoFocus || !textarea) return;
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }, [autoFocus]);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!autoGrow || !textarea) return;

    // Measuring collapses the field for a moment, which must not move the scroll position of what it is in
    const scrollParent = getScrollParent(textarea);
    const scrollTop = scrollParent?.scrollTop;

    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;

    if (scrollParent && scrollTop !== undefined) scrollParent.scrollTop = scrollTop;
  }, [autoGrow, value]);

  // The suggestions hang under the "@" being typed, or above it when there is no room below, and stay in the window
  useLayoutEffect(() => {
    if (!showDropdown || mentionStartIndex === null) {
      setDropdownPosition(null);
      return;
    }

    const updateDropdownPosition = (event?: Event) => {
      const dropdown = dropdownRef.current;
      const textarea = textareaRef.current;
      if (!dropdown || !textarea) return;
      // Scrolling through the suggestions moves nothing
      if (event?.target instanceof Node && dropdown.contains(event.target)) return;

      const caret = getCaretCoordinates(textarea, mentionStartIndex);
      const dropdownRect = dropdown.getBoundingClientRect();
      const textareaRect = textarea.getBoundingClientRect();
      const lineTop = textareaRect.top + caret.top - textarea.scrollTop;
      const below = lineTop + caret.height + DROPDOWN_GAP;
      const fitsBelow = below + dropdownRect.height <= window.innerHeight - DROPDOWN_MARGIN;
      const top = fitsBelow ? below : Math.max(DROPDOWN_MARGIN, lineTop - dropdownRect.height - DROPDOWN_GAP);
      const maxLeft = Math.max(DROPDOWN_MARGIN, window.innerWidth - dropdownRect.width - DROPDOWN_MARGIN);
      const left = Math.min(Math.max(DROPDOWN_MARGIN, textareaRect.left + caret.left - textarea.scrollLeft), maxLeft);

      setDropdownPosition({left: `${left}px`, top: `${top}px`, visibility: 'visible'});
    };

    updateDropdownPosition();

    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);

    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
    };
  }, [isSearching, mentionStartIndex, searchResults, showDropdown]);

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchResults]);

  useEffect(() => {
    if (showDropdown && dropdownItemRefs.current[selectedIndex]) {
      dropdownItemRefs.current[selectedIndex]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [selectedIndex, showDropdown]);

  useEffect(() => {
    if (!mentionsEnabled) {
      setShowDropdown(false);
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      return;
    }
    const usernamesInContent = extractMentionUsernames(value);
    const normalizedSet = new Set(usernamesInContent.map((username) => username.toLowerCase()));

    setMentionedUsers((prev) => {
      const filtered = prev.filter((user) => normalizedSet.has(user.username.toLowerCase()));
      return filtered.length === prev.length ? prev : filtered;
    });

    const usernamesToLoad = Array.from(normalizedSet).filter(
      (username) => !mentionCacheRef.current.has(username) && !pendingLookupsRef.current.has(username),
    );

    if (usernamesToLoad.length) {
      fetchUsersForMentions(usernamesToLoad);
    }
  }, [fetchUsersForMentions, mentionsEnabled, value]);

  useEffect(() => {
    onMentionedUsersChange?.(mentionedUsers);
  }, [mentionedUsers, onMentionedUsersChange]);

  const setTextareaRef = useCallback(
    (element: HTMLTextAreaElement | null) => {
      textareaRef.current = element;
      if (parentTextareaRef) parentTextareaRef.current = element;
    },
    [parentTextareaRef],
  );

  const hasSuggestions = showDropdown && !isSearching && searchResults.length > 0;
  const isError = errors[name] && touched[name];

  return (
    <S.Container className={className} ref={containerRef}>
      {label === undefined ? null : <S.Label>{label}</S.Label>}
      <S.Field
        $autoGrow={autoGrow}
        $error={isError}
        aria-activedescendant={hasSuggestions ? `${dropdownId}-${selectedIndex}` : undefined}
        aria-autocomplete={mentionsEnabled ? 'list' : undefined}
        aria-controls={showDropdown ? dropdownId : undefined}
        aria-label={ariaLabel}
        component="textarea"
        innerRef={setTextareaRef}
        maxLength={maxLength}
        name={name}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={onPaste}
        placeholder={placeholder}
        readOnly={readOnly}
        rows={autoGrow ? 1 : undefined}
        value={value}
      />
      <S.SecondaryContainer>{isError && <S.ErrorMessage>{errors[name]}</S.ErrorMessage>}</S.SecondaryContainer>
      {showDropdown &&
        createPortal(
          // Clicking a suggestion must not take the cursor out of the field
          <S.Dropdown
            aria-label="People"
            id={dropdownId}
            onMouseDown={(e) => e.preventDefault()}
            ref={dropdownRef}
            role="listbox"
            style={dropdownPosition ?? undefined}
          >
            {renderDropdownContent()}
          </S.Dropdown>,
          document.getElementById('dropdown-root') ?? document.body,
        )}
    </S.Container>
  );
};

export default MentionTextarea;
