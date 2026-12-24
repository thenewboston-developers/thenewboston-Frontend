import posthog, {CaptureResult, PostHogConfig} from 'posthog-js';

import {ANALYTICS_SCROLL_ROOT_SELECTOR} from 'utils/analyticsAttributes';
import {INVITE_LINK_SELECTOR, redactGameInvites} from 'utils/gameInvitePrivacy';

type AnalyticsProperties = Record<string, string | number | boolean | null>;

// PostHog reports this instead of a URL or domain when a visit has no referring site
const DIRECT_REFERRER = '$direct';
const INTERNAL_TRAFFIC_STORAGE_KEY = 'analytics_internal_traffic';

let initialized = false;
let identifiedUserId: string | null = null;

// The router replaces these paths with a real page straight away, and that page records its own pageview
const redirectRoutes = [
  '/casino',
  '/casino/slots',
  '/casino/roulette',
  '/casino/blackjack',
  '/casino/let-it-ride',
  '/casino/plinko',
  '/casino/video-poker',
  '/checkers',
  '/chess',
  '/cometline',
  '/hex',
  '/shoal-survey',
  '/backgammon',
  '/blackjack',
  '/connect-five',
  '/currencies',
  '/dots-and-boxes',
  '/feed',
  '/lantern-five',
  '/mancala',
  '/reversi',
  '/lumen-switchback',
  '/roulette',
  '/slots',
  '/startrail',
  '/texas-holdem',
  '/video-poker',
  '/wallets',
  '/wallets/learn-more',
];

const routes = [
  '/',
  '/games',
  '/hearthfront',
  '/games/invite/:id',
  '/slots/home',
  '/startrail/home',
  '/lumen-switchback/home',
  '/roulette/home',
  '/blackjack/home',
  '/texas-holdem/home',
  '/texas-holdem/table/:id',
  '/video-poker/home',
  '/lantern-five/home',
  '/create-account',
  '/sign-in',
  '/logout',
  '/notifications',
  '/messages',
  '/messages/:id',
  '/checkers/home',
  '/checkers/matches/:id',
  '/checkers/save/:id',
  '/chess/home',
  '/chess/matches/:id',
  '/chess/progress',
  '/chess/puzzles',
  '/cometline/home',
  '/hex/home',
  '/tribes',
  '/tribes/home',
  '/tribes/guide',
  '/tribes/career',
  '/tribes/career/:id',
  '/tribes/leaderboard',
  '/tribes/tournaments/:id',
  '/tribes/tournaments/:id/home',
  '/tribes/tournaments/:id/guide',
  '/tribes/tournaments/:id/history',
  '/tribes/tournaments/:id/inventory',
  '/tribes/tournaments/:id/market',
  '/tribes/tournaments/:id/messages',
  '/tribes/tournaments/:id/military',
  '/tribes/tournaments/:id/pack',
  '/tribes/tournaments/:id/production',
  '/tribes/tournaments/:id/rosters',
  '/tribes/tournaments/:id/tribe',
  '/tribes/tournaments/:id/work',
  '/tribes/tournaments/:id/world',
  '/hex/matches/:id',
  '/shoal-survey/home',
  '/shoal-survey/matches/:id',
  '/backgammon/home',
  '/backgammon/matches/:id',
  '/mancala/home',
  '/mancala/matches/:id',
  '/connect-five/home',
  '/connect-five/leaderboard',
  '/connect-five/challenges/:id',
  '/connect-five/matches/:id',
  '/currencies/home',
  '/currencies/learn-more',
  '/currencies/:id',
  '/dots-and-boxes/home',
  '/dots-and-boxes/matches/:id',
  '/posts/:id',
  '/profile/:id',
  '/profile/:id/coins',
  '/profile/:id/followers',
  '/profile/:id/following',
  '/profile/:id/invitations',
  '/profile/:id/photos',
  '/reversi/home',
  '/reversi/matches/:id',
  '/wallets/home',
  '/wallets/orders',
];

const getPath = (value: string): string | null => {
  try {
    const {pathname} = new URL(value, window.location.origin);
    return pathname.replace(/\/$/, '') || '/';
  } catch {
    return null;
  }
};

export const getAnalyticsPath = (value: string): string => {
  const path = getPath(value);
  if (path === null) return '/other';
  return routes.find((route) => new RegExp(`^${route.replace(/:id/g, '[^/]+')}$`).test(path)) || '/other';
};

export const isAnalyticsRedirectPath = (value: string): boolean => {
  const path = getPath(value);
  // Everything under the former exchange and the retired games leads somewhere else
  return (
    path !== null && (redirectRoutes.includes(path) || /^\/(battleship|exchange|plinko|let-it-ride)(\/|$)/.test(path))
  );
};

export const sanitizeAnalyticsUrl = (value: string): string => {
  try {
    const url = new URL(value, window.location.origin);
    return url.origin === window.location.origin ? `${url.origin}${getAnalyticsPath(value)}` : url.origin;
  } catch {
    return '';
  }
};

const sanitizeProperties = (properties: Record<string, any>): Record<string, any> => {
  return Object.fromEntries(
    Object.entries(properties).flatMap(([key, value]) => {
      if (/token|password|email|username|search|query|utm_|gclid|fbclid|msclkid|text|title|href|^attr__/i.test(key)) {
        return [];
      }
      if (value === DIRECT_REFERRER) return [[key, value]];
      if (typeof value === 'string' && /url|referrer/i.test(key)) return [[key, sanitizeAnalyticsUrl(value)]];
      if (typeof value === 'string' && /pathname|path$/i.test(key)) return [[key, getAnalyticsPath(value)]];
      if (Array.isArray(value))
        return [[key, value.map((item) => (typeof item === 'object' && item ? sanitizeProperties(item) : item))]];
      if (value && typeof value === 'object') return [[key, sanitizeProperties(value)]];
      return [[key, typeof value === 'string' ? redactGameInvites(value) : value]];
    }),
  );
};

export const sanitizeAnalyticsEvent = (event: CaptureResult | null): CaptureResult | null => {
  if (!event) return null;
  // Existing Sentry owns exception details. PostHog receives only safe operation outcomes.
  if (event.event === '$exception') return null;
  // The recorder masks replay data before compression. Keep that payload intact while scrubbing its envelope.
  const {$snapshot_data: snapshotData, ...properties} = event.properties;
  return {
    ...event,
    properties: {
      ...sanitizeProperties(properties),
      ...(event.event === '$snapshot' && snapshotData !== undefined ? {$snapshot_data: snapshotData} : {}),
      // The ingestion token is SDK metadata; arbitrary nested token fields are still removed.
      ...(event.properties.token ? {token: event.properties.token} : {}),
    },
    ...(event.$set ? {$set: sanitizeProperties(event.$set)} : {}),
    ...(event.$set_once ? {$set_once: sanitizeProperties(event.$set_once)} : {}),
  };
};

export const analyticsConfig: Partial<PostHogConfig> = {
  autocapture: {
    capture_copied_text: false,
    capture_value_css_selector_allowlist: [],
    dom_event_allowlist: ['click', 'submit'],
  },
  before_send: sanitizeAnalyticsEvent,
  capture_dead_clicks: true,
  capture_exceptions: false,
  capture_heatmaps: false,
  capture_pageleave: true,
  capture_pageview: false,
  capture_performance: {network_timing: false, web_vitals: true},
  defaults: '2026-08-30',
  disable_capture_url_hashes: true,
  disable_surveys: true,
  enable_recording_console_log: false,
  mask_all_element_attributes: true,
  mask_all_text: true,
  mask_personal_data_properties: true,
  persistence: 'localStorage',
  person_profiles: 'identified_only',
  rageclick: true,
  respect_dnt: true,
  save_campaign_params: false,
  // Reports where a visit came from. The sanitizer reduces the referring page to its origin before it is sent.
  save_referrer: true,
  // The window never scrolls. A page scrolls in its own marked container, or else in the main area.
  scroll_root_selector: [ANALYTICS_SCROLL_ROOT_SELECTOR, '#main-scrollable-area', 'html'],
  session_recording: {
    // Explicit values override older project-wide masking settings as well as SDK defaults.
    blockSelector: `[data-private], .ph-no-capture, ${INVITE_LINK_SELECTOR}`,
    captureCanvas: {recordCanvas: true},
    captureJsonLd: false,
    maskAllElementAttributes: false,
    maskAllInputs: false,
    maskCapturedNetworkRequestFn: () => null,
    maskInputOptions: {password: true},
    maskTextSelector: '.ph-mask',
    recordBody: false,
    recordCrossOriginIframes: false,
    recordHeaders: false,
  },
};

export const captureAnalyticsEvent = (event: string, properties?: AnalyticsProperties): void => {
  if (!initialized) return;
  try {
    posthog.capture(event, properties);
  } catch {
    // Analytics must never interrupt the user's action.
  }
};

/** Explicitly propagate browser privacy choices to the API; a server must not revive opted-out tracking. */
export const getAnalyticsHeaders = (): Record<string, string> => {
  const disabled = {'X-POSTHOG-OPT-OUT': '1'};
  if (!initialized) return disabled;
  try {
    const doNotTrack = navigator.doNotTrack || (window as Window & {doNotTrack?: string}).doNotTrack;
    if (doNotTrack === '1' || doNotTrack === 'yes' || posthog.has_opted_out_capturing()) return disabled;
    const distinctId = posthog.get_distinct_id();
    const sessionId = posthog.get_session_id();
    if (!distinctId || !sessionId) return disabled;
    return {
      'X-POSTHOG-DISTINCT-ID': distinctId,
      'X-POSTHOG-SESSION-ID': sessionId,
      ...(isInternalBrowser(false) ? {'X-POSTHOG-INTERNAL-TRAFFIC': '1'} : {}),
    };
  } catch {
    return disabled;
  }
};

export const initializeAnalytics = (): void => {
  const apiHost = process.env.REACT_APP_POSTHOG_HOST;
  const projectToken = process.env.REACT_APP_POSTHOG_KEY;
  const uiHost = process.env.REACT_APP_POSTHOG_UI_HOST;
  if (initialized || process.env.NODE_ENV !== 'production' || !apiHost || !projectToken || !uiHost) return;
  try {
    // The recorder includes the initial page URL in its compressed snapshots, before event sanitization.
    const privateInvite = redactGameInvites(window.location.href) !== window.location.href;
    posthog.init(projectToken, {
      ...analyticsConfig,
      api_host: apiHost,
      ...(privateInvite && {disable_session_recording: true}),
      ui_host: uiHost,
    });
    initialized = true;
  } catch {
    // The app remains usable if analytics is unavailable.
  }
};

// A browser that a staff member has signed in on stays internal after they sign out, so that their signed-out
// browsing is labelled too.
const isInternalBrowser = (isStaff: boolean): boolean => {
  try {
    if (isStaff) window.localStorage.setItem(INTERNAL_TRAFFIC_STORAGE_KEY, 'true');
    return window.localStorage.getItem(INTERNAL_TRAFFIC_STORAGE_KEY) === 'true';
  } catch {
    return isStaff;
  }
};

export const syncAnalyticsIdentity = (userId: string | null, isStaff = false): void => {
  if (!initialized) return;
  try {
    const previousUserId = identifiedUserId || posthog.get_property('$user_id');
    if (identifiedUserId !== userId || (!userId && previousUserId)) {
      if (previousUserId && previousUserId !== userId) posthog.reset(true);
      if (userId) posthog.identify(userId);
      identifiedUserId = userId;
    }
    // Lets reports leave staff activity out. Resetting the identity clears the label, so it is applied every time.
    if (isInternalBrowser(isStaff)) posthog.register({internal_traffic: true});
  } catch {
    // Identity tracking must not affect authentication.
  }
};
