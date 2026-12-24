import {type CSSProperties, useEffect, useLayoutEffect, useRef} from 'react';
import {useSelector} from 'react-redux';
import {ErrorBoundary} from '@sentry/react';

import {getAuthentication, getSelf} from 'selectors/state';

import App from './App';
import {liveDataStore} from './liveDataStore';
import {observeGameWidth} from './responsiveWidths';
import {worldKeepBackground} from './worldImageSources';

import './style.css';
import './battle-feedback.css';
import './game-theme.css';
import './keep-hero.css';
import './battlefield.css';
import './trading-card.css';
import './battle-room.css';
import './hand-resize.css';
import './battle-replay.css';
import './community-shell.css';
import './legendary-foil.css';
import './brand.css';
import './keep-overview.css';
import './guest-introduction.css';
import './host.css';

const backdropStyle = {'--world-keep-background': worldKeepBackground()} as CSSProperties;

export default function Hearthfront() {
  const root = useRef<HTMLDivElement>(null);
  const authentication = useSelector(getAuthentication);
  const self = useSelector(getSelf);
  const account = useRef({token: authentication.accessToken, userId: self.id, epoch: 0});
  if (account.current.token !== authentication.accessToken || account.current.userId !== self.id) {
    account.current = {token: authentication.accessToken, userId: self.id, epoch: account.current.epoch + 1};
    liveDataStore.clear();
  }
  const identity = account.current.epoch;
  useLayoutEffect(() => {
    if (!root.current) return undefined;
    return observeGameWidth(root.current);
  }, []);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Hearthfront | thenewboston';
    return () => {
      document.title = previousTitle;
      liveDataStore.clear();
    };
  }, []);
  return (
    <div className="hearthfront" id="hearthfront-root" ref={root} style={backdropStyle}>
      <ErrorBoundary
        key={identity}
        fallback={
          <main className="app-error" role="alert">
            <h1>A moment to regroup</h1>
            <p>Something interrupted the game. Reload to reconnect to your keep.</p>
            <button onClick={() => window.location.reload()} type="button">
              Reload Hearthfront
            </button>
          </main>
        }
      >
        <App key={identity} />
      </ErrorBoundary>
    </div>
  );
}
