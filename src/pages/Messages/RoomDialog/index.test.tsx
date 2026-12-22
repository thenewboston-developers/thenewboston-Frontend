import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {
  addRoomMembers,
  createRoom,
  deleteRoom,
  getChannels,
  leaveRoom,
  removeRoomMember,
  setRoomModerator,
  updateChannel,
} from 'api/rooms';
import {searchProfiles} from 'api/userSearch';
import {Room} from 'types/rooms';

import RoomDialog, {RoomDialogProps} from './index';

jest.mock('api/rooms', () => ({
  addRoomMembers: jest.fn(),
  createRoom: jest.fn(),
  deleteRoom: jest.fn(),
  getChannels: jest.fn(),
  leaveRoom: jest.fn(),
  removeRoomMember: jest.fn(),
  setRoomModerator: jest.fn(),
  updateChannel: jest.fn(),
}));
jest.mock('../RoomModeration/ModerationPanel', () => ({room}: {room: {name: string}}) => (
  <div data-panel={room.name} />
));
jest.mock('api/userSearch', () => ({searchProfiles: jest.fn()}));
const mockSelf: {id: number | null} = {id: 1};
jest.mock('react-redux', () => ({useSelector: (selector: (state: object) => unknown) => selector({self: mockSelf})}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const members = ['ada', 'alex', 'alicia'].map((username, index) => ({
  avatar: null,
  avatar_thumbnail: null,
  bio: '',
  id: index + 1,
  username,
}));
const channel: Room = {
  has_unread: false,
  id: 10,
  is_member: true,
  kind: 'channel',
  member_count: 1,
  name: 'game-night',
  owner: 1,
};
const group: Room = {...channel, id: 12, kind: 'group', member_count: 2, members: members.slice(0, 2), name: 'Team'};

describe('RoomDialog', () => {
  let modal: HTMLDivElement;
  let props: RoomDialogProps;
  let root: Root;

  const button = (name: string) =>
    Array.from(modal.querySelectorAll('button')).find(
      (element) => element.textContent === name || element.getAttribute('aria-label') === name,
    );
  const click = (name: string) => act(async () => button(name)!.click());
  const pick = async (file: File) => {
    const input = modal.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {configurable: true, value: [file]});
    await act(async () => input.dispatchEvent(new Event('change', {bubbles: true})));
  };
  const render = (mode: RoomDialogProps['mode'], room?: Room) =>
    act(async () => root.render(<RoomDialog {...props} mode={mode} room={room} />));
  const type = async (name: string, value: string) => {
    const field = modal.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[aria-label="${name}"]`)!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, value);
      field.dispatchEvent(new Event('input', {bubbles: true}));
    });
    await act(async () => jest.advanceTimersByTime(250));
  };

  beforeEach(() => {
    jest.useFakeTimers();
    mockSelf.id = 1;
    URL.createObjectURL = jest.fn(() => 'blob:preview');
    URL.revokeObjectURL = jest.fn();
    jest.mocked(searchProfiles).mockResolvedValue(members);
    modal = document.createElement('div');
    modal.id = 'modal-root';
    document.body.appendChild(modal);
    props = {
      mode: 'group',
      onChanged: jest.fn(),
      onClose: jest.fn(),
      onCreateChannel: jest.fn(),
      onLeave: jest.fn(),
      onSelect: jest.fn(),
    };
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
    modal.remove();
    jest.useRealTimers();
  });

  it('reserves general, formats the slug and lets the user retry a taken name', async () => {
    jest
      .mocked(createRoom)
      .mockRejectedValueOnce({response: {data: {name: ['Name already taken.']}}})
      .mockResolvedValueOnce(channel);
    await render('channel');
    await type('Channel name', '#General');
    expect(button('Create channel')).toBeDisabled();
    expect(modal).toHaveTextContent('reserved');
    await type('Channel name', 'test');
    await click('Create channel');
    expect(modal).toHaveTextContent('Name already taken.');
    expect(props.onSelect).not.toHaveBeenCalled();
    await type('Channel name', 'Game Night');
    await click('Create channel');
    expect(createRoom).toHaveBeenLastCalledWith({kind: 'channel', name: 'game-night'});
    expect(props.onSelect).toHaveBeenCalledWith(channel);
  });

  it('requires other members and excludes self and existing selections', async () => {
    jest.mocked(createRoom).mockResolvedValueOnce(group);
    await render('group');
    expect(modal.querySelector('textarea, input[type="file"]')).toBeNull();
    await type('Group name', ' Team ');
    expect(button('Create group chat')).toBeDisabled();
    await type('Search members', '@al');
    expect(button('Select ada')).toBeUndefined();
    await click('Select alex');
    await type('Search members', 'al');
    expect(button('Select alex')).toBeUndefined();
    await click('Select alicia');
    await click('Deselect alicia');
    await click('Create group chat');
    expect(createRoom).toHaveBeenCalledWith({kind: 'group', member_ids: [2], name: 'Team'});
    expect(props.onSelect).toHaveBeenCalledWith(group);
  });

  it('warns the owner about chat history, excludes members, and confirms removals', async () => {
    await render('details', group);
    expect(button('Edit channel')).toBeUndefined();
    expect(modal).toHaveTextContent('full chat history');
    expect(modal.querySelector('[role="dialog"]')).toHaveClass('ph-no-capture');
    expect(modal.querySelector('input')!.closest('[data-private]')).not.toBeNull();
    expect(button('Remove alex')!.closest('[data-private]')).not.toBeNull();
    await type('Search members', 'al');
    expect(button('Select alex')).toBeUndefined();
    await click('Select alicia');
    await click('Add 1 person');
    expect(addRoomMembers).toHaveBeenCalledWith(group.id, [3]);
    button('Remove alex')!.focus();
    await click('Remove alex');
    expect(modal).toContainElement(document.activeElement as HTMLElement);
    expect(removeRoomMember).not.toHaveBeenCalled();
    await click('Remove');
    expect(removeRoomMember).toHaveBeenCalledWith(group.id, 2);
    expect(props.onChanged).toHaveBeenCalledTimes(2);
  });

  it('lets non-owners leave but hides group controls', async () => {
    await render('details', {...group, owner: 2});
    expect(button('Remove alex')).toBeUndefined();
    expect(modal.querySelector('input')).toBeNull();
    await click('Leave group chat');
    expect(leaveRoom).not.toHaveBeenCalled();
    await click('Leave');
    expect(leaveRoom).toHaveBeenCalledWith(group.id);
    expect(props.onLeave).toHaveBeenCalledTimes(1);
  });

  it('paginates the directory and resets the page on search', async () => {
    const other = {...channel, avatar: 'music.jpg', id: 22, is_member: false, name: 'music'};
    jest
      .mocked(getChannels)
      .mockResolvedValueOnce({next: 'page2', results: [channel]})
      .mockResolvedValue({next: null, results: [other]});
    await render('browse');
    await act(async () => jest.advanceTimersByTime(0));
    await click('Show more');
    await act(async () => jest.advanceTimersByTime(0));
    expect(getChannels).toHaveBeenLastCalledWith('', 2, expect.any(AbortSignal));
    expect(modal).toHaveTextContent('game-night');
    await type('Search channels', '#Music');
    expect(getChannels).toHaveBeenLastCalledWith('music', 1, expect.any(AbortSignal));
    expect(modal).not.toHaveTextContent('game-night');
    expect(button('Open #music')!.querySelector('img[src="music.jpg"]')).toHaveAttribute('width', '20');
    await click('Open #music');
    expect(props.onSelect).toHaveBeenCalledWith(other);
  });

  describe('for a channel', () => {
    const moderated: Room = {
      ...channel,
      member_count: 3,
      moderators: [
        {...members[0], role: 'owner'},
        {...members[1], role: 'moderator'},
      ],
      open_report_count: 0,
      restriction: null,
      viewer_role: 'owner',
    };
    const tab = (name: string) =>
      Array.from(modal.querySelectorAll('[role="tab"]')).find((element) => element.textContent?.startsWith(name));

    it('previews a channel image and submits it with a trimmed description at creation', async () => {
      const avatar = new File(['bytes'], 'knight.png', {type: 'image/png'});
      jest.mocked(createRoom).mockResolvedValueOnce(channel);
      await render('channel');
      expect(modal.querySelector('textarea')).toHaveAttribute('maxlength', '500');
      await type('Channel name', 'game-night');
      await type('Channel description', '  Find a chess partner  ');
      await pick(avatar);
      expect(modal.querySelector('img[src="blob:preview"]')).toBeInTheDocument();
      await click('Create channel');
      expect(createRoom).toHaveBeenCalledWith({
        avatar,
        description: 'Find a chess partner',
        kind: 'channel',
        name: 'game-night',
      });
    });

    it('blocks invalid images and lets the owner discard a bad selection', async () => {
      await render('channel');
      await type('Channel name', 'game-night');
      await pick(new File(['text'], 'file.svg', {type: 'image/svg+xml'}));
      expect(modal).toHaveTextContent('Choose a JPEG, PNG or WebP image.');
      expect(button('Create channel')).toBeDisabled();
      const large = new File(['bytes'], 'large.jpg', {type: 'image/jpeg'});
      Object.defineProperty(large, 'size', {value: 10 * 1024 * 1024 + 1});
      await pick(large);
      expect(modal).toHaveTextContent('Choose an image no larger than 10 MB.');
      expect(button('Create channel')).toBeDisabled();
      expect(URL.createObjectURL).not.toHaveBeenCalled();
      await click('Discard file');
      expect(button('Create channel')).toBeEnabled();
    });

    it('preserves the draft after a failed save and sends only the changed description', async () => {
      const current = {...moderated, avatar: 'old.jpg', description: 'Find a chess partner'};
      const updated = {...current, description: 'Play on Fridays'};
      jest
        .mocked(updateChannel)
        .mockRejectedValueOnce({response: {data: {description: ['Try another description.']}}})
        .mockResolvedValueOnce(updated);
      await render('details', current);
      await click('Edit channel');
      expect(modal.querySelector('textarea')).toHaveValue(current.description);
      expect(button('Save changes')).toBeDisabled();
      await type('Channel description', 'Play on Fridays');
      await click('Save changes');
      expect(modal).toHaveTextContent('Try another description.');
      expect(modal.querySelector('textarea')).toHaveValue(updated.description);
      expect(props.onChanged).not.toHaveBeenCalled();
      await click('Save changes');
      expect(updateChannel).toHaveBeenLastCalledWith(channel.id, {description: updated.description});
      expect(props.onChanged).toHaveBeenCalledWith(updated);
      expect(button('Edit channel')).toBeDefined();
    });

    it('allows replacing and clearing the avatar, and releases previews on cancel and save', async () => {
      const avatar = new File(['bytes'], 'knight.webp', {type: 'image/webp'});
      const current = {...moderated, avatar: 'old.jpg', description: 'Chess'};
      const updated = {...current, avatar: 'new.jpg'};
      jest
        .mocked(updateChannel)
        .mockResolvedValueOnce(updated)
        .mockResolvedValueOnce({...current, avatar: null, description: ''});
      await render('details', current);
      await click('Edit channel');
      expect(button('Change image')).toBeDefined();
      await pick(avatar);
      await click('Cancel');
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
      expect(updateChannel).not.toHaveBeenCalled();
      await click('Edit channel');
      await pick(avatar);
      await click('Save changes');
      expect(updateChannel).toHaveBeenLastCalledWith(channel.id, {avatar});
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
      await render('details', updated);
      await click('Edit channel');
      await click('Remove image');
      expect(button('Add image')).toBeDefined();
      await type('Channel description', ' ');
      await click('Save changes');
      expect(updateChannel).toHaveBeenLastCalledWith(channel.id, {avatar: null, description: ''});
    });

    it.each(['member', 'moderator', 'staff', null] as const)(
      'shows the description as plain text and hides editing with viewer role %s',
      async (viewerRole) => {
        const description = 'Training <b>together</b>';
        mockSelf.id = viewerRole ? 1 : null;
        await render('details', {
          ...moderated,
          avatar: 'chess.jpg',
          description,
          is_member: !!viewerRole,
          owner: viewerRole ? 2 : null,
          viewer_role: viewerRole,
        });
        expect(modal).toHaveTextContent(description);
        expect(modal.querySelector('img[src="chess.jpg"]')).toBeInTheDocument();
        expect(button('Edit channel')).toBeUndefined();
      },
    );

    it('shows everyone who moderates it, and members no way to moderate it', async () => {
      await render('details', {...moderated, owner: 2, viewer_role: 'member'});

      expect(modal).toHaveTextContent('Moderated by');
      expect(modal).toHaveTextContent('ada (you)Owner');
      expect(modal).toHaveTextContent('alexModerator');
      expect(modal.querySelector('[role="tab"]')).toBeNull();
      expect(button('Remove alex as a moderator')).toBeUndefined();
      expect(button('Delete channel')).toBeUndefined();
      expect(button('Leave channel')).toBeDefined();
    });

    it('lets the owner remove a moderator and delete the channel after confirming', async () => {
      jest.mocked(deleteRoom).mockResolvedValue(undefined);
      jest.mocked(setRoomModerator).mockResolvedValue(undefined);
      await render('details', moderated);

      await click('Remove alex as a moderator');
      expect(setRoomModerator).toHaveBeenCalledWith(moderated.id, 2, false);
      expect(props.onChanged).toHaveBeenCalledTimes(1);

      await click('Delete channel');
      expect(deleteRoom).not.toHaveBeenCalled();
      expect(modal).toHaveTextContent('Delete #game-night?');
      expect(modal).toHaveTextContent('This can’t be undone.');
      await click('Delete channel');
      expect(deleteRoom).toHaveBeenCalledWith(moderated.id);
      expect(props.onLeave).toHaveBeenCalledTimes(1);
    });

    it('opens the same leave confirmation from the sidebar and keeps the warning on failure', async () => {
      jest.mocked(leaveRoom).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
      await render('leave', {...moderated, open_report_count: 1});
      expect(modal).toHaveTextContent('The channel goes to its longest-standing moderator');
      expect(button('Delete channel')).toBeUndefined();
      await click('Cancel');
      expect(props.onClose).toHaveBeenCalledTimes(1);
      expect(leaveRoom).not.toHaveBeenCalled();
      await render('leave', moderated);
      await click('Leave');
      expect(modal).toHaveTextContent('Please try again.');
      expect(props.onLeave).not.toHaveBeenCalled();
      await click('Leave');
      expect(leaveRoom).toHaveBeenLastCalledWith(moderated.id);
      expect(props.onLeave).toHaveBeenCalledTimes(1);
    });

    it('does not confirm leaving a channel after membership is revoked', async () => {
      await render('leave', moderated);
      expect(button('Leave')).toBeDefined();
      await render('leave', {...moderated, is_member: false});
      expect(modal.querySelector('[role="dialog"]')).toBeNull();
      expect(leaveRoom).not.toHaveBeenCalled();
    });

    it('tells the owner who gets the channel when they leave', async () => {
      await render('details', moderated);
      await click('Leave channel');

      expect(modal).toHaveTextContent('The channel goes to its longest-standing moderator');
    });

    it('keeps what moderators look at on a tab of its own, and opens on it when reports are waiting', async () => {
      await render('details', {...moderated, owner: 3, viewer_role: 'moderator'});
      expect(tab('About')).toHaveAttribute('aria-selected', 'true');
      expect(modal.querySelector('[data-panel]')).toBeNull();
      // A moderator keeps order in the channel, and does not decide who else does or whether it stays
      expect(button('Remove alex as a moderator')).toBeUndefined();
      expect(button('Delete channel')).toBeUndefined();

      await act(async () => (tab('Moderation') as HTMLElement).click());
      expect(modal.querySelector('[data-panel]')).toHaveAttribute('data-panel', 'game-night');
      expect(modal).not.toHaveTextContent('Moderated by');
    });

    it('opens on the reports that are waiting', async () => {
      await render('details', {...moderated, open_report_count: 2});

      expect(tab('Moderation')).toHaveAttribute('aria-selected', 'true');
      expect(tab('Moderation')).toHaveTextContent('Moderation2');
      expect(modal.querySelector('[data-panel]')).not.toBeNull();
    });

    it('gives whoever is muted in it no part in moderating it', async () => {
      await render('details', {...moderated, restriction: {expires_date: null, kind: 'mute', reason: ''}});

      expect(modal.querySelector('[role="tab"]')).toBeNull();
      expect(button('Delete channel')).toBeUndefined();
      expect(button('Edit channel')).toBeUndefined();
    });
  });
});
