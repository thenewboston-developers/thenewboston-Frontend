import {useEffect, useLayoutEffect, useRef} from 'react';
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
import {displayErrorToast} from 'utils/toasts';

import Coins from './Coins';
import Follower from './Follower';
import Games from './Games';
import Invitations from './Invitations';
import Layout from './Layout';
import Photos from './Photos';
import Posts from './Posts';
import * as S from './Styles';

const Profile: SFC = ({className}) => {
  const {id} = useParams();
  const containerRef = useRef<HTMLDivElement>(null);
  const dispatch = useDispatch<AppDispatch>();
  const navigationType = useNavigationType();
  const self = useSelector(getSelf);
  const userId = id ? parseInt(id, 10) : null;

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
    (async () => {
      if (!userId) return;

      const promises = [getUser(userId), getUserStats(userId)];

      if (userId === self.id) {
        promises.push(getInvitationLimit(userId));
        promises.push(getInvitations());
      }

      try {
        await Promise.all(promises.map(dispatch));
      } catch (error) {
        displayErrorToast('Error fetching profile data');
      }
    })();
  }, [dispatch, self.id, userId]);

  return (
    <S.Container className={className} ref={containerRef}>
      <SentryRoutes>
        <Route element={<Layout />}>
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
