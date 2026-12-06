import {KeyboardEvent, useEffect, useId, useRef, useState} from 'react';
import {CircleAlert, CircleCheck, LoaderCircle, Search, X} from 'lucide-react';

import {TribesInviteCandidate} from 'types/tribes';

import PlayerAvatar from '../components/PlayerAvatar';

import * as S from './Styles';

// Typing pauses this long before the server is asked, so a name typed in one go is one request
const PAUSE = 250;
const SHORTEST = 2;

type Status = 'done' | 'failed' | 'idle' | 'searching';

export type FindPlayers = (query: string, signal: AbortSignal) => Promise<TribesInviteCandidate[]>;

// Finds a player by username. Once one is picked, they take the field's place with their picture and standing.
const PlayerSearch = ({
  disabled,
  find,
  onChange,
  value,
}: {
  disabled?: boolean;
  find: FindPlayers;
  onChange: (player: TribesInviteCandidate | null) => void;
  value: TribesInviteCandidate | null;
}) => {
  const [active, setActive] = useState(0);
  const [found, setFound] = useState<TribesInviteCandidate[]>([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const field = useRef<HTMLDivElement>(null);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  // Set when the picked player is cleared, so the keyboard lands back in the field it came from
  const refocus = useRef(false);
  const text = query.trim().replace(/^@/, '');
  const ready = text.length >= SHORTEST;

  const handleClear = () => {
    refocus.current = true;
    onChange(null);
  };

  const handlePick = (player: TribesInviteCandidate) => {
    if (!player.eligible) return;
    setOpen(false);
    setQuery('');
    onChange(player);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (!found.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActive((current) => (current + (event.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length);
    } else if (event.key === 'Enter' && open) {
      // Enter picks from the list. It must never send the invitation while a name is still being chosen.
      event.preventDefault();
      handlePick(found[active]);
    }
  };

  useEffect(() => {
    if (!ready) {
      setFound([]);
      setStatus('idle');
      return undefined;
    }
    const controller = new AbortController();
    setStatus('searching');
    const timer = window.setTimeout(async () => {
      try {
        const players = await find(text, controller.signal);
        if (controller.signal.aborted) return;
        setFound(players);
        // The first player who can be invited is the one Enter picks
        setActive(
          Math.max(
            0,
            players.findIndex((player) => player.eligible),
          ),
        );
        setStatus('done');
      } catch {
        if (controller.signal.aborted) return;
        setFound([]);
        setStatus('failed');
      }
    }, PAUSE);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [find, ready, text]);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event: PointerEvent) => {
      if (!field.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (value || !refocus.current) return;
    refocus.current = false;
    input.current?.focus();
  }, [value]);

  const renderOptions = () => {
    if (!ready) return <p>Type at least {SHORTEST} letters of a username.</p>;
    if (status === 'failed') return <p role="alert">Could not search right now. Keep typing to try again.</p>;
    if (status === 'done' && !found.length) return <p>No player has a username with “{text}”.</p>;
    if (!found.length) return <p>Searching…</p>;
    return (
      <ul aria-label="Players" id={`${id}-list`} role="listbox">
        {found.map((player, index) => (
          <S.Option
            $active={index === active}
            aria-disabled={!player.eligible}
            aria-selected={index === active}
            id={`${id}-${player.id}`}
            key={player.id}
            onClick={() => handlePick(player)}
            onMouseEnter={() => setActive(index)}
            // Keeps the keyboard in the field while the mouse picks
            onPointerDown={(event) => event.preventDefault()}
            role="option"
          >
            <PlayerAvatar avatar={player.avatar} name={player.username} size={32} />
            <div>
              <strong>{player.username}</strong>
              <small>{player.eligible ? 'Can be invited' : player.reason}</small>
            </div>
          </S.Option>
        ))}
      </ul>
    );
  };

  if (value)
    return (
      <S.FieldGroup>
        Player
        <S.Chosen $blocked={!value.eligible}>
          <PlayerAvatar avatar={value.avatar} name={value.username} size={38} />
          <div>
            <a href={`/profile/${value.id}`} rel="noreferrer" target="_blank" title="Open their profile in a new tab">
              {value.username}
            </a>
            <small>
              {value.eligible ? <CircleCheck aria-hidden size={13} /> : <CircleAlert aria-hidden size={13} />}
              {value.eligible ? 'Not in this tournament yet. Can be invited.' : value.reason}
            </small>
          </div>
          <S.Button $secondary $size="small" disabled={disabled} onClick={handleClear} type="button">
            <X aria-hidden size={14} /> Change
          </S.Button>
        </S.Chosen>
      </S.FieldGroup>
    );

  const expanded = open && !disabled;
  const listed = expanded && ready && found.length > 0;

  return (
    <S.FieldGroup>
      <label htmlFor={`${id}-input`}>Player</label>
      <S.Search ref={field}>
        <Search aria-hidden size={18} />
        <input
          aria-activedescendant={listed ? `${id}-${found[active].id}` : undefined}
          aria-autocomplete="list"
          aria-controls={listed ? `${id}-list` : undefined}
          aria-expanded={expanded}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          disabled={disabled}
          id={`${id}-input`}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search by username"
          ref={input}
          role="combobox"
          spellCheck={false}
          type="text"
          value={query}
        />
        {status === 'searching' && (
          <S.Spinner aria-hidden>
            <LoaderCircle size={16} />
          </S.Spinner>
        )}
        {expanded && <S.Options>{renderOptions()}</S.Options>}
      </S.Search>
      {/* Read out as results arrive. The list itself is reached with the arrow keys. */}
      <span aria-live="polite" className="sr-only">
        {expanded && ready && status === 'done'
          ? `${found.length} ${found.length === 1 ? 'player' : 'players'} found, ${found.filter((player) => player.eligible).length} can be invited.`
          : ''}
      </span>
    </S.FieldGroup>
  );
};

export default PlayerSearch;
