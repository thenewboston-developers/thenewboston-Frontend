import axios from 'axios';

import {UserGaming} from 'types';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/user`;

// What a member has played: their Tribes record, their board games and the casino games they have tried
export const getUserGaming = async (id: number, signal?: AbortSignal): Promise<UserGaming> => {
  const response = await axios.get<UserGaming>(`${BASE_URL}/${id}/games`, {...authorizationHeaders(), signal});
  return response.data;
};
