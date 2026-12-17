import axios from 'axios';

import {
  checkTribesRemoval,
  checkTribesTransfer,
  getTribesActivity,
  getTribesCatalog,
  getTribesInviteCandidates,
  getTribesMessages,
  getTribesPlot,
  getTribesPrices,
  getTribesState,
  getTribesTournaments,
  getTribesTrades,
  markTribesMessagesRead,
  performTribesAction,
  uploadTribeEmblem,
} from './tribes';

jest.mock('axios', () => ({get: jest.fn(), post: jest.fn()}));
jest.mock('utils/authentication', () => ({authorizationHeaders: () => ({headers: {Authorization: 'Bearer test'}})}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(axios.get).mockResolvedValue({data: {}});
  jest.mocked(axios.post).mockResolvedValue({data: {}});
});

test('the public catalog needs neither authentication headers nor a tournament', async () => {
  const {signal} = new AbortController();
  const catalog = {buildings: {}, defenses: {}, land: {}, recipes: {}, units: {}};
  jest.mocked(axios.get).mockResolvedValueOnce({data: catalog});
  expect(await getTribesCatalog(signal)).toEqual(catalog);
  expect(axios.get).toHaveBeenCalledWith(expect.stringMatching(/\/tribes\/catalog$/), {signal});
});

test.each(['recipes', 'buildings', 'units', 'defenses'])('the guide can retry a catalog missing %s', async (key) => {
  const catalog = {buildings: {}, defenses: {}, recipes: {}, units: {}, [key]: undefined};
  jest.mocked(axios.get).mockResolvedValueOnce({data: catalog, status: 200});
  await expect(getTribesCatalog()).rejects.toThrow('Invalid Tribes catalog');
});

test('game reads and private pagination always carry the selected tournament ID', async () => {
  const {signal} = new AbortController();
  await getTribesState(8, signal);
  expect(axios.get).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tribes\/state$/),
    expect.objectContaining({params: {tournament_id: 8}, signal}),
  );
  await getTribesActivity(9, 42, signal);
  expect(axios.get).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tribes\/activity$/),
    expect.objectContaining({params: {tournament_id: 9, before: 42}, signal}),
  );
  await getTribesMessages(10, 23, signal);
  expect(axios.get).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tribes\/messages$/),
    expect.objectContaining({params: {tournament_id: 10, before: 23}, signal}),
  );
});

test('the public trade log is read without signing in, from the newest trade or before a given one', async () => {
  const {signal} = new AbortController();
  const page = {count: 0, next_before: null, results: [], volume: 0};
  jest.mocked(axios.get).mockResolvedValueOnce({data: page});
  expect(await getTribesTrades(4, undefined, signal)).toEqual(page);
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/tribes\/trades$/), {
    params: {tournament_id: 4},
    signal,
  });
  await getTribesTrades(4, 120);
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/tribes\/trades$/), {
    params: {before: 120, tournament_id: 4},
    signal: undefined,
  });
});

test('the public price board is read without signing in', async () => {
  const {signal} = new AbortController();
  const board = {as_of: '2026-12-10T12:00:00Z', interval: 3600, items: []};
  jest.mocked(axios.get).mockResolvedValueOnce({data: board});
  expect(await getTribesPrices(4, signal)).toEqual(board);
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/tribes\/prices$/), {
    params: {tournament_id: 4},
    signal,
  });
});

test('a search for someone to invite names the tournament and what was typed', async () => {
  const {signal} = new AbortController();
  const found = [{avatar: null, eligible: true, id: 7, reason: null, username: 'newton'}];
  jest.mocked(axios.get).mockResolvedValueOnce({data: found});
  expect(await getTribesInviteCandidates(8, 'new', signal)).toEqual(found);
  expect(axios.get).toHaveBeenCalledWith(expect.stringMatching(/\/tribes\/invite-candidates$/), {
    headers: {Authorization: 'Bearer test'},
    params: {q: 'new', tournament_id: 8},
    signal,
  });
});

test('discovery is independent of any selected world and supports pagination', async () => {
  await getTribesTournaments(undefined, 100);
  expect(axios.get).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tribes\/tournaments$/),
    expect.objectContaining({params: {before: 100}}),
  );
});

test('plot detail uses the plot path and tournament query with authentication', async () => {
  const {signal} = new AbortController();
  const detail = {plot: {id: 42}, tile_size: 16, tiles: [], buildings: []};
  jest.mocked(axios.get).mockResolvedValueOnce({data: detail});
  expect(await getTribesPlot(8, 42, signal)).toEqual(detail);
  expect(axios.get).toHaveBeenCalledWith(expect.stringMatching(/\/tribes\/plots\/42$/), {
    headers: {Authorization: 'Bearer test'},
    params: {tournament_id: 8},
    signal,
  });
});

test('an action and emblem upload retain explicit tournament scope', async () => {
  const payload = {action: 'treasury_deposit', amount: 15, tournament_id: 12, request_id: 'receipt'};
  await performTribesAction(payload);
  expect(axios.post).toHaveBeenLastCalledWith(expect.stringMatching(/\/tribes\/actions$/), payload, expect.any(Object));
  const image = new File(['image'], 'tribe.png', {type: 'image/png'});
  await uploadTribeEmblem(14, image);
  const form = jest.mocked(axios.post).mock.calls[1][1] as FormData;
  expect(Array.from(form.keys()).sort()).toEqual(['image', 'tournament_id']);
  expect(form.get('tournament_id')).toBe('14');
  expect(form.get('image')).toBe(image);
});

test('a transfer check posts the transfer fields with authentication and can be cancelled', async () => {
  const {signal} = new AbortController();
  const answer = {
    ok: false,
    full: true,
    detail: 'The receiving pack, warehouse or food store has no room for these goods.',
  };
  const payload = {
    destination: 'tribe',
    item: 'timber',
    quantity: 6,
    recipient_tribe_id: 2,
    source: 'personal',
    tournament_id: 12,
  };
  jest.mocked(axios.post).mockResolvedValueOnce({data: answer});
  expect(await checkTribesTransfer(payload, signal)).toEqual(answer);
  expect(axios.post).toHaveBeenCalledWith(expect.stringMatching(/\/tribes\/transfers\/check$/), payload, {
    headers: {Authorization: 'Bearer test'},
    signal,
  });
});

test('a removal check names the tournament and the member with authentication and can be cancelled', async () => {
  const {signal} = new AbortController();
  const answer = {ok: false, detail: 'Members cannot be removed while voting is open.'};
  jest.mocked(axios.post).mockResolvedValueOnce({data: answer});
  expect(await checkTribesRemoval(12, 7, signal)).toEqual(answer);
  expect(axios.post).toHaveBeenCalledWith(
    expect.stringMatching(/\/tribes\/removals\/check$/),
    {tournament_id: 12, user_id: 7},
    {headers: {Authorization: 'Bearer test'}, signal},
  );
});

test('opens and paginates one private tribe conversation with authentication', async () => {
  const {signal} = new AbortController();
  const page = {results: [{id: 41}], next_before: 41};
  jest.mocked(axios.get).mockResolvedValue({data: page});
  expect(await getTribesMessages(8, undefined, signal, 3)).toEqual(page);
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/tribes\/messages$/), {
    headers: {Authorization: 'Bearer test'},
    params: {tournament_id: 8, tribe_id: 3, before: undefined},
    signal,
  });
  await getTribesMessages(8, 41, signal, 3);
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/tribes\/messages$/), {
    headers: {Authorization: 'Bearer test'},
    params: {tournament_id: 8, tribe_id: 3, before: 41},
    signal,
  });
});

test('acknowledges only the specified incoming message and returns updated unread counts', async () => {
  const result = {diplomacy_unread: [{tribe_id: 4, unread_count: 2, latest_message_id: 52}]};
  jest.mocked(axios.post).mockResolvedValue({data: result});
  expect(await markTribesMessagesRead(8, 3, 41)).toEqual(result);
  expect(axios.post).toHaveBeenCalledWith(
    expect.stringMatching(/\/tribes\/messages\/read$/),
    {tournament_id: 8, tribe_id: 3, message_id: 41},
    {headers: {Authorization: 'Bearer test'}},
  );
});
