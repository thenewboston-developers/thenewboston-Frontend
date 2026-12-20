import {useCallback, useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ArrowRight, Bot, Globe2, LockKeyhole} from 'lucide-react';

import AuthButtons from 'components/AuthButtons';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import {createTable, errorMessage, getLobby, tablePath} from './api';
import * as S from './Styles';
import {Mode, Summary} from './types';
import usePolling from './usePolling';

const tableLabel = (table: Summary) => {
  if (table.mode === 'computer') return 'Computer game';
  return `${table.host.username}’s ${table.mode === 'public' ? 'open' : 'private'} table`;
};

const Listings = ({action, tables, title}: {action: string; tables: Summary[]; title: string}) => (
  <section>
    <S.Heading>{title}</S.Heading>
    {tables.map((table) => (
      <S.Listing key={table.id} to={tablePath(table.id)}>
        <span>
          <strong>{tableLabel(table)}</strong>
          <small>
            {table.count} {table.count === 1 ? 'player' : 'players'} ·{' '}
            {table.your_turn
              ? 'Your turn'
              : {closed: 'Closed', complete: 'Between hands', playing: 'In play', waiting: 'Waiting to start'}[
                  table.status
                ]}
          </small>
        </span>
        <b>
          {action} <ArrowRight aria-hidden size={16} />
        </b>
      </S.Listing>
    ))}
  </section>
);

const Lobby = ({authenticated}: {authenticated: boolean}) => {
  const [creating, setCreating] = useState<Mode | null>(null);
  const [error, setError] = useState('');
  const [opponents, setOpponents] = useState(1);
  const load = useCallback((signal: AbortSignal) => getLobby(authenticated, signal), [authenticated]);
  const {data, failure, retry} = usePolling(load, authenticated ? 12000 : 0);
  const invitations = data?.mine.filter((table) => table.invited) ?? [];
  const mine = data?.mine.filter((table) => !table.invited) ?? [];
  const navigate = useNavigate();
  const request = useRef<{id: string; pending: boolean; signature: string} | null>(null);

  useEffect(
    () => () => {
      request.current = null;
    },
    [],
  );

  const create = async (mode: Mode) => {
    if (request.current?.pending) return;
    setCreating(mode);
    setError('');
    const signature = mode === 'computer' ? mode + opponents : mode;
    const attempt = {id: request.current?.signature === signature ? request.current.id : '', pending: true, signature};
    request.current = attempt;
    try {
      attempt.id ||= crypto.randomUUID();
      const room = await createTable(mode, opponents, attempt.id);
      if (request.current === attempt) navigate(tablePath(room.id));
    } catch (reason) {
      if (request.current !== attempt) return;
      setCreating(null);
      setError(errorMessage(reason));
      attempt.pending = false;
      captureGameplayEvent('game_action_failed', 'texas_holdem', {action: 'deal'});
    }
  };

  return (
    <>
      <S.Hero>
        <div>
          <S.Kicker>No-limit poker</S.Kicker>
          <h1>Texas Hold’em</h1>
          <p>Start with 1,000 play chips. Blinds are 5 and 10. No TNB is wagered.</p>
        </div>
      </S.Hero>
      <S.Columns>
        <S.Panel>
          <Bot aria-hidden size={26} />
          <h2>Play the computer</h2>
          <S.Choice>
            Computer opponents
            <select
              disabled={!!creating}
              onChange={(event) => setOpponents(Number(event.target.value))}
              value={opponents}
            >
              {[1, 2, 3, 4, 5].map((amount) => (
                <option key={amount} value={amount}>
                  {amount}
                </option>
              ))}
            </select>
          </S.Choice>
          <S.Button $primary disabled={!!creating} onClick={() => create('computer')} type="button">
            {creating === 'computer' ? 'Dealing…' : 'Play now'}
          </S.Button>
        </S.Panel>
        <S.Panel>
          <LockKeyhole aria-hidden size={25} />
          <h2>Play with friends</h2>
          {authenticated ? (
            <>
              <p>Invite up to five members. Only invited players can join.</p>
              <S.Button disabled={!!creating} onClick={() => create('private')} type="button">
                {creating === 'private' ? 'Creating…' : 'Create private table'}
              </S.Button>
            </>
          ) : (
            <>
              <p>Sign in to invite friends, create a private table or join an open game.</p>
              <AuthButtons analyticsSource="game_lobby" />
            </>
          )}
        </S.Panel>
        {authenticated && (
          <S.Panel>
            <Globe2 aria-hidden size={25} />
            <h2>Open a table</h2>
            <p>Any member can take an open seat between hands.</p>
            <S.Button disabled={!!creating} onClick={() => create('public')} type="button">
              {creating === 'public' ? 'Creating…' : 'Create open table'}
            </S.Button>
          </S.Panel>
        )}
      </S.Columns>
      {error && <S.Alert role="alert">{error}</S.Alert>}
      {failure && (
        <S.Alert role="alert">
          {failure}{' '}
          <button onClick={retry} type="button">
            Retry
          </button>
        </S.Alert>
      )}
      {invitations.length > 0 && <Listings action="Respond" tables={invitations} title="Invitations" />}
      {mine.length > 0 && <Listings action="Resume" tables={mine} title="Your tables" />}
      {authenticated &&
        data &&
        (data.open.length ? (
          <Listings action="View" tables={data.open} title="Open tables" />
        ) : (
          <section>
            <S.Heading>Open tables</S.Heading>
            <p>There are no open seats right now. Create a table to get a game going.</p>
          </section>
        ))}
    </>
  );
};

export default Lobby;
