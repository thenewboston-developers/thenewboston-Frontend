import {useEffect, useRef, useState} from 'react';

import {getPostOptions, PostOptions, sendRoomMessage} from 'api/rooms';
import {createClientId} from 'utils/directMessages';
import {announceRoomChange} from 'utils/rooms';

// The feed has no room id. Keep a pending selection distinct from #general so a slow
// request can never send a draft to the public feed before its destination is known.
const usePostChannel = (editing: boolean, defaultToFeed = false) => {
  const [attempt, setAttempt] = useState(0);
  const [options, setOptions] = useState<PostOptions | 'error' | null>(null);
  // An explicit Share to feed always targets #general, even after a channel post.
  const [selection, setSelection] = useState(defaultToFeed ? 'general' : '');
  const channels = options && options !== 'error' ? options.channels : [];
  const channel = channels.find(({id}) => String(id) === selection);
  const previousSend = useRef<{clientId: string; content: string; images: string; roomId: number} | null>(null);
  const ready = editing || selection === 'general' || !!channel;

  useEffect(() => {
    if (editing) return;
    const controller = new AbortController();
    getPostOptions(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        const last = result.channels.find(({id}) => id === result.last_channel_id);
        setOptions(result);
        // Retrying a failed lookup must respect an explicit choice of #general.
        setSelection((current) => current || last?.id.toString() || 'general');
      })
      .catch(() => {
        if (!controller.signal.aborted) setOptions('error');
      });
    return () => controller.abort();
  }, [attempt, editing]);

  const retry = () => {
    setOptions(null);
    setAttempt((value) => value + 1);
  };

  const sendToChannel = async (roomId: number, content: string, imageIds: number[] = []) => {
    // Reuse the id on retry in case the server saved the message but the response was lost.
    const images = imageIds.join();
    const previous = previousSend.current;
    const isRetry = previous?.roomId === roomId && previous.content === content && previous.images === images;
    const clientId = isRetry ? previous.clientId : createClientId();
    previousSend.current = {clientId, content, images, roomId};
    await sendRoomMessage(roomId, {
      client_id: clientId,
      content,
      ...(imageIds.length ? {image_ids: imageIds} : {}),
    });
    announceRoomChange({change: 'message', kind: 'channel', room_id: roomId});
  };

  return {
    channel,
    channels,
    failed: options === 'error',
    loading: !options && !editing,
    ready,
    retry,
    selection,
    sendToChannel,
    setSelection,
  };
};

export default usePostChannel;
