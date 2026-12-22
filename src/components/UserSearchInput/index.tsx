import {KeyboardEvent, useEffect, useId, useRef, useState} from 'react';

import {searchUsers} from 'api/userSearch';
import Loader from 'components/Loader';
import {SFC, UserReadSerializer} from 'types';

import * as S from './Styles';

export interface UserSearchInputProps {
  errors: {[field: string]: string};
  label: string;
  name: string;
  onChange?(selectedUser: UserReadSerializer | null): void;
  placeholder?: string;
  touched: {[field: string]: boolean};
  value: UserReadSerializer | null;
}

const UserSearchInput: SFC<UserSearchInputProps> = ({
  className,
  errors,
  label,
  name,
  onChange,
  placeholder = 'Search for a user...',
  touched,
  value,
}) => {
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserReadSerializer[] | 'loading' | 'error'>('loading');
  const error = touched[name] && errors[name];
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = open && !value ? query.trim() : '';
  const users = search && Array.isArray(results) ? results : [];

  useEffect(() => {
    setActive(-1);
    setResults('loading');
    if (!search) return undefined;

    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        const matches = await searchUsers(search);
        if (current) setResults(matches);
      } catch {
        if (current) setResults('error');
      }
    }, 300);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      // Enter in the search field never submits the surrounding challenge or transfer form.
      event.preventDefault();
      if (users[active]) handleSelectUser(users[active]);
    } else if (event.key === 'Escape' && search) {
      event.preventDefault();
      setOpen(false);
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !value && query.trim()) {
      event.preventDefault();
      setOpen(true);
      if (!users.length) return;
      const previous = active <= 0 ? users.length - 1 : active - 1;
      const next = event.key === 'ArrowDown' ? (active + 1) % users.length : previous;
      setActive(next);
      list.current?.children[next]?.scrollIntoView?.({block: 'nearest'});
    }
  };

  const handleSelectUser = (user: UserReadSerializer | null) => {
    setQuery('');
    setOpen(false);
    onChange?.(user);
    input.current?.focus();
  };

  const renderDropdownContent = () => {
    if (results === 'loading') {
      return (
        <S.LoaderWrapper aria-label="Searching for members" role="status">
          <Loader size={20} />
        </S.LoaderWrapper>
      );
    }

    if (!users.length) {
      return (
        <S.NoResultsMessage role="status">
          {results === 'error' ? 'Unable to search members. Try again.' : 'No users found'}
        </S.NoResultsMessage>
      );
    }

    return (
      <div aria-label={label} id={`${id}-list`} ref={list} role="listbox">
        {users.map((user, index) => (
          <S.DropdownItem
            aria-label={user.username}
            aria-selected={active === index}
            id={`${id}-option-${index}`}
            key={user.id}
            onClick={() => handleSelectUser(user)}
            onMouseMove={() => setActive(index)}
            role="option"
          >
            <S.UserLabel
              avatar={user.avatar}
              clickable={false}
              description={`User ID: ${user.id}`}
              id={user.id}
              username={user.username}
            />
          </S.DropdownItem>
        ))}
      </div>
    );
  };

  return (
    <S.Container className={className}>
      <S.Label>
        <label htmlFor={id}>{label}</label>
      </S.Label>
      <S.InputWrapper>
        <S.Input
          $error={!!error}
          aria-activedescendant={users[active] ? `${id}-option-${active}` : undefined}
          aria-autocomplete="list"
          aria-controls={users.length ? `${id}-list` : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-expanded={!!users.length}
          aria-invalid={!!error}
          autoCapitalize="none"
          autoComplete="off"
          id={id}
          name={name}
          onBlur={() => setOpen(false)}
          onChange={(event) => {
            // Once the name is edited, the old member must no longer be the recipient.
            if (value) onChange?.(null);
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          ref={input}
          role="combobox"
          spellCheck={false}
          type="text"
          value={value?.username ?? query}
        />
        {value && (
          <S.ClearButton aria-label="Clear selection" onClick={() => handleSelectUser(null)} type="button">
            ×
          </S.ClearButton>
        )}
      </S.InputWrapper>
      {error && <S.ErrorMessage id={`${id}-error`}>{error}</S.ErrorMessage>}
      {search && <S.Dropdown onMouseDown={(event) => event.preventDefault()}>{renderDropdownContent()}</S.Dropdown>}
    </S.Container>
  );
};

export default UserSearchInput;
