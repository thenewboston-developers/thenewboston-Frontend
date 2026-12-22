import {useEffect, useRef, useState} from 'react';

import {createGameInvite, getInviteError} from 'api/gameInvites';
import AuthButtons from 'components/AuthButtons';
import Button from 'components/Button';
import {useIsAuthenticated} from 'hooks';
import {BOARD_GAMES} from 'pages/Games/catalog';

import * as S from './Styles';

const InviteDialog = ({close, game}: {close(): void; game?: string}) => {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(BOARD_GAMES.find(({id}) => id === game) ?? BOARD_GAMES[0]);
  const authenticated = useIsAuthenticated();
  const request = useRef<AbortController | null>(null);
  const rated = selected.id === 'chess' || selected.id === 'connect_five';

  useEffect(() => () => request.current?.abort(), []);

  const handleCreate = async () => {
    if (!authenticated || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setCreating(true);
    setError('');
    try {
      const invite = await createGameInvite(selected.id, controller.signal);
      // Enter on a fresh document so analytics and replay never initialize with a private invitation URL.
      if (!controller.signal.aborted) window.location.assign(`/games/invite/${invite.token}`);
    } catch (reason) {
      if (!controller.signal.aborted) {
        request.current = null;
        setCreating(false);
        setError(getInviteError(reason));
      }
    }
  };

  return (
    <S.Dialog close={close} header="Invite a friend">
      <S.Body>
        {authenticated ? (
          <>
            <S.Games disabled={creating}>
              <legend>Choose a board game</legend>
              {BOARD_GAMES.map((entry) => (
                <S.Choice key={entry.id}>
                  <input
                    checked={selected === entry}
                    name="invite-game"
                    onChange={() => {
                      setSelected(entry);
                      setError('');
                    }}
                    type="radio"
                    value={entry.id}
                  />
                  <span>
                    <img alt="" src={entry.art} />
                    {entry.name}
                  </span>
                </S.Choice>
              ))}
            </S.Games>
            <S.Note>
              <strong aria-live="polite">
                {selected.name} · Free · 15 min each{rated && ' · Rated'}
              </strong>
              The first person to accept starts the clock. Your link expires in 15 minutes.
            </S.Note>
            {error && <S.Error role="alert">{error}</S.Error>}
            <Button
              analyticsName="create_game_invite"
              disabled={creating}
              onClick={handleCreate}
              text={creating ? 'Creating link…' : 'Create invite link'}
            />
          </>
        ) : (
          <>
            <S.Note>Sign in or create an account to send a friend a link to a free board game.</S.Note>
            <AuthButtons />
          </>
        )}
      </S.Body>
    </S.Dialog>
  );
};

export default InviteDialog;
