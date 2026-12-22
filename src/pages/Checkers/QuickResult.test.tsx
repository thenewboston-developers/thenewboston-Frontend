import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {saveCheckersResult} from 'api/checkers';
import {CheckersMatch} from 'types/checkers';
import {captureAnalyticsEvent} from 'utils/analytics';
import {captureGameSignupClick} from 'utils/gameAnalytics';

import {clearSaveRequest, getWelcomeVariant, hasRequestedSave, nextWeek, requestSave} from './quickPlay';
import QuickResult from './QuickResult';
import SaveResult from './SaveResult';

jest.mock('api/checkers', () => ({saveCheckersResult: jest.fn()}));
jest.mock('axios', () => ({isAxiosError: () => false}));
jest.mock('hooks', () => ({useIsAuthenticated: () => true}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
jest.mock('utils/gameAnalytics', () => ({captureGameSignupClick: jest.fn()}));
jest.mock('store', () => ({store: {getState: jest.fn()}}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const now = new Date(2026, 11, 28, 14, 30);
const guest = {id: 34, guest_mode: true, finished_at: now.toISOString()} as CheckersMatch;
const Location = () => {
  const {pathname, search} = useLocation();
  return <output>{pathname + search}</output>;
};

const render = async (path = '/', match = guest) => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]} key={path}>
        <Routes>
          <Route element={<QuickResult match={match} />} path="/" />
          <Route element={<SaveResult />} path="/checkers/save/:matchId" />
          <Route element={<div />} path="*" />
        </Routes>
        <Location />
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(now);
  localStorage.clear();
  clearSaveRequest();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  clearSaveRequest();
  localStorage.clear();
  jest.useRealTimers();
});

it('shows the next local calendar week and only downloads a reminder on request', async () => {
  await render();
  const date = new Date(2027, 0, 4, 14, 30);
  expect(nextWeek(guest.finished_at)).toEqual(date);
  const calendar = container.querySelector<HTMLAnchorElement>('a[download]')!;
  const content = decodeURIComponent(calendar.href);
  expect(content).toContain('DTSTART:' + date.toISOString().replace(/[-:]/g, '').replace('.000', ''));
  expect(content).toContain('BEGIN:VALARM');
  expect(content).toContain('URL:' + window.location.origin + '/checkers/home?challenge=full');
  expect(content.replace(/\r\n /g, '')).toContain(
    'DESCRIPTION:Win a full game against the computer.\\n' + window.location.origin + '/checkers/home?challenge=full',
  );
  expect(content).not.toContain('/matches/');
  expect(container.querySelector('a[href="/checkers/home?challenge=full"]')).not.toBeNull();
  expect(captureAnalyticsEvent).not.toHaveBeenCalled();
  expect(saveCheckersResult).not.toHaveBeenCalled();
  calendar.addEventListener('click', (event) => event.preventDefault());
  act(() => calendar.click());
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('quick_calendar_clicked', expect.objectContaining({match_id: 34}));
  expect(getWelcomeVariant()).not.toBe('challenge');
  jest.setSystemTime(date);
  expect(getWelcomeVariant()).toBe('challenge');
  jest.setSystemTime(new Date(2027, 0, 11));
  expect(getWelcomeVariant()).not.toBe('challenge');
});

it.each([
  ['/create-account', 0],
  ['/sign-in', 1],
] as const)('saves after explicit %s and returns to the private board', async (path, buttonIndex) => {
  await render();
  await act(async () => container.querySelectorAll('button')[buttonIndex].click());
  expect(container.querySelector('output')).toHaveTextContent(path + '?next=%2Fcheckers%2Fsave%2F34');
  expect(captureGameSignupClick).toHaveBeenCalledTimes(buttonIndex === 0 ? 1 : 0);
  expect(saveCheckersResult).not.toHaveBeenCalled();
  (saveCheckersResult as jest.Mock).mockResolvedValueOnce({...guest, guest_mode: false});
  await render('/checkers/save/34');
  expect(saveCheckersResult).toHaveBeenCalledWith(34);
  expect(container.querySelector('output')).toHaveTextContent('/checkers/matches/34');
  expect(hasRequestedSave(34)).toBe(false);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('quick_result_saved', {game: 'checkers', match_id: 34});
});

it('does not transfer a result from a copied URL, mismatched board or stale intent', async () => {
  await render('/checkers/save/34');
  requestSave(34);
  await render('/checkers/save/35');
  jest.advanceTimersByTime(30 * 60 * 1000);
  await render('/checkers/save/34');
  expect(saveCheckersResult).not.toHaveBeenCalled();
  expect(container).toHaveTextContent('unavailable');
});

it('supports a retry after a network error without claiming success for an expired session', async () => {
  requestSave(34);
  (saveCheckersResult as jest.Mock).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(null);
  await render('/checkers/save/34');
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('couldn’t save');
  await act(async () => container.querySelector('button')!.click());
  expect(container).toHaveTextContent('unavailable');
  expect(captureAnalyticsEvent).not.toHaveBeenCalled();
});

it('shows saved history without an outdated reminder or a second account request', async () => {
  await render('/', {...guest, guest_mode: false, finished_at: '2020-02-01T00:00:00Z'});
  expect(container).toHaveTextContent('Saved to your Checkers history');
  expect(container.querySelector('a[download]')).toBeNull();
  expect(container.querySelector('button')).toBeNull();
});

it('uses earlier guest activity to keep the standard shortcut and tolerates unavailable storage', () => {
  localStorage.setItem('feedLastRead:guest', '11');
  expect(getWelcomeVariant()).toBe('standard');
  const read = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('storage blocked');
  });
  try {
    expect(getWelcomeVariant()).toBe('quick_play');
  } finally {
    read.mockRestore();
  }
});
