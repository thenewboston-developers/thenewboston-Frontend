import {FEED_LAST_READ} from 'constants/localStorage';
import {CreateCheckersMatch} from 'types/checkers';
import {hasGuestGameSession} from 'utils/guestGames';
import {getRecentGames} from 'utils/recentGames';

const OFFER_KEY = 'tnb:quick-checkers:seen';
const CHALLENGE_KEY = 'tnb:quick-checkers:challenge';
const SAVE_KEY = 'tnb:quick-checkers:save';

export const CHALLENGE_PATH = '/checkers/home?challenge=full';
export const QUICK_GAME: Omit<CreateCheckersMatch, 'request_id'> = {
  difficulty: 'easy',
  mode: 'computer',
  quick_play: true,
  stake_amount: 0,
  time_limit_seconds: 300,
};

export const getWelcomeVariant = (): 'challenge' | 'quick_play' | 'standard' => {
  try {
    const challenge = Number(localStorage.getItem(CHALLENGE_KEY));
    if (challenge > 0 && Date.now() >= challenge && Date.now() < challenge + 7 * 86400000) return 'challenge';
    if (localStorage.getItem(OFFER_KEY) || localStorage.getItem(`${FEED_LAST_READ}:guest`)) return 'standard';
  } catch {
    // A new visitor can play even if the browser won't remember them.
  }
  return hasGuestGameSession() || getRecentGames().length ? 'standard' : 'quick_play';
};

export const rememberWelcome = () => {
  try {
    localStorage.setItem(OFFER_KEY, '1');
  } catch {
    // This only affects whether the shortcut is shown again.
  }
};

export const nextWeek = (finishedAt: string | null) => {
  const date = new Date(finishedAt || '');
  if (!Number.isFinite(date.getTime())) return null;
  date.setDate(date.getDate() + 7);
  return date;
};

export const rememberChallenge = (date: Date) => {
  try {
    // Replays and revisiting an old result must not move the original target.
    if (localStorage.getItem(CHALLENGE_KEY)) return;
    const day = new Date(date);
    day.setHours(0, 0, 0, 0);
    localStorage.setItem(CHALLENGE_KEY, String(day.getTime()));
  } catch {
    // Calendar links work independently of browser storage.
  }
};

const calendarStamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

export const calendarLink = (date: Date) => {
  const start = calendarStamp(date);
  const url = new URL(CHALLENGE_PATH, window.location.origin).href;
  const calendar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//thenewboston//Checkers//EN',
    'BEGIN:VEVENT',
    `UID:checkers-${start}@thenewboston.net`,
    `DTSTAMP:${calendarStamp(new Date())}`,
    `DTSTART:${start}`,
    'DURATION:PT15M',
    'SUMMARY:Checkers challenge',
    // Calendar clients may drop URL on import. Fold the description at a CRLF and a space.
    'DESCRIPTION:Win a full game against the computer.\\n',
    ` ${url}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0S',
    'ACTION:DISPLAY',
    'DESCRIPTION:Ready for a full game of Checkers?',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(calendar)}`;
};

// The return URL alone never authorizes an account save. Only carry explicit intent through this tab's login.
let pendingSave = '';
export const requestSave = (id: number) => {
  pendingSave = `${id}:${Date.now()}`;
  try {
    sessionStorage.setItem(SAVE_KEY, pendingSave);
  } catch {
    // SPA navigation keeps the in-memory copy.
  }
};

export const hasRequestedSave = (id: number) => {
  let value = pendingSave;
  try {
    value = sessionStorage.getItem(SAVE_KEY) || value;
  } catch {
    // Use memory while storage is blocked.
  }
  const [match, requested] = value.split(':');
  const age = Date.now() - Number(requested);
  return String(id) === match && age >= 0 && age < 30 * 60 * 1000;
};

export const clearSaveRequest = () => {
  pendingSave = '';
  try {
    sessionStorage.removeItem(SAVE_KEY);
  } catch {
    // In-memory intent is already cleared.
  }
};
