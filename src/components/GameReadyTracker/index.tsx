import {useEffect, useRef} from 'react';
import {useLocation} from 'react-router-dom';

import {captureGameplayEvent, getGameplayContext} from 'utils/gameplayAnalytics';

/** Mounted inside Suspense: ready means the route rendered, not that game data has loaded. */
const GameReadyTracker = () => {
  const lastPathname = useRef<string | null>(null);
  const {pathname} = useLocation();

  useEffect(() => {
    const context = getGameplayContext(pathname);
    if (!context) return;
    if (lastPathname.current !== pathname) {
      lastPathname.current = pathname;
      captureGameplayEvent('game_ready', context.game, {section: context.section});
    }
    let hiddenAt: number | null = null;
    let wasVisible = document.visibilityState === 'visible';
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && wasVisible) {
        hiddenAt = Date.now();
        wasVisible = false;
      } else if (document.visibilityState === 'visible') {
        if (hiddenAt !== null) {
          captureGameplayEvent('game_resumed', context.game, {
            elapsed_ms: Math.max(0, Date.now() - hiddenAt),
            reason: 'visibility_return',
            section: context.section,
          });
        }
        hiddenAt = null;
        wasVisible = true;
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [pathname]);

  return null;
};

export default GameReadyTracker;
