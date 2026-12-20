import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {
  deleteRoomMessage,
  dismissRoomReports,
  getRoomModeration,
  liftRoomRestriction,
  reportRoomMessage,
  restrictRoomMember,
} from 'api/rooms';
import {Room, RoomModeration} from 'types/rooms';
import {announceRoomChange, listenForRoomChanges} from 'utils/rooms';

import ModerationPanel from './ModerationPanel';
import ReportDialog from './ReportDialog';
import RestrictDialog from './RestrictDialog';

jest.mock('api/rooms', () => ({
  deleteRoomMessage: jest.fn(),
  dismissRoomReports: jest.fn(),
  getRoomModeration: jest.fn(),
  liftRoomRestriction: jest.fn(),
  reportRoomMessage: jest.fn(),
  restrictRoomMember: jest.fn(),
}));
jest.mock('utils/toasts', () => ({displayToast: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const person = (id: number) => ({avatar: null, avatar_thumbnail: null, id, username: `person${id}`});

const room: Room = {
  has_unread: false,
  id: 7,
  is_member: true,
  kind: 'channel',
  member_count: 4,
  moderators: [
    {...person(9), role: 'owner'},
    {...person(1), role: 'moderator'},
  ],
  name: 'games',
  open_report_count: 2,
  owner: 9,
  restriction: null,
  viewer_role: 'moderator',
};

const report = (id: number, sender: number): RoomModeration['reports'][number] => ({
  message: {
    client_id: null,
    content: `Message ${id}`,
    created_date: '2026-12-20T10:00:00Z',
    edited_date: null,
    id,
    images: id === 5 ? [{id: 3, image: '/chat/3.jpg'}] : [],
    sender: person(sender),
  },
  reports: [{created_date: '2026-12-20T10:05:00Z', details: 'Third time today', reason: 'spam', reporter: person(4)}],
});

const moderation: RoomModeration = {
  log: [
    {
      created_date: '2026-12-20T09:00:00Z',
      detail: '24 hours. Spam',
      id: 1,
      kind: 'ban',
      moderator: person(9),
      target: person(6),
    },
  ],
  reports: [report(5, 2), report(4, 9)],
  restrictions: [
    {
      created_by: person(9),
      created_date: '2026-12-20T09:00:00Z',
      expires_date: null,
      kind: 'ban',
      reason: 'Spam',
      user: person(6),
    },
  ],
};

describe('moderating a channel', () => {
  let container: HTMLDivElement;
  let modal: HTMLDivElement;
  let onChanged: jest.Mock;
  let root: Root;

  const button = (name: string, within: ParentNode = document.body) =>
    Array.from(within.querySelectorAll('button')).find(
      (element) => element.textContent === name || element.getAttribute('aria-label') === name,
    ) as HTMLButtonElement;
  const click = (name: string, within?: ParentNode) => act(async () => button(name, within).click());
  const type = (selector: string, value: string) =>
    act(async () => {
      const field = modal.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
      const prototype = field instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(field, value);
      field.dispatchEvent(new Event('input', {bubbles: true}));
    });

  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getRoomModeration).mockResolvedValue(moderation);
    container = document.createElement('div');
    modal = document.createElement('div');
    modal.id = 'modal-root';
    document.body.append(container, modal);
    onChanged = jest.fn();
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    modal.remove();
    jest.useRealTimers();
  });

  describe('ModerationPanel', () => {
    const cards = () => Array.from(container.querySelectorAll('article'));
    const render = () => act(async () => root.render(<ModerationPanel onChanged={onChanged} room={room} />));

    it('lists what was reported, who is muted or banned, and what the moderators did', async () => {
      await render();

      expect(getRoomModeration).toHaveBeenCalledWith(7, expect.any(AbortSignal));
      expect(cards()).toHaveLength(2);
      expect(cards()[0]).toHaveTextContent('person2');
      expect(cards()[0]).toHaveTextContent('Message 5');
      expect(cards()[0]).toHaveTextContent('person4 · Spam · Third time today');
      expect(cards()[0].querySelector('img[src="/chat/3.jpg"]')).not.toBeNull();
      expect(container).toHaveTextContent('2 waiting');
      expect(container).toHaveTextContent('Banned until a moderator lifts it by person9 · Spam');
      expect(container).toHaveTextContent('person9 banned person624 hours. Spam');
    });

    it('lets a moderator act on a member, and only dismiss a report about the owner', async () => {
      await render();
      const labels = (card: Element) => Array.from(card.querySelectorAll('button'), (node) => node.textContent);

      expect(labels(cards()[0])).toEqual(['Dismiss', 'Mute', 'Ban', 'Delete message']);
      expect(labels(cards()[1])).toEqual(['Dismiss']);
    });

    it('dismisses reports, deletes reported messages and lifts restrictions, then reads the channel again', async () => {
      const heard = jest.fn();
      const stop = listenForRoomChanges(heard);
      await render();

      await click('Dismiss', cards()[1]);
      expect(dismissRoomReports).toHaveBeenCalledWith(7, 4);

      await click('Delete message');
      expect(deleteRoomMessage).toHaveBeenCalledWith(7, 5);
      expect(heard).toHaveBeenCalledWith({change: 'message', changed_message_id: 5, kind: 'channel', room_id: 7});

      await click('Unban person6');
      expect(liftRoomRestriction).toHaveBeenCalledWith(7, 6);
      expect(getRoomModeration).toHaveBeenCalledTimes(4);
      expect(onChanged).toHaveBeenCalledTimes(3);
      stop();
    });

    it('says what went wrong and keeps what it shows', async () => {
      jest
        .mocked(dismissRoomReports)
        .mockRejectedValue({response: {data: {message: 'You are muted in this channel.'}}});
      await render();

      await click('Dismiss', cards()[0]);

      expect(container.querySelector('[role="alert"]')).toHaveTextContent('You are muted in this channel.');
      expect(cards()).toHaveLength(2);
      expect(onChanged).not.toHaveBeenCalled();
    });

    it('follows the channel while it is open', async () => {
      jest.useFakeTimers();
      await render();
      jest.mocked(getRoomModeration).mockResolvedValue({...moderation, reports: []});

      act(() => {
        announceRoomChange({change: 'moderation', kind: 'channel', room_id: 8});
        announceRoomChange({change: 'read', kind: 'channel', room_id: 7});
      });
      await act(async () => jest.advanceTimersByTime(300));
      expect(getRoomModeration).toHaveBeenCalledTimes(1);

      act(() => {
        announceRoomChange({change: 'moderation', kind: 'channel', room_id: 7});
        announceRoomChange({change: 'message', kind: 'channel', room_id: 7});
      });
      await act(async () => jest.advanceTimersByTime(300));
      expect(getRoomModeration).toHaveBeenCalledTimes(2);
      expect(container).toHaveTextContent('No reports are waiting.');
    });

    it('offers to try again when it could not be loaded', async () => {
      jest.mocked(getRoomModeration).mockRejectedValueOnce(new Error('Offline'));
      await render();
      expect(container.querySelector('[role="alert"]')).toHaveTextContent('Couldn’t load the moderation');

      await click('Try again');
      expect(cards()).toHaveLength(2);
    });

    it('mutes the sender of a reported message from its report', async () => {
      jest.mocked(restrictRoomMember).mockResolvedValue(undefined);
      await render();

      await click('Mute', cards()[0]);
      expect(modal).toHaveTextContent('Mute person2');
      await click('Mute', modal);

      expect(restrictRoomMember).toHaveBeenCalledWith(7, {duration: 3600, kind: 'mute', reason: '', user_id: 2});
      expect(modal.querySelector('[role="dialog"]')).toBeNull();
      expect(onChanged).toHaveBeenCalledTimes(1);
    });
  });

  describe('RestrictDialog', () => {
    const onClose = jest.fn();
    const onDone = jest.fn();
    const render = (kind: 'ban' | 'mute') =>
      act(async () =>
        root.render(<RestrictDialog kind={kind} onClose={onClose} onDone={onDone} room={room} user={person(2)} />),
      );

    it('bans until a moderator lifts it unless a time is chosen, with the reason that was given', async () => {
      jest.mocked(restrictRoomMember).mockResolvedValue(undefined);
      await render('ban');
      expect(modal).toHaveTextContent('person2 is taken out of #games');
      expect(button('Until lifted', modal)).toHaveAttribute('aria-checked', 'true');
      expect(button('1 hour', modal)).toBeUndefined();

      await click('7 days', modal);
      await type('input[aria-label="Reason"]', '  Spam  ');
      await click('Ban', modal);

      expect(restrictRoomMember).toHaveBeenCalledWith(7, {duration: 604800, kind: 'ban', reason: 'Spam', user_id: 2});
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('says why it did not work and stays open', async () => {
      jest
        .mocked(restrictRoomMember)
        .mockRejectedValue({response: {data: {message: 'You cannot moderate this member.'}}});
      await render('mute');

      await click('Mute', modal);

      expect(modal.querySelector('[role="alert"]')).toHaveTextContent('You cannot moderate this member.');
      expect(onDone).not.toHaveBeenCalled();
      expect(button('Mute', modal)).toBeEnabled();
    });
  });

  describe('ReportDialog', () => {
    const onClose = jest.fn();
    const render = () =>
      act(async () =>
        root.render(
          <ReportDialog content="Buy my coins" messageId={5} onClose={onClose} room={room} username="person2" />,
        ),
      );

    it('needs a reason, then tells the moderators what is wrong with the message', async () => {
      jest.mocked(reportRoomMessage).mockResolvedValue(undefined);
      await render();
      expect(modal).toHaveTextContent('Buy my coins');
      expect(button('Report', modal)).toBeDisabled();

      await click('Spam', modal);
      await type('textarea[aria-label="Details"]', ' Third time today ');
      await click('Report', modal);

      expect(reportRoomMessage).toHaveBeenCalledWith(7, 5, {details: 'Third time today', reason: 'spam'});
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('keeps what was written when the report could not be sent', async () => {
      jest.mocked(reportRoomMessage).mockRejectedValue(new Error('Offline'));
      await render();
      await click('Harassment', modal);
      await click('Report', modal);

      expect(modal.querySelector('[role="alert"]')).toHaveTextContent('Couldn’t send your report. Please try again.');
      expect(onClose).not.toHaveBeenCalled();
      expect(button('Harassment', modal)).toHaveAttribute('aria-checked', 'true');
    });
  });
});
