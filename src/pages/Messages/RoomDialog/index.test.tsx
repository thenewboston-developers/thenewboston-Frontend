import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {addRoomMembers, createRoom, getChannels, leaveRoom, removeRoomMember} from 'api/rooms';
import {searchProfiles} from 'api/userSearch';
import {Room} from 'types/rooms';

import RoomDialog, {RoomDialogProps} from './index';

jest.mock('api/rooms', () => ({
  addRoomMembers: jest.fn(),
  createRoom: jest.fn(),
  getChannels: jest.fn(),
  leaveRoom: jest.fn(),
  removeRoomMember: jest.fn(),
}));
jest.mock('api/userSearch', () => ({searchProfiles: jest.fn()}));
jest.mock('react-redux', () => ({useSelector: (selector: (state: object) => unknown) => selector({self: {id: 1}})}));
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
  const render = (mode: RoomDialogProps['mode'], room?: Room) =>
    act(async () => root.render(<RoomDialog {...props} mode={mode} room={room} />));
  const type = async (name: string, value: string) => {
    const field = modal.querySelector<HTMLInputElement>(`input[aria-label="${name}"]`)!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
      field.dispatchEvent(new Event('input', {bubbles: true}));
    });
    await act(async () => jest.advanceTimersByTime(250));
  };

  beforeEach(() => {
    jest.useFakeTimers();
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
    const other = {...channel, id: 22, is_member: false, name: 'music'};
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
    await click('Open #music');
    expect(props.onSelect).toHaveBeenCalledWith(other);
  });
});
