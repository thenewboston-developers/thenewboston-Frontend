import axios from 'axios';

import {GamesHub} from 'types/gamesHub';
import {gameHeaders} from 'utils/guestGames';

// A signed-out visitor's guest session, when they have one, lets the answer include their own computer games
export const getGamesHub = async (signal?: AbortSignal): Promise<GamesHub> => {
  const response = await axios.get<GamesHub>(`${process.env.REACT_APP_API_URL}/api/games/hub`, {
    ...(await gameHeaders()),
    signal,
  });
  return response.data;
};
