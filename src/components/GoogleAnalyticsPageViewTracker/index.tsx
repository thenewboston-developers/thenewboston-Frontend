import {useEffect, useRef} from 'react';
import {useLocation} from 'react-router-dom';

import {SFC} from 'types';
import {redactGameInvites} from 'utils/gameInvitePrivacy';

const GoogleAnalyticsPageViewTracker: SFC = () => {
  const hasTrackedInitialPageView = useRef(false);
  const location = useLocation();

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') {
      return;
    }

    if (typeof window.gtag !== 'function') {
      return;
    }

    const pagePath = `${location.pathname}${location.search}`;

    // Config sends an automatic first pageview. Wait until the invite and its sign-in redirect are gone.
    if (redactGameInvites(pagePath) !== pagePath) return;
    const pageLocation = redactGameInvites(window.location.href);
    if (!hasTrackedInitialPageView.current) {
      window.gtag('config', 'G-R0SN9RXQ20', {
        page_location: pageLocation,
        page_referrer: redactGameInvites(document.referrer),
      });
      hasTrackedInitialPageView.current = true;
      return;
    }

    window.gtag('event', 'page_view', {
      page_location: pageLocation,
      page_path: pagePath,
    });
  }, [location.pathname, location.search]);

  return null;
};

export default GoogleAnalyticsPageViewTracker;
