import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {Outlet, useLocation, useNavigationType, useParams} from 'react-router-dom';
import {mdiAccountOffOutline, mdiAlertCircleOutline} from '@mdi/js';

import {PATH_HOME} from 'constants/paths';
import {useUser} from 'hooks';
import {GenericVoidFunction, SFC} from 'types';

import TabMessage from '../TabMessage';

import GamingStrip from './GamingStrip';
import Header from './Header';
import Navigation from './Navigation';
import Stats from './Stats';
import * as S from './Styles';

export type ProfileStatus = 'failed' | 'loading' | 'notFound' | 'ready';

export interface LayoutProps {
  onRetry: GenericVoidFunction;
  // How reading the member went
  status: ProfileStatus;
}

const SCROLL_ROOT_SELECTOR = '#main-scrollable-area';

const Layout: SFC<LayoutProps> = ({className, onRetry, status}) => {
  const [isStuck, setIsStuck] = useState(false);
  const {id} = useParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousPathnameRef = useRef(location.pathname);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const user = useUser(id);
  const userId = id ? parseInt(id, 10) : null;
  const hasFailed = status === 'failed' && !user;
  const isMissing = status === 'notFound';

  // The sections are stuck once the line above them has scrolled off the top of the page
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const scrollRoot = sentinel?.closest<HTMLElement>(SCROLL_ROOT_SELECTOR);
    if (!sentinel || !scrollRoot || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsStuck(!entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0) + 1);
      },
      {root: scrollRoot, threshold: 0},
    );
    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasFailed, isMissing]);

  // A section that is opened from far down another one starts at its top, right under the sections. On the way back
  // the position is left to the section that is returned to
  useLayoutEffect(() => {
    const previousPathname = previousPathnameRef.current;
    previousPathnameRef.current = location.pathname;

    if (previousPathname === location.pathname || navigationType === 'POP') return;

    const sentinel = sentinelRef.current;
    const scrollRoot = sentinel?.closest<HTMLElement>(SCROLL_ROOT_SELECTOR);
    if (!sentinel || !scrollRoot) return;

    const sectionsTop =
      sentinel.getBoundingClientRect().top - scrollRoot.getBoundingClientRect().top + scrollRoot.scrollTop;
    if (scrollRoot.scrollTop > sectionsTop) scrollRoot.scrollTop = sectionsTop;
  }, [location.pathname, navigationType]);

  if (isMissing) {
    return (
      <S.Message className={className}>
        <TabMessage
          actionText="Go to the home page"
          description="The link may be wrong, or the member may no longer be here."
          icon={mdiAccountOffOutline}
          title="This profile does not exist"
          to={PATH_HOME}
        />
      </S.Message>
    );
  }

  if (hasFailed) {
    return (
      <S.Message className={className}>
        <TabMessage
          actionText="Try again"
          description="Check your connection and try again."
          icon={mdiAlertCircleOutline}
          isAlert
          onActionClick={onRetry}
          title="The profile could not be loaded"
        />
      </S.Message>
    );
  }

  return (
    <S.Container className={className}>
      <S.TopSection>
        <S.Card>
          {/* What the header remembers about one member (a click on Follow) is not carried over to the next */}
          <Header key={userId} />
          <Stats />
          <GamingStrip />
        </S.Card>
      </S.TopSection>
      <S.Sentinel ref={sentinelRef} />
      <S.TabsBar>
        <S.TabsCard $isStuck={isStuck}>
          <Navigation />
        </S.TabsCard>
      </S.TabsBar>
      <S.OutletContainer>
        <Outlet />
      </S.OutletContainer>
    </S.Container>
  );
};

export default Layout;
