import {Link} from 'react-router-dom';
import {ArrowLeft, LogIn} from 'lucide-react';

import {Tribe, TribesState} from 'types/tribes';

import {day} from '../common';
import * as S from '../Styles';

import AnimatedNumber from './AnimatedNumber';
import Flag from './Flag';

const pad = (value: number) => String(value).padStart(2, '0');

// The time left, short enough for one line. Seconds only tick during the last day, when they start to matter.
export const remaining = (milliseconds: number) => {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days) return `${days}d ${pad(hours)}h ${pad(minutes)}m`;
  if (hours) return `${hours}h ${pad(minutes)}m ${pad(total % 60)}s`;
  return `${minutes}m ${pad(total % 60)}s`;
};

interface MastheadProps {
  now: number;
  signInPath?: string;
  state: TribesState | null;
  statusLine: string;
  title: string;
  tribe?: Tribe;
}

// The header of every section but the overview. It keeps what a player checks all day (their country, the
// tournament, the time left, their wallet and the treasury) in one line, so the section itself starts near the top of
// the screen. The overview keeps the tall landscape.
const Masthead = ({now, signInPath, state, statusLine, title, tribe}: MastheadProps) => {
  const status = state?.tournament.status;
  const target = state ? new Date(status === 'upcoming' ? state.tournament.starts_at : state.tournament.ends_at) : null;
  const left = target ? target.getTime() - now : 0;

  let timerLabel = 'Final battle in';
  let timerValue = remaining(left);
  if (status === 'upcoming') timerLabel = 'Starts in';
  if (status === 'active' && left <= 0) {
    timerLabel = 'Final battle';
    timerValue = 'Under way';
  }
  if (state && status === 'finished') {
    timerLabel = 'Final battle fought';
    timerValue = day(state.tournament.ends_at);
  }

  return (
    <S.Masthead>
      <S.MastheadIdentity>
        <S.MastheadBack aria-label="All tournaments" title="All tournaments" to="/tribes">
          <ArrowLeft size={18} />
        </S.MastheadBack>
        {tribe && <Flag code={tribe.country_code} decorative name={tribe.name} size={42} />}
        <div>
          <S.MastheadTitle>{title || <span className="sr-only">Tribes</span>}</S.MastheadTitle>
          <S.MastheadNote>
            {state ? `${tribe ? state.tournament.title : 'Tribes'} · ${statusLine}` : statusLine}
          </S.MastheadNote>
        </div>
      </S.MastheadIdentity>
      {state && (
        <S.MastheadStats>
          <S.MastheadStat aria-label={`${timerLabel}: ${timerValue}`} role="timer">
            <span>{timerLabel}</span>
            <strong>{timerValue}</strong>
          </S.MastheadStat>
          {!tribe && (
            <S.MastheadStat>
              <span>Countries</span>
              <strong>
                <AnimatedNumber value={state.tribes.length} />
              </strong>
            </S.MastheadStat>
          )}
          {state.viewer && (
            <S.MastheadStat>
              <span>Wallet</span>
              <strong>
                <AnimatedNumber value={state.viewer.wallet_balance ?? 0} /> <small>TNB</small>
              </strong>
            </S.MastheadStat>
          )}
          {tribe && (
            <S.MastheadStat>
              <span>Treasury</span>
              <strong>
                <AnimatedNumber value={tribe.treasury ?? 0} /> <small>TNB</small>
              </strong>
            </S.MastheadStat>
          )}
          {signInPath && (
            <S.Button $size="small" $variant="accent" as={Link} to={signInPath}>
              <LogIn size={15} /> Sign in to play
            </S.Button>
          )}
        </S.MastheadStats>
      )}
    </S.Masthead>
  );
};

export default Masthead;
