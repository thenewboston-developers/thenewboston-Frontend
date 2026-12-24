import * as Sentry from '@sentry/react';

import {apiRoute, createApiFailureLimiter} from './telemetryPrivacy';

const shouldReport = createApiFailureLimiter();

export function reportApiFailure(path: string, status: number) {
  try {
    if (!Sentry.isInitialized() || !shouldReport(path, status)) return;
    Sentry.captureException(new Error(`HTTP ${status}`), {
      tags: {api_route: apiRoute(path), http_status: String(status)},
      fingerprint: ['api-failure', apiRoute(path), String(status)],
    });
  } catch {
    // Reporting must not replace the API's original error or interfere with retrying.
  }
}
