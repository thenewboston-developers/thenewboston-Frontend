import {useLayoutEffect, useRef} from 'react';
import {useSelector} from 'react-redux';
import {useLocation, useParams} from 'react-router-dom';
import {
  mdiAccountArrowDownOutline,
  mdiAccountArrowUpOutline,
  mdiAccountBoxPlusOutline,
  mdiCardsOutline,
  mdiCircleMultipleOutline,
  mdiGamepadVariantOutline,
  mdiImageMultipleOutline,
} from '@mdi/js';
import MdiIcon from '@mdi/react';

import {INVITE_SYSTEM_ENABLED} from 'constants/featureFlags';
import {getSelf} from 'selectors/state';
import {SFC} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';

import * as S from './Styles';

interface Section {
  icon: string;
  label: string;
  // What follows the address of the profile
  path: string;
}

const SECTIONS: Section[] = [
  {icon: mdiCardsOutline, label: 'Posts', path: ''},
  {icon: mdiImageMultipleOutline, label: 'Photos', path: '/photos'},
  {icon: mdiGamepadVariantOutline, label: 'Games', path: '/games'},
  {icon: mdiAccountArrowDownOutline, label: 'Followers', path: '/followers'},
  {icon: mdiAccountArrowUpOutline, label: 'Following', path: '/following'},
  {icon: mdiCircleMultipleOutline, label: 'Coins', path: '/coins'},
];

const INVITATIONS: Section = {icon: mdiAccountBoxPlusOutline, label: 'Invitations', path: '/invitations'};

// The sections of a profile. Each is a link, so it opens in a new tab like any other, and on a narrow screen the row
// scrolls sideways instead of piling up above the section it leads to
const Navigation: SFC = ({className}) => {
  const {id} = useParams();
  const activeRef = useRef<HTMLAnchorElement>(null);
  const containerRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const self = useSelector(getSelf);
  const userId = id ? parseInt(id, 10) : null;
  const sections = INVITE_SYSTEM_ENABLED && userId === self.id ? [...SECTIONS, INVITATIONS] : SECTIONS;

  // Brings the section that is open into view where the row scrolls. The row is moved by hand: asking the browser to
  // show the link would also move the page
  useLayoutEffect(() => {
    const active = activeRef.current;
    const container = containerRef.current;
    if (!active || !container || container.scrollWidth <= container.clientWidth) return;

    container.scrollLeft = active.offsetLeft - (container.clientWidth - active.offsetWidth) / 2;
  }, [location.pathname]);

  if (!userId) return null;

  return (
    <S.Container aria-label="Profile sections" className={className} ref={containerRef}>
      {sections.map(({icon, label, path}) => {
        const to = `/profile/${userId}${path}`;
        const isActive = location.pathname === to;

        return (
          <S.Section
            {...analyticsTarget(`profile_tab_${label}`)}
            $isActive={isActive}
            aria-current={isActive ? 'page' : undefined}
            key={label}
            ref={isActive ? activeRef : undefined}
            to={to}
          >
            <MdiIcon aria-hidden="true" path={icon} size="18px" />
            {label}
          </S.Section>
        );
      })}
    </S.Container>
  );
};

export default Navigation;
