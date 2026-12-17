import {useEffect, useRef, useState} from 'react';
import {useDispatch} from 'react-redux';
import ReconnectingWebSocket from 'reconnecting-websocket';

import rootRouter from 'routers/rootRouter';
import {AppDispatch} from 'types';

/**
 * Applies changes to posts, comments and likes as they happen. Returns whether the feed is live at the moment.
 * `onReconnect` is called once the connection is back, to make up for what was missed without it.
 */
const useFeedSocket = (onReconnect: () => void): boolean => {
  const [isConnected, setIsConnected] = useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  });

  useEffect(() => {
    // It keeps trying by default, with a delay that grows and differs between visitors
    const socket = new ReconnectingWebSocket(`${process.env.REACT_APP_WS_URL}/ws/feed`);
    let hasConnected = false;

    socket.onclose = () => setIsConnected(false);
    socket.onmessage = (event) => rootRouter(dispatch, event);
    socket.onopen = () => {
      setIsConnected(true);
      if (hasConnected) onReconnectRef.current();
      hasConnected = true;
    };

    return () => {
      socket.onclose = null;
      socket.onmessage = null;
      socket.onopen = null;
      socket.close();
    };
  }, [dispatch]);

  return isConnected;
};

export default useFeedSocket;
