import {useSelector} from 'react-redux';
import {Link, Navigate, useParams} from 'react-router-dom';
import {Clock3} from 'lucide-react';

import {isInviteToken} from 'api/gameInvites';
import AuthButtons from 'components/AuthButtons';
import Avatar from 'components/Avatar';
import Button, {ButtonColor} from 'components/Button';
import ShareActions from 'components/GameShare/ShareActions';
import {getGameSlug} from 'constants/gameRoutes';
import {PATH_GAMES} from 'constants/paths';
import {useIsAuthenticated} from 'hooks';
import {findGame} from 'pages/Games/catalog';
import {getSelf} from 'selectors/state';

import * as S from './Styles';
import useGameInvite from './useGameInvite';

const Missing = () => <S.Body role="alert">We couldn’t find this invitation. Ask your friend for a new link.</S.Body>;

const Invitation = ({authenticated, token}: {authenticated: boolean; token: string}) => {
  const {actionError, busy, failed, invite, missing, respond, retry} = useGameInvite(token);

  if (missing) return <Missing />;
  if (failed && !invite) {
    return (
      <S.Body>
        <p role="alert">We couldn’t load this invitation.</p>
        <Button onClick={retry} text="Try again" />
      </S.Body>
    );
  }
  if (!invite) return <S.Body role="status">Loading invitation…</S.Body>;

  const game = findGame(invite.game);
  if (game?.kind !== 'board') return <Missing />;
  if (invite.status === 'accepted' && invite.match_id) {
    return <Navigate replace to={`/${getGameSlug(game.id)}/matches/${invite.match_id}`} />;
  }

  const expires = new Date(invite.expires_at);
  const {host, is_host: isHost} = invite;
  const renderActions = () => {
    if (invite.status !== 'pending') {
      const message = {
        accepted: 'Someone already accepted this invitation.',
        cancelled: 'This invitation was cancelled.',
        expired: 'This invitation has expired.',
      };
      return (
        <>
          <p role="status">{message[invite.status]}</p>
          <Link to={game.path}>Play {game.name}</Link>
        </>
      );
    }

    return (
      <>
        <S.Byline>
          <Avatar fallbackName={host.username} src={host.avatar} />
          <strong>{isHost ? 'Waiting for a friend' : `${host.username} invited you to play`}</strong>
        </S.Byline>
        {isHost ? (
          <>
            <p>Share with one friend and keep this page open. The first person to accept starts the game.</p>
            <ShareActions
              text={`Join me for a game of ${game.name} on thenewboston!`}
              title={`Play ${game.name} with me`}
              url={`${window.location.origin}/games/invite/${invite.token}`}
            />
          </>
        ) : (
          <p>
            {authenticated
              ? 'The clock starts when you accept.'
              : 'Sign in or create an account to accept this invitation.'}
          </p>
        )}
        <S.Expiry>
          <Clock3 aria-hidden="true" size={15} />
          <time dateTime={invite.expires_at}>
            Link expires at {expires.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}
          </time>
        </S.Expiry>
        {failed && <S.Error role="alert">We lost contact with the game. Reconnecting…</S.Error>}
        {actionError && <S.Error role="alert">{actionError}</S.Error>}
        {authenticated ? (
          <Button
            analyticsName={isHost ? 'cancel_game_invite' : 'accept_game_invite'}
            color={isHost ? ButtonColor.secondary : ButtonColor.primary}
            disabled={busy}
            onClick={respond}
            text={isHost ? 'Cancel invitation' : 'Accept and play'}
          />
        ) : (
          <AuthButtons />
        )}
      </>
    );
  };

  return (
    <>
      <S.Cover>
        <img alt="" src={game.art} />
        <h1>{game.name}</h1>
        <p>
          Free · {invite.time_limit_seconds / 60} min each{invite.rated && ' · Rated'}
        </p>
      </S.Cover>
      <S.Body>{renderActions()}</S.Body>
    </>
  );
};

const GameInvitePage = () => {
  const authenticated = useIsAuthenticated();
  const self = useSelector(getSelf);
  const {token = ''} = useParams();

  return (
    <S.Page>
      <S.Card>
        {isInviteToken(token) ? (
          <Invitation
            authenticated={authenticated}
            key={`${token}:${authenticated ? self.id : 'guest'}`}
            token={token}
          />
        ) : (
          <Missing />
        )}
      </S.Card>
      <Link to={PATH_GAMES}>Browse all games</Link>
    </S.Page>
  );
};

export default GameInvitePage;
