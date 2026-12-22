import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getSavedItems, getSavedTargets, setSaved} from 'api/savedItems';
import SavedItemsProvider from 'components/SaveButton/Provider';
import {SavedItem} from 'types/savedItems';
import {announceRoomChange} from 'utils/rooms';

import Saved from './index';

jest.mock('api/savedItems', () => ({getSavedItems: jest.fn(), getSavedTargets: jest.fn(), setSaved: jest.fn()}));
jest.mock('react-redux', () => ({useSelector: () => ({id: 1})}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
jest.mock('modals/FullScreenImageModal', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const author = {avatar: null, avatar_thumbnail: null, id: 1, username: 'Ada'};
const note: SavedItem = {
  author,
  content: 'Note to self',
  created_date: '2026-12-01T12:00:00Z',
  images: [],
  kind: 'direct_message',
  other_user: author,
  post_id: null,
  price_amount: null,
  price_currency: null,
  room: null,
  saved_at: '2026-12-09T12:00:00Z',
  target_id: 2,
};
const list = (...results: SavedItem[]) => ({count: results.length, next: null, previous: null, results});

describe('Saved', () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = (path = '/messages/saved') =>
    act(async () =>
      root.render(
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
          <SavedItemsProvider>
            <Saved revision={0} />
          </SavedItemsProvider>
        </MemoryRouter>,
      ),
    );

  beforeEach(() => {
    container = document.createElement('div');
    root = createRoot(container);
    jest.mocked(getSavedTargets).mockResolvedValue([]);
    jest.mocked(getSavedItems).mockResolvedValue(list());
    jest.mocked(setSaved).mockResolvedValue(undefined);
  });

  afterEach(() => act(() => root.unmount()));

  it('links each item to its source, including the specific reply, and keeps previews private', async () => {
    jest.mocked(getSavedItems).mockResolvedValue(
      list(
        note,
        {
          ...note,
          target_id: 3,
          content: '',
          other_user: {...author, id: 8, username: 'Sam'},
          price_amount: 8,
          price_currency: {id: 1, logo: '', ticker: 'TNB'},
        },
        {
          ...note,
          kind: 'room_message',
          other_user: null,
          room: {id: 1, kind: 'channel', name: 'bonsai'},
          content: 'https://youtu.be/dQw4w9WgXcQ',
        },
        {...note, kind: 'post', other_user: null, post_id: 2, images: [{id: 1, image: '/photo.jpg'}], content: ''},
        {...note, kind: 'comment', other_user: null, post_id: 13, content: 'A reply'},
        {
          ...note,
          kind: 'room_comment',
          message_id: 18,
          other_user: null,
          room: {id: 1, kind: 'channel', name: 'bonsai'},
          content: 'A channel reply',
        },
      ),
    );
    await render();
    expect(container.querySelector('article')!.closest('[data-private]')).not.toBeNull();
    expect(container.querySelector('a[href="/messages/1"]')).toHaveTextContent('Ada (you)');
    expect(container.querySelector('a[href="/messages/8"]')).toHaveTextContent('DM with Sam');
    expect(container).toHaveTextContent('8 TNB');
    expect(container.querySelector('a[href="/messages/rooms/1?message=2"]')).toHaveTextContent('#bonsai');
    expect(container.querySelector('a[href="/posts/2"]')).toHaveTextContent('#general');
    expect(container.querySelector('a[href="/posts/13?comment=2"]')).toHaveTextContent('Reply');
    expect(container.querySelector('a[href="/messages/rooms/1?message=18&comment=2"]')).toHaveTextContent('#bonsai');
    expect(container.querySelector('[aria-label="Play YouTube video"]')).not.toBeNull();
    expect(container.querySelector('img[src="/photo.jpg"]')).not.toBeNull();
    expect(container.querySelectorAll('[aria-label="Remove from Saved"]')).toHaveLength(6);
  });

  it('removes only the bookmark and returns from a now empty last page', async () => {
    jest
      .mocked(getSavedItems)
      .mockResolvedValueOnce({...list(note), count: 31, previous: 'first'})
      .mockResolvedValueOnce({...list(), count: 30});
    await render('/messages/saved?page=2');
    expect(getSavedItems).toHaveBeenCalledWith(30, 30, expect.any(AbortSignal));
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Remove from Saved"]')!.click());
    expect(setSaved).toHaveBeenCalledWith('direct_message', 2, false);
    expect(getSavedItems).toHaveBeenLastCalledWith(0, 30, expect.any(AbortSignal));
    expect(container).toHaveTextContent('Nothing saved yet');
  });

  it('drops a revoked group message even if the refresh fails', async () => {
    jest
      .mocked(getSavedItems)
      .mockResolvedValueOnce(
        list({...note, kind: 'room_message', other_user: null, room: {id: 7, kind: 'group', name: 'Book club'}}),
      )
      .mockRejectedValueOnce(new Error('offline'));
    await render();
    expect(container).toHaveTextContent('Book club');
    await act(async () => {
      announceRoomChange({change: 'membership', kind: 'group', room_id: 7});
    });
    expect(container).not.toHaveTextContent('Book club');
    expect(container.querySelector('[role="alert"]')).toHaveTextContent('Couldn’t load');
    await act(async () => container.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
    expect(container).toHaveTextContent('Nothing saved yet');
  });
});
