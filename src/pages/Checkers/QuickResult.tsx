import {useEffect, useMemo} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {CalendarPlus, CheckCircle2} from 'lucide-react';
import styled from 'styled-components';

import {PATH_AUTHENTICATION} from 'constants/paths';
import useAnalyticsExposure from 'hooks/useAnalyticsExposure';
import {CheckersMatch} from 'types/checkers';
import {captureAnalyticsEvent} from 'utils/analytics';
import {getAuthenticationPath} from 'utils/authentication';
import {captureGameSignupClick} from 'utils/gameAnalytics';

import {calendarLink, CHALLENGE_PATH, nextWeek, rememberChallenge, requestSave} from './quickPlay';
import {board} from './theme';

const Options = styled.div`
  color: ${board.mist};
  display: grid;
  font-size: 14px;
  gap: 12px;
  line-height: 1.45;

  a,
  button {
    align-items: center;
    background: none;
    border: 0;
    color: ${board.accentLight};
    cursor: pointer;
    display: inline-flex;
    font: inherit;
    font-weight: 700;
    gap: 6px;
    min-height: 36px;
    padding: 0;
    text-decoration: underline;
    text-underline-offset: 3px;

    &:focus-visible {
      outline: 2px solid ${board.gold};
      outline-offset: 3px;
    }
  }

  section {
    background: #ffffff09;
    border: 1px solid ${board.line};
    border-radius: 14px;
    padding: 12px 16px 6px;
  }

  strong {
    color: ${board.gold};
    display: block;
    margin-bottom: 3px;
  }

  div {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0 16px;
  }
`;

const QuickResult = ({match}: {match: CheckersMatch}) => {
  const challenge = useMemo(() => nextWeek(match.finished_at), [match.finished_at]);
  const hasUpcomingChallenge = challenge && challenge.getTime() > Date.now();
  const link = useMemo(() => challenge && calendarLink(challenge), [challenge]);
  const navigate = useNavigate();
  const properties = {game: 'checkers', match_id: match.id, guest: !!match.guest_mode};
  const ref = useAnalyticsExposure<HTMLDivElement>(String(match.id), () => {
    captureAnalyticsEvent('quick_result_viewed', properties);
  });

  useEffect(() => {
    if (match.guest_mode && challenge) rememberChallenge(challenge);
  }, [challenge, match.guest_mode]);

  const handleSave = (signup: boolean) => {
    const destination = signup ? PATH_AUTHENTICATION.CREATE_ACCOUNT : PATH_AUTHENTICATION.SIGN_IN;
    requestSave(match.id);
    captureAnalyticsEvent('quick_result_save_requested', {...properties, signup});
    if (signup) captureGameSignupClick('quick_play');
    navigate(getAuthenticationPath(destination, `/checkers/save/${match.id}`));
  };

  return (
    <Options ref={ref}>
      {match.guest_mode ? (
        <div>
          <button onClick={() => handleSave(true)} type="button">
            Save progress with a free account
          </button>
          <button onClick={() => handleSave(false)} type="button">
            Sign in to save
          </button>
        </div>
      ) : (
        <div role="status">
          <CheckCircle2 aria-hidden size={18} /> Saved to your Checkers history
        </div>
      )}
      <section aria-label="Checkers challenge">
        <strong>
          {hasUpcomingChallenge
            ? `Next week’s challenge · ${challenge.toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric'})}`
            : 'Your next challenge'}
        </strong>
        Win a full game against the computer.
        <div>
          <Link onClick={() => captureAnalyticsEvent('quick_challenge_clicked', properties)} to={CHALLENGE_PATH}>
            {hasUpcomingChallenge ? 'Try it now' : 'Take the challenge'}
          </Link>
          {hasUpcomingChallenge && link && (
            <a
              download="checkers-challenge.ics"
              href={link}
              onClick={() => captureAnalyticsEvent('quick_calendar_clicked', properties)}
            >
              <CalendarPlus aria-hidden size={16} /> Add to calendar
            </a>
          )}
        </div>
      </section>
    </Options>
  );
};

export default QuickResult;
