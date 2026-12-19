import {useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {Plus, Search, X} from 'lucide-react';

import {ProfileMatch, searchProfiles} from 'api/userSearch';
import Avatar from 'components/Avatar';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {Room} from 'types/rooms';

import * as S from './Styles';

interface Props {
  disabled: boolean;
  onChange(members: ProfileMatch[]): void;
  room?: Room;
  selected: ProfileMatch[];
}

const MemberPicker: SFC<Props> = ({disabled, onChange, room, selected}) => {
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<ProfileMatch[] | 'error' | 'loading'>('loading');
  const [value, setValue] = useState('');
  const count = (room?.member_count ?? 1) + selected.length;
  const input = useRef<HTMLInputElement>(null);
  const query = value.trim().replace(/^@/, '');
  const self = useSelector(getSelf);
  const valid = /^[a-zA-Z0-9_]{2,}$/.test(query);

  useEffect(() => {
    setResults('loading');
    if (!valid) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const matches = await searchProfiles(query, controller.signal);
        if (!controller.signal.aborted) setResults(matches);
      } catch {
        if (!controller.signal.aborted) setResults('error');
      }
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [attempt, query, valid]);

  const handlePick = (match: ProfileMatch) => {
    onChange([...selected, match]);
    setValue('');
    input.current?.focus();
  };

  const renderResults = () => {
    if (!query || count >= 50) return null;
    if (!valid) return <S.Description>Enter at least two letters, numbers or underscores.</S.Description>;
    if (results === 'loading') return <S.Description>Searching…</S.Description>;
    if (results === 'error') {
      return (
        <S.Description>
          Couldn’t search for members.
          <S.TextButton onClick={() => setAttempt((previous) => previous + 1)} type="button">
            Try again
          </S.TextButton>
        </S.Description>
      );
    }
    const excluded = new Set([self.id, ...selected.map(({id}) => id), ...(room?.members ?? []).map(({id}) => id)]);
    const matches = results.filter(({id}) => !excluded.has(id));
    if (!matches.length) return <S.Description>No new members match “{query}”.</S.Description>;
    return matches.map((match) => (
      <S.Result
        aria-label={`Select ${match.username}`}
        disabled={disabled}
        key={match.id}
        onClick={() => handlePick(match)}
        type="button"
      >
        <Avatar fallbackName={match.username} size="32px" src={match.avatar} />
        <S.Name>{match.username}</S.Name>
        <S.Count>
          <Plus aria-hidden size={16} />
        </S.Count>
      </S.Result>
    ));
  };

  return (
    <S.Section>
      <S.Label>
        Add people <S.Count>{count} / 50 including you</S.Count>
      </S.Label>
      <S.Description>
        {room ? 'New members can read the full chat history.' : 'Choose at least one other person.'}
      </S.Description>
      {!!selected.length && (
        <S.Chips>
          {selected.map((member) => (
            <S.Chip
              aria-label={`Deselect ${member.username}`}
              disabled={disabled}
              key={member.id}
              onClick={() => onChange(selected.filter(({id}) => id !== member.id))}
              type="button"
            >
              {member.username}
              <X aria-hidden size={14} />
            </S.Chip>
          ))}
        </S.Chips>
      )}
      {count < 50 && (
        <S.Field>
          <Search aria-hidden size={18} />
          <S.Input
            aria-label="Search members"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            disabled={disabled}
            maxLength={40}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault();
            }}
            placeholder="Search by username"
            ref={input}
            spellCheck={false}
            type="search"
            value={value}
          />
        </S.Field>
      )}
      <S.List aria-live="polite">{renderResults()}</S.List>
    </S.Section>
  );
};

export default MemberPicker;
