import {useEffect, useState} from 'react';
import {useSelector} from 'react-redux';
import {Link} from 'react-router-dom';
import {ArrowLeft, ArrowRight, BookOpen, Check, Clock, LogIn, RefreshCw, Users} from 'lucide-react';

import worldsCollideCover from 'assets/tribes-tournaments/worlds-collide.webp';
import {PATH_AUTHENTICATION} from 'constants/paths';
import {getSelf} from 'selectors/state';
import {TribesTournament} from 'types/tribes';
import {analyticsArea} from 'utils/analyticsAttributes';
import {getAuthenticationPath} from 'utils/authentication';

import HeroScene from './art/HeroScene';
import EmptyState from './components/EmptyState';
import {plural, time} from './common';
import * as S from './DiscoveryStyles';
import {calendarDay, runLength, timing} from './schedule';
import TournamentCover from './TournamentCover';
import {useTournaments} from './useTournaments';

const GROUPS: {status: TribesTournament['status']; title: string; label: string}[] = [
  {status: 'upcoming', title: 'Upcoming tournaments', label: 'Upcoming'},
  {status: 'active', title: 'Active tournaments', label: 'Active'},
  {status: 'finished', title: 'Finished tournaments', label: 'Finished'},
];

// How often the time left on each card is worked out again
const TICK = 10000;

const capacity = (tournament: TribesTournament) => {
  if (tournament.status === 'finished') return 'Completed';
  if (tournament.status === 'active') return 'Open to new citizens';
  if (tournament.player_count >= tournament.max_players) return 'Full';
  return `${plural(tournament.max_players - tournament.player_count, 'place')} available`;
};

const Tournaments = () => {
  const [now, setNow] = useState(Date.now);
  const self = useSelector(getSelf);
  const {error, loading, loadingMore, loadMore, more, refresh, tournaments} = useTournaments(self.id);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), TICK);
    return () => window.clearInterval(timer);
  }, []);

  const renderAction = (entry: TribesTournament) => {
    let text = entry.is_participant ? 'Enter tournament' : 'View tournament';
    if (entry.status === 'finished') text = 'View results';
    return (
      <S.Button
        $block
        $secondary={!entry.is_participant || entry.status === 'finished'}
        as={Link}
        to={`/tribes/tournaments/${entry.id}/home`}
      >
        {text} <ArrowRight size={16} />
      </S.Button>
    );
  };

  // The two dates share one row and one set of columns, so a day always sits above its time and the start lines up
  // with the end
  const renderSchedule = (entry: TribesTournament) => (
    <S.Schedule>
      <S.ScheduleDay>
        <span>Starts</span>
        <time dateTime={entry.starts_at}>
          <strong>{calendarDay(entry.starts_at, now)}</strong>
          <small>{time(entry.starts_at)}</small>
        </time>
      </S.ScheduleDay>
      <S.ScheduleSpan>
        <ArrowRight aria-hidden size={15} />
        <small>{runLength(entry.starts_at, entry.ends_at)}</small>
      </S.ScheduleSpan>
      <S.ScheduleDay>
        <span>Ends</span>
        <time dateTime={entry.ends_at}>
          <strong>{calendarDay(entry.ends_at, now)}</strong>
          <small>{time(entry.ends_at)}</small>
        </time>
      </S.ScheduleDay>
    </S.Schedule>
  );

  const renderTournament = (entry: TribesTournament, label: string) => (
    <S.TournamentCard $flush as="article" key={entry.id}>
      <S.CoverFrame>
        <S.CoverLink aria-label={`View ${entry.title}`} to={`/tribes/tournaments/${entry.id}/home`}>
          <TournamentCover
            src={entry.id === 4 && entry.title === 'Worlds Collide' ? worldsCollideCover : entry.cover_image}
          />
        </S.CoverLink>
        <S.CoverBadges>
          <S.CoverPill>
            <S.CoverDot $status={entry.status} />
            {label}
          </S.CoverPill>
          {entry.is_participant && (
            <S.CoverPill $bright>
              <Check aria-hidden size={12} strokeWidth={3} /> You are enrolled
            </S.CoverPill>
          )}
        </S.CoverBadges>
        <S.CoverTiming>
          <Clock aria-hidden size={13} />
          {timing(entry, now)}
        </S.CoverTiming>
      </S.CoverFrame>
      <S.TournamentDetails>
        <h3>{entry.title}</h3>
        {renderSchedule(entry)}
        <S.Capacity>
          <div>
            <strong>
              {entry.player_count} / {entry.max_players} players
            </strong>
            <span>{capacity(entry)}</span>
          </div>
          <S.CapacityTrack aria-hidden>
            <S.CapacityFill
              $full={entry.player_count >= entry.max_players}
              $quiet={entry.status === 'finished'}
              style={{width: `${Math.min(100, (entry.player_count / Math.max(1, entry.max_players)) * 100)}%`}}
            />
          </S.CapacityTrack>
        </S.Capacity>
        {renderAction(entry)}
      </S.TournamentDetails>
    </S.TournamentCard>
  );

  return (
    <S.Container {...analyticsArea('tribes')}>
      <S.Content>
        <S.Hero>
          <HeroScene phase="upcoming" />
          <S.HeroScrim $landscape />
          <S.HeroBody>
            <S.HeroTop>
              <S.HeroLink to="/games">
                <ArrowLeft size={16} /> All games
              </S.HeroLink>
              <S.HeroBadge>Multiplayer strategy tournaments</S.HeroBadge>
            </S.HeroTop>
            <S.HeroCopy>
              <S.HeroStatus>A world built together</S.HeroStatus>
              <S.HeroTitle>Tribes</S.HeroTitle>
              <S.HeroTagline>
                Build an economy, research new technology and compete for the highest score before time runs out.
              </S.HeroTagline>
              <S.Actions style={{marginTop: 20}}>
                <S.Button $size="large" $variant="accent" as={Link} to="/tribes/guide">
                  <BookOpen size={18} /> How to play
                </S.Button>
                {!self.id && (
                  <>
                    <S.HeroLink to={getAuthenticationPath(PATH_AUTHENTICATION.CREATE_ACCOUNT, '/tribes')}>
                      Create account <ArrowRight size={18} />
                    </S.HeroLink>
                    <S.HeroLink to={getAuthenticationPath(PATH_AUTHENTICATION.SIGN_IN, '/tribes')}>
                      <LogIn size={18} /> Sign in
                    </S.HeroLink>
                  </>
                )}
              </S.Actions>
            </S.HeroCopy>
          </S.HeroBody>
        </S.Hero>
        <S.Banner $tone="sky">
          <Users size={18} />
          <div>
            Explore any tournament. The organizer places starting players in their real countries. You can play in
            multiple tournaments, with one country in each.
          </div>
        </S.Banner>
        {error && (
          <S.Banner $tone="ember" role="alert">
            <div>{error}</div>
            <S.Button $size="small" onClick={refresh}>
              <RefreshCw size={14} /> Try again
            </S.Button>
          </S.Banner>
        )}
        {loading && (
          <S.Cards $min={300} role="status">
            <span className="sr-only">Loading tournaments…</span>
            {[0, 1, 2].map((index) => (
              <S.CardSkeleton aria-hidden key={index} />
            ))}
          </S.Cards>
        )}
        {!loading && !error && !tournaments.length && (
          <S.Card>
            <EmptyState scene="banners" title="No tournaments yet">
              New tournaments will appear here when an organizer schedules them.
            </EmptyState>
          </S.Card>
        )}
        {GROUPS.map(({status, title, label}) => {
          const entries = tournaments
            .filter((entry) => entry.status === status)
            .sort((a, b) =>
              status === 'finished'
                ? new Date(b.ends_at).getTime() - new Date(a.ends_at).getTime()
                : new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
            );
          if (!entries.length) return null;
          return (
            <S.Group aria-label={title} key={status}>
              <S.GroupHeading>
                <S.CoverDot $status={status} />
                <h2>{title}</h2>
                <S.GroupCount>{entries.length}</S.GroupCount>
              </S.GroupHeading>
              <S.Cards $min={300}>{entries.map((entry) => renderTournament(entry, label))}</S.Cards>
            </S.Group>
          );
        })}
        {more && (
          <S.Button disabled={loadingMore} onClick={loadMore}>
            {loadingMore ? 'Loading tournaments…' : 'Load more tournaments'}
          </S.Button>
        )}
      </S.Content>
    </S.Container>
  );
};

export default Tournaments;
