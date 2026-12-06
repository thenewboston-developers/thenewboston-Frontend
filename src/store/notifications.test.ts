import {Notification} from 'types';

import reducer, {setNotification, setTotalUnreadCount, unsetNotification} from './notifications';

const notification = (id: number) => ({id, is_read: false, payload: {}}) as unknown as Notification;

describe('notifications', () => {
  it('drops a notification that was withdrawn and leaves the others', () => {
    let state = reducer(undefined, setNotification(notification(7)));
    state = reducer(state, setNotification(notification(8)));
    state = reducer(state, setTotalUnreadCount(2));

    state = reducer(state, unsetNotification(7));

    expect(Object.keys(state.notifications)).toEqual(['8']);
    // The server says how many unread notifications are left
    expect(state.totalUnreadCount).toBe(2);
  });

  it('ignores the withdrawal of a notification that was never loaded', () => {
    const state = reducer(reducer(undefined, setNotification(notification(8))), unsetNotification(7));

    expect(Object.keys(state.notifications)).toEqual(['8']);
  });
});
