import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {useLocation} from 'react-router-dom';

import GoogleAnalyticsPageViewTracker from '.';

jest.mock('react-router-dom', () => ({useLocation: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

it('waits to configure Google Analytics through the invite and sign-in flow and resumes normal pageviews', () => {
  const environment = process.env;
  const root = createRoot(document.createElement('div'));
  const invite = '/games/invite/01f5d703-e45c-4b60-ae10-c6b248bfe969';
  const track = (pathname: string, search = '') => {
    (useLocation as jest.Mock).mockReturnValue({pathname, search});
    act(() => root.render(<GoogleAnalyticsPageViewTracker />));
  };

  try {
    process.env = {...environment, NODE_ENV: 'production'};
    window.gtag = jest.fn();
    track(invite);
    track('/create-account', `?next=${encodeURIComponent(invite)}`);
    track(invite);
    expect(window.gtag).not.toHaveBeenCalled();
    track('/chess/matches/15');
    expect(window.gtag).toHaveBeenCalledWith('config', 'G-R0SN9RXQ20', expect.any(Object));
    track('/games');
    expect(window.gtag).toHaveBeenCalledWith('event', 'page_view', expect.objectContaining({page_path: '/games'}));
    track(invite);
    expect(window.gtag).toHaveBeenCalledTimes(2);
  } finally {
    act(() => root.unmount());
    process.env = environment;
    delete window.gtag;
  }
});
