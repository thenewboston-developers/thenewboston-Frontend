import {useEffect, useState} from 'react';
import {ArrowRight, CalendarClock, ChevronRight, Coins, Flag} from 'lucide-react';

import {getTribesTournaments} from 'api/tribes';
import tribesHero from 'assets/tribes-hero.webp';
import tribesHeroMobile from 'assets/tribes-hero-mobile.webp';
import {useIsAuthenticated} from 'hooks';
import {SFC} from 'types';
import {TribesTournament} from 'types/tribes';
import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsTarget} from 'utils/analyticsAttributes';

import {TRIBES} from '../catalog';

import * as S from './Styles';
import {describeTournament, pickTournaments} from './tournaments';

// The space two tournaments take is kept from the first paint, so the schedule never moves the page when it arrives
const SLOTS = 2;

const Billboard: SFC = ({className}) => {
  const [tournaments, setTournaments] = useState<TribesTournament[] | null>(null);
  const isAuthenticated = useIsAuthenticated();

  useEffect(() => {
    const controller = new AbortController();
    getTribesTournaments(controller.signal)
      .then(setTournaments)
      .catch(() => {
        // Without the schedule the billboard still says what Tribes is and where to go
        if (!controller.signal.aborted) setTournaments([]);
      });
    return () => controller.abort();
  }, [isAuthenticated]);

  const handleSelect = (source: string) => () => captureAnalyticsEvent('game_selected', {game: TRIBES.id, source});

  const renderSchedule = () => {
    if (!tournaments) {
      return Array.from({length: SLOTS}, (_, index) => <S.EventPlaceholder aria-hidden="true" key={index} />);
    }
    const featured = pickTournaments(tournaments, SLOTS);
    if (!featured.length) return <S.ScheduleNote>New tournaments are announced here first.</S.ScheduleNote>;
    const now = Date.now();
    return featured.map((tournament) => {
      const {path, summary} = describeTournament(tournament, now);
      return (
        <S.Event
          {...analyticsTarget('tribes_tournament')}
          key={tournament.id}
          onClick={handleSelect('games_hub_tournament')}
          to={path}
        >
          <S.EventText>
            <S.EventSummary $live={tournament.status === 'active'}>
              {tournament.status === 'active' && <S.LiveDot aria-hidden="true" />}
              {summary}
            </S.EventSummary>
            <S.EventTitle>{tournament.title}</S.EventTitle>
          </S.EventText>
          <ChevronRight aria-hidden="true" size={18} />
        </S.Event>
      );
    });
  };

  return (
    <S.Billboard aria-labelledby="tribes-billboard-title" className={className}>
      <S.Backdrop
        alt={TRIBES.artDescription}
        fetchPriority="high"
        height={941}
        sizes="(max-width: 768px) 100vw, 1100px"
        src={tribesHero}
        srcSet={`${tribesHeroMobile} 960w, ${tribesHero} 1672w`}
        width={1672}
      />
      <S.Scrim aria-hidden="true" />
      <S.Layout>
        <S.Pitch>
          <S.Eyebrow>
            {TRIBES.category}
            {tournaments?.some(({status}) => status === 'active') && (
              <S.Live>
                <S.LiveDot aria-hidden="true" />
                Live now
              </S.Live>
            )}
          </S.Eyebrow>
          <S.Title id="tribes-billboard-title">{TRIBES.name}</S.Title>
          <S.Description>{TRIBES.description}</S.Description>
          <S.Facts>
            <li>
              <Flag aria-hidden="true" size={15} />
              Join a country
            </li>
            <li>
              <CalendarClock aria-hidden="true" size={15} />
              Scheduled tournaments
            </li>
            <li>
              <Coins aria-hidden="true" size={15} />
              TNB economy <span>Uses your app wallet</span>
            </li>
          </S.Facts>
          <S.Actions>
            <S.Primary {...analyticsTarget(TRIBES.id)} onClick={handleSelect('games_hub')} to={TRIBES.path}>
              Explore the world <ArrowRight aria-hidden="true" size={18} strokeWidth={2.5} />
            </S.Primary>
            <S.Secondary {...analyticsTarget('tribes_guide')} to="/tribes/guide">
              How it works
            </S.Secondary>
          </S.Actions>
        </S.Pitch>
        <S.Schedule aria-label="Tribes tournaments">{renderSchedule()}</S.Schedule>
      </S.Layout>
    </S.Billboard>
  );
};

export default Billboard;
