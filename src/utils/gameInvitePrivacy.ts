// URLs also appear inside sign-in destinations and links to external sharing services.
export const redactGameInvites = (value: string): string =>
  value.replace(/(games(?:\/|%2f)invites?(?:\/|%2f))[a-f0-9-]{36}/gi, '$1[Filtered]');

// Replays record hrefs even when the visible text is masked.
export const INVITE_LINK_SELECTOR = 'a[href*="games/invite/" i], a[href*="games%2Finvite%2F" i]';
