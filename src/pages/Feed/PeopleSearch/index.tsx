import {KeyboardEvent as ReactKeyboardEvent, useEffect, useId, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ArrowUpRight, Search, X} from 'lucide-react';

import {ProfileMatch, searchProfiles} from 'api/userSearch';
import Avatar from 'components/Avatar';
import Loader from 'components/Loader';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

const SEARCH_DELAY = 250;
const MIN_LENGTH = 2;

const PeopleSearch = () => {
  const [active, setActive] = useState(-1);
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<ProfileMatch[] | 'loading' | 'error'>('loading');
  const [value, setValue] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();
  const navigate = useNavigate();
  const query = value.trim().replace(/^@/, '').trim();
  const showPanel = open && !!value.trim();
  const valid = /^[a-zA-Z0-9_]*$/.test(query);
  const ready = showPanel && valid && query.length >= MIN_LENGTH;
  const people = ready && Array.isArray(results) ? results : [];
  const activeId = people[active] ? `${listId}-${active}` : undefined;

  useEffect(() => {
    setActive(-1);
    setResults('loading');
    if (!ready) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const profiles = await searchProfiles(query, controller.signal);
        if (!controller.signal.aborted) setResults(profiles);
      } catch {
        if (!controller.signal.aborted) setResults('error');
      }
    }, SEARCH_DELAY);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [attempt, query, ready]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) {
        return;
      }
      if (event.defaultPrevented || document.querySelector('dialog[open], [aria-modal="true"], #modal-root > *'))
        return;
      if (event.target instanceof HTMLElement && event.target.closest('textarea, select, [contenteditable], input')) {
        return;
      }
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, []);

  const handleClear = () => {
    setValue('');
    input.current?.focus();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!value.trim()) return;
      event.preventDefault();
      setOpen(true);
      if (!people.length) return;
      const previous = active <= 0 ? people.length - 1 : active - 1;
      const next = event.key === 'ArrowDown' ? (active + 1) % people.length : previous;
      setActive(next);
      list.current?.children[next]?.scrollIntoView?.({block: 'nearest'});
    } else if (event.key === 'Enter' && people.length) {
      event.preventDefault();
      navigate(`/profile/${(people[active] ?? people[0]).id}`);
    }
  };

  const handleRetry = () => {
    input.current?.focus();
    setAttempt((previous) => previous + 1);
  };

  const renderStatus = () => {
    if (!valid) return 'Usernames contain only letters, numbers and underscores.';
    if (!ready) return `Type at least ${MIN_LENGTH} characters to search.`;
    if (results === 'loading') {
      return (
        <>
          <Loader size={18} /> Searching…
        </>
      );
    }
    if (results === 'error') {
      return (
        <>
          Couldn’t load profiles.{' '}
          <S.Retry onClick={handleRetry} type="button">
            Try again
          </S.Retry>
        </>
      );
    }
    return 'No people found. Try a different username.';
  };

  return (
    <S.Container
      {...analyticsArea('people_search')}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      role="search"
    >
      <S.Field>
        <Search aria-hidden size={20} strokeWidth={1.8} />
        <S.Input
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-controls={people.length ? listId : undefined}
          aria-expanded={!!people.length}
          aria-keyshortcuts="Control+k Meta+k"
          aria-label="Search people"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          enterKeyHint="search"
          maxLength={151}
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search people"
          ref={input}
          role="combobox"
          spellCheck={false}
          type="search"
          value={value}
        />
        {value ? (
          <S.Clear aria-label="Clear search" onClick={handleClear} type="button">
            <X aria-hidden size={18} />
          </S.Clear>
        ) : (
          <S.Shortcut aria-hidden>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</S.Shortcut>
        )}
      </S.Field>
      <S.Announcement role="status">
        {!!people.length &&
          `${people.length} ${people.length === 1 ? 'profile' : 'profiles'} found. Use the arrow keys to choose a profile and Enter to open it.`}
      </S.Announcement>
      {showPanel && (
        <S.Panel onMouseDown={(event) => event.preventDefault()}>
          {!people.length && <S.Message role="status">{renderStatus()}</S.Message>}
          {!!people.length && (
            <div aria-label="People" id={listId} ref={list} role="listbox">
              {people.map(({avatar, bio, id, username}, index) => (
                <S.Option
                  {...analyticsTarget('open_profile')}
                  aria-label={username}
                  aria-selected={active === index}
                  id={`${listId}-${index}`}
                  key={id}
                  onMouseMove={() => setActive(index)}
                  role="option"
                  tabIndex={-1}
                  to={`/profile/${id}`}
                >
                  <Avatar size="40px" src={avatar} />
                  <S.Details>
                    <S.Username>{username}</S.Username>
                    {bio && <S.Bio>{bio}</S.Bio>}
                  </S.Details>
                  <ArrowUpRight aria-hidden size={18} strokeWidth={1.75} />
                </S.Option>
              ))}
            </div>
          )}
        </S.Panel>
      )}
    </S.Container>
  );
};

export default PeopleSearch;
