import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import WebSocket from 'containers/WebSocket';
import {syncDirectMessages} from 'dispatchers/directMessages';
import {setDirectMessageStream} from 'utils/directMessages';

import DirectMessageWebSocket from './index';

const mockDispatch = jest.fn();

jest.mock('react-redux', () => ({useDispatch: () => mockDispatch}));
jest.mock('containers/WebSocket', () => jest.fn(() => null));
jest.mock('dispatchers/directMessages', () => ({syncDirectMessages: jest.fn()}));
jest.mock('utils/directMessages', () => ({setDirectMessageStream: jest.fn()}));

describe('DirectMessageWebSocket', () => {
  let root: Root;

  const props = () => (WebSocket as jest.Mock).mock.calls.map(([value]) => value);

  beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    (syncDirectMessages as jest.Mock).mockReturnValue('sync');
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  it("connects to the member's own stream with their access token", () => {
    act(() => root.render(<DirectMessageWebSocket accessToken="token-1" userId={5} />));

    expect(props()).toEqual([
      {
        accessToken: 'token-1',
        onOpen: expect.any(Function),
        onSocket: setDirectMessageStream,
        url: `${process.env.REACT_APP_WS_URL}/ws/direct-messages/5`,
      },
    ]);
  });

  it('catches up each time the stream connects', () => {
    act(() => root.render(<DirectMessageWebSocket accessToken="token-1" userId={5} />));

    props()[0].onOpen();
    props()[0].onOpen();

    expect(mockDispatch.mock.calls).toEqual([['sync'], ['sync']]);
  });

  it('keeps the same connection when it is drawn again', () => {
    act(() => root.render(<DirectMessageWebSocket accessToken="token-1" userId={5} />));
    act(() => root.render(<DirectMessageWebSocket accessToken="token-1" userId={5} />));

    // A new function for onOpen would start a new connection
    expect(props()[1].onOpen).toBe(props()[0].onOpen);
  });
});
