import {captureAnalyticsEvent} from 'utils/analytics';

import {isProductEvent, type ProductProperties, sanitizeProductProperties} from './productAnalyticsPrivacy';

/** Share the site's initialized SDK, consent and identity; never initialize another tracker. */
export function trackProductEvent(event: string, properties: ProductProperties = {}) {
  if (isProductEvent(event))
    captureAnalyticsEvent(`hearthfront_${event}`, {game: 'hearthfront', ...sanitizeProductProperties(properties)});
}
