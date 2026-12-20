import {useCallback, useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ArrowRight, Globe2, LockKeyhole, Users} from 'lucide-react';

import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import {createTable, errorMessage, getLobby, tablePath} from './api';
import Portrait from './Portrait';
import * as S from './Styles';
import {STORAGE, writeFlag} from './theme';
import {Mode, Summary} from './types';
import usePolling from './usePolling';

const SEATS = 6;

const tableLabel = (table: Summary) => {
  if (table.mode === 'computer') return 'Computer game';
  return `${table.host.username}’s ${table.mode === 'public' ? 'open' : 'private'} table`;
};

const tableState = (table: Summary) =>
  ({closed: 'Closed', complete: 'Between hands', playing: 'Hand in play', waiting: 'Waiting to start'})[table.status];

const savedOpponents = () => {
  try {
    const saved = Number(window.localStorage.getItem(STORAGE.opponents));
    return saved >= 1 && saved <= 5 ? Math.floor(saved) : 1;
  } catch {
    return 1;
  }
};

const Listings = ({
  action,
  alert,
  tables,
  title,
}: {
  action: string;
  alert?: boolean;
  tables: Summary[];
  title: string;
}) => (
  <section>
    <S.Heading>
      {title} <span>{tables.length}</span>
    </S.Heading>
    <S.Tables>
      {tables.map((table) => (
        <S.Listing $alert={alert || table.your_turn} key={table.id} to={tablePath(table.id)}>
          <span>
            <Portrait
              avatar={table.host.avatar}
              bot={table.mode === 'computer' ? 0 : undefined}
              name={table.host.username}
            />
          </span>
          <span>
            <strong>{tableLabel(table)}</strong>
            <small>
              {table.count} {table.count === 1 ? 'player' : 'players'} · {tableState(table)}
            </small>
          </span>
          <b>
            {action} <ArrowRight aria-hidden size={16} />
          </b>
          <S.ListingFoot>
            <S.Dots aria-hidden>
              {Array.from({length: SEATS}, (_, seat) => (
                <i data-taken={seat < table.count ? '' : undefined} key={seat} />
              ))}
            </S.Dots>
            {table.your_turn && <S.Pill $tone="go">Your turn</S.Pill>}
            {table.hand_number > 0 && <S.Pill>Hand {table.hand_number}</S.Pill>}
            {typeof table.stack === 'number' && <S.Pill>{table.stack.toLocaleString()} chips</S.Pill>}
          </S.ListingFoot>
        </S.Listing>
      ))}
    </S.Tables>
  </section>
);

const Lobby = ({authenticated}: {authenticated: boolean}) => {
  const [creating, setCreating] = useState<Mode | null>(null);
  const [error, setError] = useState('');
  const [opponents, setOpponents] = useState(savedOpponents);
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

  useEffect(() => {
    if (!error) return undefined;
    const timer = setTimeout(() => setError(''), 7000);
    return () => clearTimeout(timer);
  }, [error]);

  const choose = (amount: number) => {
    writeFlag(STORAGE.opponents, String(amount));
    setOpponents(amount);
  };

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
          <p>Sit down with 1,000 play chips and take on the computer or other members. No TNB is wagered.</p>
          <S.Facts aria-label="Table rules">
            <li>1,000 chips to start</li>
            <li>Blinds 5 / 10</li>
            <li>2 to 6 players</li>
          </S.Facts>
          <S.QuickPlay>
            <S.Choice disabled={!!creating}>
              <legend>Computer opponents</legend>
              <div>
                {[1, 2, 3, 4, 5].map((amount) => (
                  <label key={amount}>
                    <input
                      checked={opponents === amount}
                      name="holdem-opponents"
                      onChange={() => choose(amount)}
                      type="radio"
                      value={amount}
                    />
                    <span>{amount}</span>
                  </label>
                ))}
              </div>
            </S.Choice>
            <S.Button $primary disabled={!!creating} onClick={() => create('computer')} type="button">
              {creating === 'computer' ? 'Dealing…' : 'Play now'}
            </S.Button>
          </S.QuickPlay>
        </div>
      </S.Hero>
      {(error || failure) && (
        <S.Toast $fixed role="alert">
          {error || failure}
          {!error && (
            <button onClick={retry} type="button">
              Retry
            </button>
          )}
        </S.Toast>
      )}
      {invitations.length > 0 && <Listings action="Respond" alert tables={invitations} title="Invitations" />}
      {mine.length > 0 && <Listings action="Resume" tables={mine} title="Your tables" />}
      <S.Columns>
        {authenticated ? (
          <>
            <S.Panel>
              <S.PanelHead>
                <span>
                  <LockKeyhole aria-hidden size={22} />
                </span>
                <h2>Play with friends</h2>
              </S.PanelHead>
              <p>Invite up to five members to a private table. Only the people you invite can sit down.</p>
              <S.Button disabled={!!creating} onClick={() => create('private')} type="button">
                {creating === 'private' ? 'Creating…' : 'Create private table'}
              </S.Button>
            </S.Panel>
            <S.Panel>
              <S.PanelHead>
                <span>
                  <Globe2 aria-hidden size={22} />
                </span>
                <h2>Open a table</h2>
              </S.PanelHead>
              <p>Any member can take an open seat between hands. You deal once two players are seated.</p>
              <S.Button disabled={!!creating} onClick={() => create('public')} type="button">
                {creating === 'public' ? 'Creating…' : 'Create open table'}
              </S.Button>
            </S.Panel>
          </>
        ) : (
          <S.Panel>
            <S.PanelHead>
              <span>
                <Users aria-hidden size={22} />
              </span>
              <h2>Play with other members</h2>
            </S.PanelHead>
            <p>Sign in to invite friends to a private table or take a seat at an open one.</p>
            <S.AuthButtons analyticsSource="game_lobby" />
          </S.Panel>
        )}
      </S.Columns>
      {authenticated &&
        data &&
        (data.open.length ? (
          <Listings action="View" tables={data.open} title="Open tables" />
        ) : (
          <section>
            <S.Heading>Open tables</S.Heading>
            <S.Empty>There are no open seats right now. Create an open table to get a game going.</S.Empty>
          </section>
        ))}
    </>
  );
};

export default Lobby;
