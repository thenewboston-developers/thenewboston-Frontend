import {useLayoutEffect, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigate} from 'react-router-dom';

import {createCheckersMatch} from 'api/checkers';
import {getAllUserWallets} from 'dispatchers/wallets';
import {useIsAuthenticated} from 'hooks';
import {getSelf} from 'selectors/state';
import {upsertCheckersMatch} from 'store/checkers';
import {AppDispatch} from 'types';
import {CheckersMode, CreateCheckersMatch} from 'types/checkers';

import {getErrorMessage} from './utils';

type MatchOptions = Omit<CreateCheckersMatch, 'request_id'>;

const DEFAULT_GAME: MatchOptions = {difficulty: 'normal', mode: 'computer', stake_amount: 0, time_limit_seconds: 900};

// The home shortcut and lobby use the same guest session, retry behavior and board state.
const useCreateCheckersMatch = () => {
  const [createError, setCreateError] = useState('');
  const [creatingMode, setCreatingMode] = useState<CheckersMode | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const isAuthenticated = useIsAuthenticated();
  const navigate = useNavigate();
  const request = useRef<{id: string; pending: boolean; signature: string} | null>(null);
  const self = useSelector(getSelf);

  useLayoutEffect(() => {
    setCreatingMode(null);
    setCreateError('');
    return () => {
      // Ignore a late response if the visitor went elsewhere or changed accounts.
      request.current = null;
    };
  }, [isAuthenticated, self.id]);

  const createMatch = async (options: MatchOptions = DEFAULT_GAME) => {
    const {mode, opponent_id: opponentId, stake_amount: amount} = options;
    if (request.current?.pending || (!isAuthenticated && mode !== 'computer')) return;
    if (mode === 'human' && (!opponentId || opponentId === self.id)) {
      setCreateError(opponentId ? 'Choose another member to challenge.' : 'Choose a member to challenge.');
      return;
    }
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > 1000000000) {
      setCreateError('Enter a whole-number stake from 0 to 1,000,000,000 TNB.');
      return;
    }

    setCreatingMode(mode);
    setCreateError('');
    // The server may already have created the match when a response is lost.
    const signature = JSON.stringify(options);
    const id = request.current?.signature === signature ? request.current.id : '';
    const current = {id, pending: true, signature};
    request.current = current;
    try {
      current.id ||= crypto.randomUUID();
      const match = await createCheckersMatch({...options, request_id: current.id});
      if (request.current !== current) return;
      dispatch(upsertCheckersMatch(match));
      if (amount) dispatch(getAllUserWallets()).catch(() => undefined);
      request.current = null;
      setCreatingMode(null);
      navigate(`/checkers/matches/${match.id}`);
    } catch (error) {
      if (request.current !== current) return;
      current.pending = false;
      setCreatingMode(null);
      setCreateError(getErrorMessage(error));
    }
  };

  return {createError, createMatch, creatingMode};
};

export default useCreateCheckersMatch;
