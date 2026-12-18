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
let mockToken: string | null;
jest.mock('utils/authentication', () => ({
  authorizationHeaders: () => ({headers: mockToken ? {Authorization: `Bearer ${mockToken}`} : {}}),
}));

beforeEach(() => {
  mockToken = 'test';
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
    expect.objectContaining({params: {map_version: 'initial', tournament_id: 8}, signal}),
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

test('a legacy state response passes through without caching its private plots', async () => {
  const state = {tournament: {id: 11}, plots: [{id: 4, gathering: {iron: {estimated_hour_yield: 5}}}]};
  jest.mocked(axios.get).mockResolvedValue({data: state});
  expect(await getTribesState(11)).toBe(state);
  await getTribesState(11);
  expect(axios.get).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tribes\/state$/),
    expect.objectContaining({params: {map_version: 'initial', tournament_id: 11}}),
  );
});

test('only current gathering options are shown after logout, account change and loss of membership', async () => {
  const world = {map_version: 'v1', tournament: {id: 12}};
  const plots = [{id: 8}, {id: 2}];
  const iron = {iron: {estimated_hour_yield: 5}};
  const wheat = {wheat: {estimated_hour_yield: 8}};
  jest
    .mocked(axios.get)
    .mockResolvedValueOnce({data: {...world, plots, gathering: {2: iron}, viewer: {id: 1}}})
    .mockResolvedValueOnce({data: {...world, gathering: {}, viewer: null}})
    .mockResolvedValueOnce({data: {...world, gathering: {8: wheat}, viewer: {id: 2}}})
    .mockResolvedValueOnce({data: {...world, gathering: {}, viewer: {id: 2}}});

  const first = await getTribesState(12);
  expect(first.plots).toEqual([{id: 8}, {id: 2, gathering: iron}]);
  expect(plots).toEqual([{id: 8}, {id: 2}]);
  mockToken = null;
  const guest = await getTribesState(12);
  expect(axios.get).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tribes\/state$/),
    expect.objectContaining({headers: {}, params: {map_version: 'v1', tournament_id: 12}}),
  );
  expect(guest).toEqual({tournament: {id: 12}, plots, viewer: null});
  mockToken = 'another';
  const next = await getTribesState(12);
  expect(axios.get).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/tribes\/state$/),
    expect.objectContaining({
      headers: {Authorization: 'Bearer another'},
      params: {map_version: 'v1', tournament_id: 12},
    }),
  );
  expect(next.plots).toEqual([{id: 8, gathering: wheat}, {id: 2}]);
  expect((await getTribesState(12)).plots).toEqual([{id: 8}, {id: 2}]);
  expect(first.plots).toEqual([{id: 8}, {id: 2, gathering: iron}]);
});

test('overlapping reads use the map each requested, even after an update or tournament switch', async () => {
  const world = {gathering: {}, map_version: 'v1', tournament: {id: 13}};
  const get = jest.mocked(axios.get);
  get.mockResolvedValueOnce({data: {...world, plots: [{id: 3}]}});
  await getTribesState(13);
  let finish!: () => void;
  get.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = () => resolve({data: world});
    }),
  );
  const slow = getTribesState(13);
  get.mockResolvedValueOnce({data: {...world, plots: [{id: 6}], map_version: 'v2'}});
  expect((await getTribesState(13)).plots).toEqual([{id: 6}]);
  get.mockResolvedValueOnce({data: {...world, plots: [{id: 9}], tournament: {id: 14}}});
  await getTribesState(14);
  expect(get.mock.calls[3][1]?.params).toEqual({map_version: 'initial', tournament_id: 14});
  finish();
  expect((await slow).plots).toEqual([{id: 3}]);
  get.mockResolvedValueOnce({data: {...world, tournament: {id: 14}}});
  expect((await getTribesState(14)).plots).toEqual([{id: 9}]);
  get.mockResolvedValueOnce({data: world});
  await expect(getTribesState(13)).rejects.toThrow('Invalid Tribes map');
  expect(get.mock.calls[5][1]?.params).toEqual({map_version: 'initial', tournament_id: 13});
});

test('a late full response does not evict the latest map version', async () => {
  const world = {gathering: {}, map_version: 'new', tournament: {id: 16}};
  const get = jest.mocked(axios.get);
  let finish!: () => void;
  get.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = () => resolve({data: {...world, map_version: 'old', plots: [{id: 1}]}});
    }),
  );
  const slow = getTribesState(16);
  get.mockResolvedValueOnce({data: {...world, plots: [{id: 2}]}});
  await getTribesState(16);
  finish();
  expect((await slow).plots).toEqual([{id: 1}]);
  get.mockResolvedValueOnce({data: world});
  expect((await getTribesState(16)).plots).toEqual([{id: 2}]);
  expect(get.mock.calls[2][1]?.params).toEqual({map_version: 'new', tournament_id: 16});
});

test('never reuses a map with the wrong version or stores plots with private fields', async () => {
  const world = {gathering: {}, map_version: 'v1', tournament: {id: 15}};
  jest
    .mocked(axios.get)
    .mockResolvedValueOnce({data: {...world, plots: [{id: 5}]}})
    .mockResolvedValueOnce({data: {...world, map_version: 'v2'}})
    .mockResolvedValueOnce({
      data: {...world, map_version: 'v2', plots: [{id: 5, gathering: {iron: {estimated_hour_yield: 9}}}]},
    })
    .mockResolvedValueOnce({data: world});
  await getTribesState(15);
  await expect(getTribesState(15)).rejects.toThrow('Invalid Tribes map');
  await expect(getTribesState(15)).rejects.toThrow('Invalid Tribes map');
  expect((await getTribesState(15)).plots).toEqual([{id: 5}]);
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
