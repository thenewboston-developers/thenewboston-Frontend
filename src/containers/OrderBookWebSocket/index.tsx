import {FC, useEffect, useMemo} from 'react';
import {useDispatch} from 'react-redux';
import ReconnectingWebSocket from 'reconnecting-websocket';

import rootRouter from 'routers/rootRouter';
import {AppDispatch} from 'types';

interface OrderBookWebSocketProps {
  // The trading pair whose offers are followed, null while there is none to follow
  assetPairId: number | null;
}

const OrderBookWebSocket: FC<OrderBookWebSocketProps> = ({assetPairId}) => {
  const dispatch = useDispatch<AppDispatch>();

  const socket = useMemo((): ReconnectingWebSocket => {
    const wsUrl = `${process.env.REACT_APP_WS_URL}/ws/exchange-orders`;
    return new ReconnectingWebSocket(wsUrl);
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.onmessage = (event) => {
      rootRouter(dispatch, event);
    };

    socket.onclose = () => {};

    return () => {
      socket.close();
    };
  }, [dispatch, socket]);

  useEffect(() => {
    if (!socket || assetPairId === null) return;

    const subscribe = () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            action: 'subscribe',
            asset_pair_id: assetPairId,
          }),
        );
      }
    };

    // Subscribe immediately if already connected
    subscribe();

    // Subscribe when connection opens
    socket.addEventListener('open', subscribe);

    return () => {
      socket.removeEventListener('open', subscribe);
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            action: 'unsubscribe',
            asset_pair_id: assetPairId,
          }),
        );
      }
    };
  }, [assetPairId, socket]);

  return null;
};

export default OrderBookWebSocket;
