import {useEffect, useState} from 'react';
import {Navigate, useNavigate, useParams} from 'react-router-dom';
import axios from 'axios';

import {saveCheckersResult} from 'api/checkers';
import {useIsAuthenticated} from 'hooks';
import {captureAnalyticsEvent} from 'utils/analytics';

import {clearSaveRequest, hasRequestedSave} from './quickPlay';
import * as S from './Styles';

const SaveResult = () => {
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<'unavailable' | 'retry' | null>(null);
  const {matchId} = useParams();
  const id = Number(matchId);
  const isAuthenticated = useIsAuthenticated();
  const navigate = useNavigate();
  const requested = Number.isSafeInteger(id) && id > 0 && hasRequestedSave(id);

  useEffect(() => {
    if (!requested || !isAuthenticated) return undefined;
    let active = true;
    // The API is idempotent on retry, including a lost response after the account save committed.
    const save = async () => {
      try {
        const saved = await saveCheckersResult(id);
        if (!active) return;
        if (!saved) {
          setError('unavailable');
          return;
        }
        clearSaveRequest();
        captureAnalyticsEvent('quick_result_saved', {game: 'checkers', match_id: id});
        navigate(`/checkers/matches/${id}`, {replace: true});
      } catch (reason) {
        if (active) setError(axios.isAxiosError(reason) && reason.response?.status === 404 ? 'unavailable' : 'retry');
      }
    };
    save();
    return () => {
      active = false;
    };
  }, [attempt, id, isAuthenticated, navigate, requested]);

  if (!isAuthenticated) return <Navigate replace to="/checkers/home" />;
  if (!requested || error === 'unavailable') {
    return (
      <S.Container>
        <S.TitleSmall>This guest result is unavailable</S.TitleSmall>
        <S.Detail>
          Open the result in the browser where you played and choose save again while your guest session is active.
        </S.Detail>
        <S.TextLink to="/checkers/home">Back to Checkers</S.TextLink>
      </S.Container>
    );
  }
  if (!error) return <S.Status role="status">Saving your result…</S.Status>;
  return (
    <S.Container>
      <S.Error role="alert">We couldn’t save your result. Please try again.</S.Error>
      <S.Actions>
        <S.Button
          onClick={() => {
            setError(null);
            setAttempt((value) => value + 1);
          }}
          type="button"
        >
          Try again
        </S.Button>
        <S.TextLink to="/checkers/home">Back to Checkers</S.TextLink>
      </S.Actions>
    </S.Container>
  );
};

export default SaveResult;
