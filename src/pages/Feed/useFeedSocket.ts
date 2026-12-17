import {useEffect, useRef, useState} from 'react';
import {useDispatch} from 'react-redux';
import ReconnectingWebSocket from 'reconnecting-websocket';

import rootRouter from 'routers/rootRouter';
import {AppDispatch} from 'types';

interface FeedSocketOptions {
  onClose(): void;
  // For the first time, or after the connection was lost
  onOpen(isFirst: boolean): void;
}

/** Applies changes to posts, comments and likes as they happen. Returns whether the feed is live at the moment. */
const useFeedSocket = (options: FeedSocketOptions): boolean => {
  const [isConnected, setIsConnected] = useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    // It keeps trying by default, with a delay that grows and differs between visitors
    const socket = new ReconnectingWebSocket(`${process.env.REACT_APP_WS_URL}/ws/feed`);
    let hasConnected = false;

    socket.onclose = () => {
      setIsConnected(false);
      optionsRef.current.onClose();
    };
    socket.onmessage = (event) => rootRouter(dispatch, event);
    socket.onopen = () => {
      setIsConnected(true);
      optionsRef.current.onOpen(!hasConnected);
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
