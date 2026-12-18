import {FC, useEffect} from 'react';
import {useDispatch, useStore} from 'react-redux';
import ReconnectingWebSocket from 'reconnecting-websocket';

import rootRouter from 'routers/rootRouter';
import {AppDispatch, RootState} from 'types';
import {authorizationProtocols} from 'utils/authentication';

export interface WebSocketProps {
  accessToken?: string;
  // Called each time the connection opens, the first time and after every reconnect. Keep it the same function
  // between renders: a new one starts a new connection.
  onOpen?(): void;
  // Given the connection while there is one, for the few places that send over it, and null once it is closed
  onSocket?(socket: ReconnectingWebSocket | null): void;
  reportPresence?: boolean;
  url: string;
}

const WebSocket: FC<WebSocketProps> = ({accessToken, onOpen, onSocket, reportPresence, url}) => {
  const dispatch = useDispatch<AppDispatch>();
  const store = useStore<RootState>();

  useEffect(() => {
    // Create the connection only after React commits this render. A new token owns a new connection, including
    // all of its reconnects; abandoned renders and StrictMode cannot leave an unowned socket running.
    const socket = new ReconnectingWebSocket(url, accessToken ? authorizationProtocols(accessToken) : undefined);
    let active = true;

    // Only the notifications connection maintains presence. Never queue a heartbeat during reconnects.
    const heartbeat = reportPresence
      ? window.setInterval(() => {
          if (
            socket.readyState === window.WebSocket.OPEN &&
            store.getState().authentication.accessToken === accessToken
          ) {
            socket.send(JSON.stringify({type: 'heartbeat'}));
          }
        }, 45000)
      : undefined;

    // Redux logout or token replacement takes effect before React runs passive-effect cleanup. Reject queued
    // messages during that interval too, so a previous session cannot repopulate the freshly cleared store.
    const isCurrent = () => active && (!accessToken || store.getState().authentication.accessToken === accessToken);

    socket.onmessage = (event) => {
      if (isCurrent()) rootRouter(dispatch, event);
    };

    if (onOpen) {
      socket.onopen = () => {
        if (isCurrent()) onOpen();
      };
    }

    onSocket?.(socket);

    return () => {
      active = false;
      window.clearInterval(heartbeat);
      socket.onmessage = null;
      socket.onopen = null;
      onSocket?.(null);
      socket.close();
    };
  }, [accessToken, dispatch, onOpen, onSocket, reportPresence, store, url]);

  return null;
};

export default WebSocket;
