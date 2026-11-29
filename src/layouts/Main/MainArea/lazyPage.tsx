import {ComponentType, lazy, Suspense} from 'react';
import {useLocation} from 'react-router-dom';
import {ErrorBoundary} from '@sentry/react';

import GameReadyTracker from 'components/GameReadyTracker';
import Loader from 'components/Loader';
import {captureGameplayEvent, getGameplayContext} from 'utils/gameplayAnalytics';

import * as S from './Styles';

/** Each route owns its boundary, so failed downloads leave navigation available and other pages usable. */
const lazyPage = (load: () => Promise<{default: ComponentType}>) => {
  const Page = lazy(load);
  const DeferredPage = () => {
    const {pathname} = useLocation();
    return (
      <ErrorBoundary
        onError={() => {
          const context = getGameplayContext(pathname);
          if (context) {
            captureGameplayEvent('game_load_failed', context.game, {
              reason: 'render_failure',
              section: context.section,
            });
          }
        }}
        fallback={
          <S.StatusPanel role="alert">
            <S.StatusHeading>We couldn't open this page</S.StatusHeading>
            <p>Check your connection and reload to try again.</p>
            {/* A document navigation also picks up new assets after a deployment. Never reload automatically. */}
            <S.ReloadLink href={window.location.href}>Reload page</S.ReloadLink>
          </S.StatusPanel>
        }
      >
        <Suspense
          fallback={
            <S.StatusPanel aria-live="polite" role="status">
              <Loader size={24} />
              <p>Loading page…</p>
            </S.StatusPanel>
          }
        >
          <Page />
          <GameReadyTracker />
        </Suspense>
      </ErrorBoundary>
    );
  };

  return DeferredPage;
};

export default lazyPage;
