import axios from 'axios';

import {
  StartrailBoard,
  StartrailLeaderboard,
  StartrailRewardClaim,
  StartrailRewardReceipt,
  StartrailScore,
  StartrailSubmission,
} from 'types/startrail';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/startrail`;

const isRewardReceipt = (value: unknown): value is StartrailRewardReceipt => {
  if (!value || typeof value !== 'object') return false;
  const receipt = value as StartrailRewardReceipt;
  return (
    ['paid', 'fund_empty', 'not_eligible', 'retry'].includes(receipt.status) &&
    receipt.currency === 'TNB' &&
    Number.isSafeInteger(receipt.amount) &&
    receipt.amount >= 0 &&
    typeof receipt.already_claimed === 'boolean' &&
    (receipt.status === 'paid' ? receipt.amount > 0 : receipt.amount === 0 && !receipt.already_claimed)
  );
};

const isScore = (value: unknown): value is StartrailScore => {
  if (!value || typeof value !== 'object') return false;
  const score = value as StartrailScore;
  return (
    Number.isInteger(score.stars) &&
    score.stars >= 0 &&
    score.stars <= 8 &&
    Number.isInteger(score.moves) &&
    score.moves >= 1 &&
    score.moves <= 18
  );
};

const isLeaderboard = (value: unknown, date: string): value is StartrailLeaderboard => {
  if (!value || typeof value !== 'object') return false;
  const board = value as StartrailLeaderboard;
  return (
    board.date === date &&
    board.rules_version === 1 &&
    (board.personal_best === null || isScore(board.personal_best)) &&
    Array.isArray(board.entries) &&
    board.entries.length <= 20 &&
    board.entries.every(
      (entry) =>
        isScore(entry) &&
        Number.isInteger(entry.rank) &&
        entry.rank >= 1 &&
        entry.rank <= 20 &&
        entry.user &&
        Number.isInteger(entry.user.id) &&
        entry.user.id > 0 &&
        typeof entry.user.username === 'string' &&
        entry.user.username.length <= 150,
    )
  );
};

const isSubmission = (value: unknown): value is StartrailSubmission => {
  if (!value || typeof value !== 'object') return false;
  const submission = value as StartrailSubmission;
  return (
    typeof submission.improved === 'boolean' &&
    isScore(submission.result) &&
    isScore(submission.personal_best) &&
    (submission.reward === undefined || isRewardReceipt(submission.reward)) &&
    (submission.personal_best.stars > submission.result.stars ||
      (submission.personal_best.stars === submission.result.stars &&
        submission.personal_best.moves <= submission.result.moves))
  );
};

export const claimStartrailReward = async (date: string, signal?: AbortSignal): Promise<StartrailRewardClaim> => {
  const response = await axios.post<StartrailRewardClaim>(
    `${BASE_URL}/reward`,
    {date},
    {...authorizationHeaders(), signal},
  );
  const claim = response.data;
  if (!claim || !isRewardReceipt(claim.reward) || (claim.personal_best !== null && !isScore(claim.personal_best)))
    throw new Error('Invalid Startrail reward receipt');
  return claim;
};

export const getStartrailBoard = async (
  params: {date?: string; seed?: number} = {},
  signal?: AbortSignal,
): Promise<StartrailBoard> => {
  const response = await axios.get<StartrailBoard>(`${BASE_URL}/board`, {
    ...authorizationHeaders(),
    params,
    signal,
  });
  return response.data;
};

export const getStartrailLeaderboard = async (date: string, signal?: AbortSignal): Promise<StartrailLeaderboard> => {
  const response = await axios.get<StartrailLeaderboard>(`${BASE_URL}/leaderboard`, {
    ...authorizationHeaders(),
    params: {date},
    signal,
  });
  if (!isLeaderboard(response.data, date)) throw new Error('Invalid Startrail leaderboard');
  return response.data;
};

export const submitStartrailResult = async (
  board: StartrailBoard,
  path: number[],
  signal?: AbortSignal,
): Promise<StartrailSubmission> => {
  const response = await axios.post<StartrailSubmission>(
    `${BASE_URL}/results`,
    {date: board.date, path, rules_version: board.rules_version},
    {...authorizationHeaders(), signal},
  );
  if (!isSubmission(response.data)) throw new Error('Invalid Startrail result');
  return response.data;
};
