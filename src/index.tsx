// Sentry initialization should be imported first
// eslint-disable-next-line simple-import-sort/imports
import './instrument';

import ReactDOM from 'react-dom/client';
import {SkeletonTheme} from 'react-loading-skeleton';
import {Provider} from 'react-redux';
import {BrowserRouter} from 'react-router-dom';
import * as Sentry from '@sentry/react';
import {PersistGate} from 'redux-persist/integration/react';

import GoogleAnalyticsPageViewTracker from 'components/GoogleAnalyticsPageViewTracker';
import PageTitle from 'components/PageTitle';
import PostHogTracker from 'components/PostHogTracker';
import App from 'containers/App';
import {persistor, store} from 'store';
import {colors} from 'styles';
import GlobalStyle from 'styles/components/GlobalStyle';
import ToastifyStyle from 'styles/components/ToastifyStyle';
import {registerApiAnalytics} from 'utils/apiAnalytics';
import {registerExpiredSessionHandler} from 'utils/session';

import '@fontsource-variable/inter/wght.css';
import 'react-loading-skeleton/dist/skeleton.css';
import 'styles/fonts.css';

registerApiAnalytics();
registerExpiredSessionHandler();

const container = document.getElementById('root') as HTMLElement;
const root = ReactDOM.createRoot(container, {
  onUncaughtError: Sentry.reactErrorHandler(),
  onCaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
});

root.render(
  <Provider store={store}>
    <PersistGate loading={null} persistor={persistor}>
      <GlobalStyle />
      <ToastifyStyle />
      <SkeletonTheme baseColor={colors.whiteSmoke} highlightColor={colors.palette.gray[300]}>
        <BrowserRouter>
          <PageTitle />
          <GoogleAnalyticsPageViewTracker />
          <PostHogTracker />
          <Sentry.ErrorBoundary fallback={<p>An error has occurred. Please refresh the page.</p>}>
            <App />
          </Sentry.ErrorBoundary>
        </BrowserRouter>
      </SkeletonTheme>
    </PersistGate>
  </Provider>,
);
