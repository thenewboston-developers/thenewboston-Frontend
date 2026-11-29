import {useEffect, useRef} from 'react';
import {useSelector} from 'react-redux';
import {useLocation} from 'react-router-dom';

import {getAuthentication, getSelf} from 'selectors/state';
import {
  captureAnalyticsEvent,
  getAnalyticsPath,
  initializeAnalytics,
  isAnalyticsRedirectPath,
  syncAnalyticsIdentity,
} from 'utils/analytics';
import {captureGamePage} from 'utils/gameAnalytics';
import {captureGameplayEvent, getGameplayContext} from 'utils/gameplayAnalytics';

const getGameplayVisit = (pathname: string) => {
  const context = getGameplayContext(pathname);
  if (!context) return null;
  // A tournament's tabs belong to one visit. IDs are used only locally and never sent with an exit event.
  const key =
    context.game === 'tribes'
      ? pathname.match(/^\/tribes\/tournaments\/[1-9]\d*/)?.[0] || '/tribes'
      : pathname.replace(/\/$/, '');
  return {...context, key};
};

type GameplayVisit = NonNullable<ReturnType<typeof getGameplayVisit>> & {startedAt: number; userId: string | null};

const PostHogTracker = () => {
  const authentication = useSelector(getAuthentication);
  const gameVisit = useRef<GameplayVisit | null>(null);
  const lastPathname = useRef<string | null>(null);
  const location = useLocation();
  const self = useSelector(getSelf);
  const userId = authentication.accessToken && self.id ? String(self.id) : null;
  const isStaff = !!userId && !!self.is_staff;

  useEffect(() => {
    initializeAnalytics();
    syncAnalyticsIdentity(userId, isStaff);
  }, [isStaff, userId]);

  useEffect(() => {
    // Counting a path that only redirects would record a phantom page between every two real ones
    if (isAnalyticsRedirectPath(location.pathname)) return;
    const nextGame = getGameplayVisit(location.pathname);
    const previousGame = gameVisit.current;
    const sameIdentity = previousGame?.userId === userId;
    if (previousGame && sameIdentity && previousGame.key !== nextGame?.key) {
      captureGameplayEvent('game_exited', previousGame.game, {
        elapsed_ms: Math.max(0, Date.now() - previousGame.startedAt),
        reason: 'route_exit',
        section: previousGame.section,
      });
    }
    if (!nextGame) gameVisit.current = null;
    else if (!sameIdentity || previousGame?.key !== nextGame.key) {
      gameVisit.current = {...nextGame, startedAt: Date.now(), userId};
    }
    // Identity transitions start fresh timing; they are not exits and do not add pageviews.
    if (lastPathname.current === location.pathname) return;
    lastPathname.current = location.pathname;
    const path = getAnalyticsPath(location.pathname);
    captureAnalyticsEvent('$pageview', {
      $current_url: `${window.location.origin}${path}`,
      $pathname: path,
      page_path: path,
    });
    captureGamePage(location.pathname, !!userId);
  }, [location.pathname, userId]);

  return null;
};

export default PostHogTracker;
