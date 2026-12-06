import {SocketDataType} from 'enums';
import {setNotification, setTotalUnreadCount, unsetNotification} from 'store/notifications';

import rootRouter from './rootRouter';

jest.mock('store', () => ({store: {getState: jest.fn(() => ({self: {id: 1}}))}}));

const receive = (data: object) => {
  const dispatch = jest.fn();
  rootRouter(dispatch, {data: JSON.stringify(data)} as MessageEvent);
  return dispatch.mock.calls.map(([action]) => action);
};

describe('notifications over the socket', () => {
  it('adds a new notification and takes the count of unread ones from the server', () => {
    const notification = {id: 7, is_read: false, payload: {notification_type: 'TRIBES_QUEUE_EMPTY'}};

    expect(receive({notification, total_unread_count: 4, type: SocketDataType.CREATE_NOTIFICATION})).toEqual([
      setNotification(notification as never),
      setTotalUnreadCount(4),
    ]);
  });

  it('drops a notification the server withdrew', () => {
    expect(receive({notification_id: 7, total_unread_count: 3, type: SocketDataType.DELETE_NOTIFICATION})).toEqual([
      unsetNotification(7),
      setTotalUnreadCount(3),
    ]);
  });
});
