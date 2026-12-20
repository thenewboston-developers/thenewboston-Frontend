import {RefObject, useEffect, useState} from 'react';
import {UserPlus} from 'lucide-react';

import {searchProfiles} from 'api/userSearch';

import {Action} from './api';
import Portrait from './Portrait';
import * as S from './Styles';
import {Player, Room} from './types';

interface Props {
  busy: boolean;
  onAction: (action: Action) => Promise<boolean>;
  room: Room;
  searchRef?: RefObject<HTMLInputElement | null>;
}

const Invitations = ({busy, onAction, room, searchRef}: Props) => {
  const [error, setError] = useState('');
  const [matches, setMatches] = useState<Player[]>([]);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const candidates = matches.filter(
    ({id}) => ![...room.players, ...room.invitations].some((player) => player.id === id),
  );
  const term = query.trim();

  useEffect(() => {
    setError('');
    setMatches([]);
    setSearching(term.length >= 2);
    if (term.length < 2) return;
    const controller = new AbortController();
    const {signal} = controller;
    const timer = setTimeout(async () => {
      try {
        const results = await searchProfiles(term, signal);
        if (!signal.aborted) setMatches(results);
      } catch {
        if (!signal.aborted) setError('Search failed. Try again.');
      } finally {
        if (!signal.aborted) setSearching(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  const invite = async (id: number) => {
    if (await onAction({action: 'invite', user_id: id})) setQuery('');
  };

  return (
    <S.Panel>
      <S.PanelHead>
        <span>
          <UserPlus aria-hidden size={22} />
        </span>
        <div>
          <h2>Invite players</h2>
          <p>An invitation shows up in their Notifications and holds a seat for them.</p>
        </div>
      </S.PanelHead>
      {room.available > 0 ? (
        <>
          <S.Search>
            Find a member
            <input
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by username"
              ref={searchRef}
              type="search"
              value={query}
            />
          </S.Search>
          {term.length >= 2 && (
            <S.Results aria-live="polite">
              {searching && 'Searching…'}
              {error || (!searching && !candidates.length && 'No available members found.')}
              {candidates.map(({avatar, id, username}) => (
                <S.Row key={id}>
                  <span>
                    <Portrait avatar={avatar} name={username} />
                  </span>
                  <strong>{username}</strong>
                  <S.Button
                    aria-label={`Invite ${username}`}
                    disabled={busy}
                    onClick={() => id && invite(id)}
                    type="button"
                  >
                    Invite
                  </S.Button>
                </S.Row>
              ))}
            </S.Results>
          )}
        </>
      ) : (
        <p>Every seat is taken or reserved.</p>
      )}
      {room.invitations.length > 0 && (
        <S.Results aria-live="polite">
          <S.Kicker>Invited</S.Kicker>
          {room.invitations.map(({avatar, id, username}) => (
            <S.Row key={id}>
              <span>
                <Portrait avatar={avatar} name={username} />
              </span>
              <strong>{username}</strong>
              <S.TextButton
                aria-label={`Cancel invitation to ${username}`}
                disabled={busy}
                onClick={() => id && onAction({action: 'revoke', user_id: id})}
                type="button"
              >
                Cancel
              </S.TextButton>
            </S.Row>
          ))}
        </S.Results>
      )}
    </S.Panel>
  );
};

export default Invitations;
