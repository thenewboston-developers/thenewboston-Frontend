import {useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import {useSearchParams} from 'react-router-dom';

import {getUser} from 'api/users';
import {useIsAuthenticated} from 'hooks';
import {getSelf, getUsers} from 'selectors/state';
import {RootState, SFC, UserReadSerializer} from 'types';

export interface ChallengeProps {
  challengeRef?: (panel: HTMLElement | null) => void;
  initialOpponent: UserReadSerializer | null;
}

// Bring the human setup into view without opening a phone keyboard or focusing Send.
const focusChallenge = (panel: HTMLElement | null) => {
  panel?.focus({preventScroll: true});
  panel?.scrollIntoView?.({block: 'start'});
};

// Only the profile ID travels in the link. Use the member already loaded by Profile, or
// resolve the same ID on a reload or in a new tab, before mounting any editable fields.
const withProfileChallenge = (Lobby: SFC<ChallengeProps>) => {
  const ProfileChallenge: SFC<{opponentId: number}> = ({className, opponentId}) => {
    const cached = useSelector((state: RootState) => getUsers(state)[opponentId]);
    const [opponent, setOpponent] = useState<UserReadSerializer | null | undefined>(cached);

    useEffect(() => {
      if (opponent !== undefined) return undefined;

      let current = true;
      getUser(opponentId)
        .then((member) => {
          if (current) setOpponent(member ?? null);
        })
        .catch(() => {
          if (current) setOpponent(null);
        });
      return () => {
        current = false;
      };
    }, [opponent, opponentId]);

    if (opponent === undefined) return <p role="status">Loading opponent…</p>;
    if (opponent?.id !== opponentId || !opponent.username) {
      return (
        <>
          <p role="alert">Could not load this member. Choose a player in the lobby.</p>
          <Lobby className={className} initialOpponent={null} />
        </>
      );
    }

    return <Lobby challengeRef={focusChallenge} className={className} initialOpponent={opponent} />;
  };

  const GameHome: SFC = ({className}) => {
    const [params] = useSearchParams();
    const authenticated = useIsAuthenticated();
    const self = useSelector(getSelf);
    const targets = params.getAll('opponent');
    const id = targets.length === 1 && /^[1-9]\d*$/.test(targets[0]) ? Number(targets[0]) : null;

    // A different player or target needs fresh form fields, match lists and creation keys.
    if (!authenticated || !self.id || !id || !Number.isSafeInteger(id) || id === self.id) {
      return <Lobby className={className} initialOpponent={null} key={authenticated ? self.id : 'guest'} />;
    }

    return <ProfileChallenge className={className} key={`${self.id}:${id}`} opponentId={id} />;
  };

  return GameHome;
};

export default withProfileChallenge;
