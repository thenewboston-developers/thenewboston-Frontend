import axios from 'axios';

import {
  TribesActionData,
  TribesAttackForecast,
  TribesCareer,
  TribesChatUnread,
  TribesDiplomacyUnread,
  TribesInviteCandidate,
  TribesLeaderboard,
  TribesLeaderboardPeriod,
  TribesLeaderboardSort,
  TribesMessageImage,
  TribesPlot,
  TribesPlotDetail,
  TribesPriceBoard,
  TribesRemovalCheck,
  TribesState,
  TribesTournament,
  TribesTradesPage,
  TribesTransferCheck,
} from 'types/tribes';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/tribes`;

export const getTribesCatalog = async (signal?: AbortSignal): Promise<TribesState['catalog']> => {
  const {data} = await axios.get<TribesState['catalog']>(`${BASE_URL}/catalog`, {signal});
  const tables = [data?.recipes, data?.buildings, data?.units, data?.defenses];
  if (tables.some((table) => !table || typeof table !== 'object' || Array.isArray(table))) {
    throw new Error('Invalid Tribes catalog');
  }
  return data;
};

export const getTribesTournaments = async (signal?: AbortSignal, before?: number): Promise<TribesTournament[]> => {
  const response = await axios.get(`${BASE_URL}/tournaments`, {
    ...authorizationHeaders(),
    params: before ? {before} : {},
    signal,
  });
  return response.data;
};

// A player's career in Tribes. Anyone may read anyone's; without an id it is the signed-in player's own.
export const getTribesCareer = async (userId?: number, signal?: AbortSignal): Promise<TribesCareer> => {
  const response = await axios.get<TribesCareer>(`${BASE_URL}/career`, {
    ...authorizationHeaders(),
    params: userId === undefined ? {} : {user_id: userId},
    signal,
  });
  return response.data;
};

// The players of Tribes ranked by one figure of their careers. Anyone may read it; a signed-in reader also gets their
// own row.
export const getTribesLeaderboard = async (
  query: {limit?: number; period?: TribesLeaderboardPeriod; sort?: TribesLeaderboardSort} = {},
  signal?: AbortSignal,
): Promise<TribesLeaderboard> => {
  const response = await axios.get<TribesLeaderboard>(`${BASE_URL}/leaderboard`, {
    ...authorizationHeaders(),
    params: query,
    signal,
  });
  return response.data;
};

// Only the public map is reusable. A player's gathering options always travel with the new state.
type PublicPlot = Omit<TribesPlot, 'gathering'>;
type MapResponse = Omit<TribesState, 'plots'> & {
  gathering: Record<number, TribesPlot['gathering']>;
  map_version: string;
  plots?: PublicPlot[];
};

let publicMap: {plots: PublicPlot[]; tournamentId: number; version: string} | undefined;
let latestRead = 0;

export const getTribesState = async (tournamentId: number, signal?: AbortSignal): Promise<TribesState> => {
  // A later request can replace the map before this response arrives. Keep the one we advertised.
  const cached = publicMap?.tournamentId === tournamentId ? publicMap : undefined;
  latestRead += 1;
  const read = latestRead;
  const {data} = await axios.get<TribesState | MapResponse>(`${BASE_URL}/state`, {
    ...authorizationHeaders(),
    params: {map_version: cached?.version ?? 'initial', tournament_id: tournamentId},
    signal,
  });
  if (!('map_version' in data)) return data;

  const {gathering, map_version: version, plots, ...state} = data;
  const map = plots ?? (cached?.version === version ? cached.plots : undefined);
  if (
    !Array.isArray(map) ||
    !gathering ||
    !version ||
    state.tournament.id !== tournamentId ||
    plots?.some((plot) => 'gathering' in plot)
  ) {
    throw new Error('Invalid Tribes map');
  }
  if (plots && read === latestRead && !signal?.aborted) publicMap = {plots, tournamentId, version};
  return {
    ...state,
    plots: map.map((plot) => {
      const options = gathering[plot.id];
      return options ? {...plot, gathering: options} : {...plot};
    }),
  };
};

export const performTribesAction = async (payload: TribesActionData): Promise<TribesState> => {
  const response = await axios.post(`${BASE_URL}/actions`, payload, authorizationHeaders());
  return response.data;
};

// Asks whether a transfer_items action would go through now. Nothing moves.
export const checkTribesTransfer = async (
  payload: TribesActionData,
  signal?: AbortSignal,
): Promise<TribesTransferCheck> => {
  const response = await axios.post(`${BASE_URL}/transfers/check`, payload, {...authorizationHeaders(), signal});
  return response.data;
};

// Asks what a remove_member action would stop, give back and destroy now. Nothing changes.
export const checkTribesRemoval = async (
  tournamentId: number,
  userId: number,
  signal?: AbortSignal,
): Promise<TribesRemovalCheck> => {
  const response = await axios.post(
    `${BASE_URL}/removals/check`,
    {tournament_id: tournamentId, user_id: userId},
    {...authorizationHeaders(), signal},
  );
  return response.data;
};

// Players whose username matches what a leader typed, each marked with whether they can be invited now
export const getTribesInviteCandidates = async (
  tournamentId: number,
  query: string,
  signal?: AbortSignal,
): Promise<TribesInviteCandidate[]> => {
  const response = await axios.get(`${BASE_URL}/invite-candidates`, {
    ...authorizationHeaders(),
    params: {q: query, tournament_id: tournamentId},
    signal,
  });
  return response.data;
};

// The picture becomes the emblem of the tribe the signed-in player leads in that tournament
export const uploadTribeEmblem = async (tournamentId: number, image: File): Promise<TribesState> => {
  const data = new FormData();
  data.append('tournament_id', String(tournamentId));
  data.append('image', image);
  const response = await axios.post(`${BASE_URL}/emblem`, data, authorizationHeaders());
  return response.data;
};

// A picture travels on its own request before the message that shows it. The message then lists the answered id.
export const uploadTribesMessageImage = async (
  tournamentId: number,
  image: File,
  signal?: AbortSignal,
): Promise<TribesMessageImage> => {
  const data = new FormData();
  data.append('tournament_id', String(tournamentId));
  data.append('image', image);
  const response = await axios.post(`${BASE_URL}/message-images`, data, {...authorizationHeaders(), signal});
  return response.data;
};

export const getTribesActivity = async (
  tournamentId: number,
  before: number,
  signal?: AbortSignal,
): Promise<{results: TribesState['activity']; next_before: number | null}> => {
  const response = await axios.get(`${BASE_URL}/activity`, {
    ...authorizationHeaders(),
    params: {tournament_id: tournamentId, before},
    signal,
  });
  return response.data;
};

// The public log of a tournament's market, newest trade first. Anyone may read it, signed in or not.
export const getTribesTrades = async (
  tournamentId: number,
  before?: number,
  signal?: AbortSignal,
): Promise<TribesTradesPage> => {
  const response = await axios.get(`${BASE_URL}/trades`, {
    params: {tournament_id: tournamentId, ...(before === undefined ? {} : {before})},
    signal,
  });
  return response.data;
};

// What every good on a tournament's market last sold for, with its price history. Anyone may read it.
export const getTribesPrices = async (tournamentId: number, signal?: AbortSignal): Promise<TribesPriceBoard> => {
  const response = await axios.get(`${BASE_URL}/prices`, {params: {tournament_id: tournamentId}, signal});
  return response.data;
};

export const getTribesMessages = async (
  tournamentId: number,
  before?: number,
  signal?: AbortSignal,
  tribeId?: number,
): Promise<{results: TribesState['messages']; next_before: number | null}> => {
  const response = await axios.get(`${BASE_URL}/messages`, {
    ...authorizationHeaders(),
    params: {tournament_id: tournamentId, before, ...(tribeId === undefined ? {} : {tribe_id: tribeId})},
    signal,
  });
  return response.data;
};

export const markTribesMessagesRead = async (
  tournamentId: number,
  tribeId: number,
  messageId: number,
): Promise<{chat_unread?: TribesChatUnread | null; diplomacy_unread: TribesDiplomacyUnread[]}> => {
  const response = await axios.post(
    `${BASE_URL}/messages/read`,
    {tournament_id: tournamentId, tribe_id: tribeId, message_id: messageId},
    authorizationHeaders(),
  );
  return response.data;
};

export const getTribesPlot = async (
  tournamentId: number,
  plotId: number,
  signal?: AbortSignal,
): Promise<TribesPlotDetail> => {
  const response = await axios.get(`${BASE_URL}/plots/${plotId}`, {
    ...authorizationHeaders(),
    params: {tournament_id: tournamentId},
    signal,
  });
  return response.data;
};

// A live forecast; this never launches an attack or spends ammunition.
export const checkTribesAttack = async (
  tournamentId: number,
  targetId: number,
  unitIds: number[],
  signal?: AbortSignal,
): Promise<TribesAttackForecast> => {
  const response = await axios.post(
    `${BASE_URL}/attacks/check`,
    {tournament_id: tournamentId, target_id: targetId, unit_ids: unitIds},
    {...authorizationHeaders(), signal},
  );
  return response.data;
};
