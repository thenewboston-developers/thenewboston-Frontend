import {FC, useCallback} from 'react';
import {useDispatch} from 'react-redux';

import WebSocket from 'containers/WebSocket';
import {syncDirectMessages} from 'dispatchers/directMessages';
import {AppDispatch} from 'types';
import {setDirectMessageStream} from 'utils/directMessages';

export interface DirectMessageWebSocketProps {
  accessToken: string;
  userId: number;
}

/**
 * The live stream of the member's private conversations. Whenever it connects, the first time and after every
 * interruption, the page catches up with what the stream did not bring. The page also uses the connection itself, to
 * report that its member is typing.
 */
const DirectMessageWebSocket: FC<DirectMessageWebSocketProps> = ({accessToken, userId}) => {
  const dispatch = useDispatch<AppDispatch>();

  const handleOpen = useCallback(() => {
    dispatch(syncDirectMessages());
  }, [dispatch]);

  return (
    <WebSocket
      accessToken={accessToken}
      onOpen={handleOpen}
      onSocket={setDirectMessageStream}
      url={`${process.env.REACT_APP_WS_URL}/ws/direct-messages/${userId}`}
    />
  );
};

export default DirectMessageWebSocket;
