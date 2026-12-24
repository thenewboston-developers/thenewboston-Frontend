import type {ErrorEvent} from '@sentry/react';

const pages = new Set([
  'keep',
  'collection',
  'market',
  'wallet',
  'battle',
  'practice',
  'battle-review',
  'leaderboard',
  'chapters',
  'alliance',
  'crafting',
  'war-battle',
]);

export function pageForHash(hash: string): string {
  const route = hash.replace(/^#\/?/, '').split('?')[0];
  if (route.startsWith('profile/')) return 'profile';
  if (route.startsWith('chapters/')) return 'chapters';
  if (route.startsWith('battles/')) return 'battle-review';
  if (route.startsWith('war-battle/')) return 'war-battle';
  return pages.has(route) ? route : 'keep';
}

export function pageLocation(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}/hearthfront#${pageForHash(parsed.hash)}`;
  } catch {
    return 'https://thenewboston.net/hearthfront#keep';
  }
}

export function apiRoute(path: string): string {
  const parts = path.split('?')[0].replace(/^\/+/, '').split('/');
  if (parts[0] === 'alliances') {
    if (parts.length === 1) return 'alliances';
    const action = ['request', 'invite', 'requests', 'leave', 'stance', 'war-deck', 'bank', 'craft'].includes(parts[2])
      ? `/${parts[2]}`
      : '';
    const nested = parts.length > 3 && parts[2] === 'requests' ? '/[id]' : '';
    return `alliances/[id]${action}${nested}`;
  }
  if (parts[0] === 'alliance-wars') {
    if (parts.length === 1) return 'alliance-wars';
    return `alliance-wars/[id]${parts[2] === 'battles' ? '/battles' : ''}`;
  }
  if (parts[0] === 'war-battles') {
    if (parts[1] === 'current') return 'war-battles/current';
    const action = ['plan', 'draft', 'concede'].includes(parts[2]) ? `/${parts[2]}` : '';
    return `war-battles/[id]${action}`;
  }
  if (parts[0] === 'campaign' && parts.length > 1) return 'campaign/[edition]/stages/[stage]/start';
  if (parts[0] === 'matches') {
    if (parts.length === 1) return 'matches';
    if (parts[1] === 'current') return 'matches/current';
    const action = ['plan', 'draft', 'concede'].includes(parts[2]) ? `/${parts[2]}` : '';
    return `matches/[id]${action}`;
  }
  if (parts[0] === 'battles' && parts.length > 1) return 'battles/[id]';
  if (parts[0] === 'profiles') {
    const view = ['collection', 'deck', 'battles', 'transfers'].includes(parts[2]) ? `/${parts[2]}` : '';
    return `profiles/[player]${view}`;
  }
  if (parts[0] === 'listings' && parts.length > 1) {
    const action = ['buy', 'cancel'].includes(parts[2]) ? `/${parts[2]}` : '';
    return `listings/[id]${action}`;
  }
  const known = new Set([
    'csrf',
    'signup',
    'login',
    'logout',
    'me',
    'me/avatar',
    'me/fort-image',
    'players',
    'leaderboard',
    'catalog',
    'editions',
    'campaign',
    'collection',
    'deck',
    'packs',
    'heal',
    'listings',
    'wallet',
    'wallet/transfer',
    'admin/grant',
    'crafting',
    'crafting/supplies',
    'crafting/projects',
  ]);
  const route = parts.join('/').replace(/\/$/, '');
  return known.has(route) ? route : '[other]';
}

export function scrubBrowserEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.extra;
  delete event.breadcrumbs;
  delete event.message;
  delete event.logentry;
  delete event.server_name;
  delete event.transaction;
  if (event.request) event.request = {url: pageLocation(event.request.url || '')};
  event.contexts = Object.fromEntries(
    Object.entries(event.contexts || {}).filter(([key]) => ['browser', 'os', 'runtime', 'trace'].includes(key)),
  );
  const safeTags: Record<string, string> = {service: 'hearthfront-web'};
  if (event.tags?.page) safeTags.page = pageForHash(`#${String(event.tags.page)}`);
  if (event.tags?.api_route) safeTags.api_route = apiRoute(String(event.tags.api_route));
  if (/^5\d\d$/.test(String(event.tags?.http_status))) safeTags.http_status = String(event.tags!.http_status);
  event.tags = safeTags;
  for (const exception of event.exception?.values || []) {
    exception.value = 'Exception details omitted for privacy.';
    for (const frame of exception.stacktrace?.frames || []) delete frame.vars;
  }
  return event;
}

export function createPageTracker(send: (page: string) => void) {
  let previous = '';
  return (hash: string) => {
    const page = pageForHash(hash);
    if (page === previous) return;
    previous = page;
    send(page);
  };
}

export function createApiFailureLimiter(now: () => number = Date.now) {
  const lastReport = new Map<string, number>();
  return (path: string, status: number): boolean => {
    if (status < 500 || status > 599) return false;
    const key = `${apiRoute(path)}:${status}`;
    const previous = lastReport.get(key);
    const current = now();
    if (previous !== undefined && current - previous < 60_000) return false;
    lastReport.set(key, current);
    return true;
  };
}
