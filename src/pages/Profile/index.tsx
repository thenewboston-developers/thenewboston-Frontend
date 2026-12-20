import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {Route, useNavigationType, useParams} from 'react-router-dom';

import SentryRoutes from 'components/SentryRoutes';
import {getInvitationLimit} from 'dispatchers/invitationLimits';
import {getInvitations} from 'dispatchers/invitations';
import {getUser} from 'dispatchers/users';
import {getUserStats} from 'dispatchers/userStats';
import {FollowerType} from 'enums';
import {getSelf} from 'selectors/state';
import {AppDispatch, SFC} from 'types';
import {isNotFoundError, isUnauthorizedError} from 'utils/errors';
import {displayErrorToast} from 'utils/toasts';

import Coins from './Coins';
import Follower from './Follower';
import Games from './Games';
import Invitations from './Invitations';
import Layout, {ProfileStatus} from './Layout';
import Photos from './Photos';
import Posts from './Posts';
import * as S from './Styles';

interface Load {
  status: ProfileStatus;
  // The member the status is about. The page stays open while the address moves from one member to the next
  userId: number;
}

const Profile: SFC = ({className}) => {
  const [attempt, setAttempt] = useState(0);
  const [load, setLoad] = useState<Load | null>(null);
  const {id} = useParams();
  const containerRef = useRef<HTMLDivElement>(null);
  const dispatch = useDispatch<AppDispatch>();
  const navigationType = useNavigationType();
  const self = useSelector(getSelf);
  // Members are numbered from one, so an address with anything else names nobody
  const userId = id && /^\d+$/.test(id) ? parseInt(id, 10) : null;

  // A profile that is opened starts at its top. The main area keeps its scroll position from page to page, which
  // would open a member who was picked far down a list in the middle of their posts. On the way back the position is
  // left to the page that is returned to
  useLayoutEffect(() => {
    if (navigationType === 'POP') return;

    const scrollRoot = containerRef.current?.closest<HTMLElement>('#main-scrollable-area');
    if (scrollRoot) scrollRoot.scrollTop = 0;
    // Only another profile counts, moving between the tabs of one leaves the page where it is
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    let isCurrent = true;

    (async () => {
      const details = [getUserStats(userId)];

      if (userId === self.id) {
        details.push(getInvitationLimit(userId));
        details.push(getInvitations());
      }

      // The member decides whether there is a profile to show. What is shown around them is read at the same time
      const [member, ...rest] = await Promise.allSettled([getUser(userId), ...details].map(dispatch));
      if (!isCurrent) return;

      if (member.status === 'rejected') {
        const isMissing = isNotFoundError(member.reason);
        setLoad({status: isMissing ? 'notFound' : 'failed', userId});
        // A profile that does not exist says so itself, and an expired session is reported by the session handler
        if (!isMissing && !isUnauthorizedError(member.reason)) displayErrorToast('Error fetching profile data');
        return;
      }

      setLoad({status: 'ready', userId});

      const failure = rest.find((result): result is PromiseRejectedResult => result.status === 'rejected');
      if (failure && !isUnauthorizedError(failure.reason)) displayErrorToast('Error fetching profile data');
    })();

    return () => {
      isCurrent = false;
    };
  }, [attempt, dispatch, self.id, userId]);

  const getStatus = (): ProfileStatus => {
    if (!userId) return 'notFound';
    return load?.userId === userId ? load.status : 'loading';
  };

  const handleRetry = () => {
    setLoad(null);
    setAttempt((count) => count + 1);
  };

  return (
    <S.Container className={className} ref={containerRef}>
      <SentryRoutes>
        <Route element={<Layout onRetry={handleRetry} status={getStatus()} />}>
          {/* TODO: replace hardcoded paths with constants */}
          <Route index element={<Posts />} />
          <Route path="/coins" element={<Coins />} />
          <Route path="/followers" element={<Follower type={FollowerType.FOLLOWERS} />} />
          <Route path="/following" element={<Follower type={FollowerType.FOLLOWING} />} />
          <Route path="/games" element={<Games />} />
          <Route path="/invitations" element={<Invitations />} />
          <Route path="/photos" element={<Photos />} />
        </Route>
      </SentryRoutes>
    </S.Container>
  );
};

export default Profile;
