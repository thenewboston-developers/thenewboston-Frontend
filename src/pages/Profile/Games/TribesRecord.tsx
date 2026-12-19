import {mdiChevronRight, mdiFlagOutline, mdiMedalOutline, mdiTrophy} from '@mdi/js';
import MdiIcon from '@mdi/react';

import Flag from 'pages/Tribes/components/Flag';
import {awardTitle} from 'pages/Tribes/History/awardKinds';
import {GamingTournament, GamingTribes, SFC} from 'types';

import {gameInfo, ordinal, standingText} from './catalog';
import * as S from './Styles';

export interface TribesRecordProps {
  tribes: GamingTribes;
  // Whose record it is, for the link to their career
  userId?: number | null;
}

const STATUS_TEXT = {active: 'Live', finished: 'Finished', upcoming: 'Upcoming'};

// What the member did for the country, in the tense of the tournament
const VERBS = {active: 'Playing for', finished: 'Played for', upcoming: 'Joined'};

const day = (value: string) => new Date(value).toLocaleDateString([], {day: 'numeric', month: 'short'});

// A member's Tribes record: the tournaments they entered, the country they play for in each and where it stands
const TribesRecord: SFC<TribesRecordProps> = ({className, tribes, userId}) => {
  const {summary, tournaments} = tribes;

  const renderAwards = (tournament: GamingTournament) => {
    if (!tournament.awards.length) return null;

    return (
      <S.Awards aria-label="Awards won">
        {tournament.awards.map((key) => (
          <S.Award key={key}>
            <MdiIcon aria-hidden="true" path={mdiMedalOutline} size="14px" />
            {awardTitle(key) ?? gameInfo(key).name}
          </S.Award>
        ))}
      </S.Awards>
    );
  };

  const renderCountry = (tournament: GamingTournament) => {
    const {country} = tournament;
    if (!country) return 'No country yet';

    return (
      <>
        {VERBS[tournament.status]} <strong>{country.name}</strong>
        {country.is_leader ? ' as its leader' : ''}
      </>
    );
  };

  const renderStanding = (tournament: GamingTournament) => {
    const {standing} = tournament;

    if (!standing) {
      if (tournament.status !== 'upcoming') return null;
      return (
        <S.Standing>
          <S.StandingNote>Starts {day(tournament.starts_at)}</S.StandingNote>
        </S.Standing>
      );
    }

    return (
      <S.Standing>
        <S.Place $isFirst={standing.rank === 1}>
          {standing.rank === 1 ? <MdiIcon aria-hidden="true" path={mdiTrophy} size="14px" /> : null}
          {standingText(standing)}
        </S.Place>
        <S.StandingNote>{tournament.status === 'active' ? 'Standing now' : 'Final standing'}</S.StandingNote>
      </S.Standing>
    );
  };

  const renderTournament = (tournament: GamingTournament) => (
    <S.Tournament key={tournament.id}>
      <S.TournamentLink to={`/tribes/tournaments/${tournament.id}/home`}>
        <S.TournamentFlag>
          {tournament.country ? (
            <Flag code={tournament.country.country_code} decorative name={tournament.country.name} size={36} />
          ) : (
            <MdiIcon aria-hidden="true" path={mdiFlagOutline} size="20px" />
          )}
        </S.TournamentFlag>
        <S.TournamentBody>
          <S.TournamentTitle>
            <span>{tournament.title}</span>
            <S.Status $status={tournament.status}>{STATUS_TEXT[tournament.status]}</S.Status>
          </S.TournamentTitle>
          <S.TournamentLine>
            {renderCountry(tournament)}
            <S.TournamentDates>
              {day(tournament.starts_at)} to {day(tournament.ends_at)}
            </S.TournamentDates>
          </S.TournamentLine>
          {renderAwards(tournament)}
        </S.TournamentBody>
        {renderStanding(tournament)}
      </S.TournamentLink>
    </S.Tournament>
  );

  return (
    <S.Card className={className}>
      {tribes.career && (
        <S.Career to={`/tribes/career/${userId ?? ''}`}>
          <S.CareerLevel aria-hidden="true">{tribes.career.level.level}</S.CareerLevel>
          <S.CareerBody>
            <strong>
              Level {tribes.career.level.level} · {tribes.career.level.title}
            </strong>
            <span>{tribes.career.totals.xp.toLocaleString()} XP across every tournament</span>
          </S.CareerBody>
          <S.CareerGo>
            Career <MdiIcon aria-hidden="true" path={mdiChevronRight} size="16px" />
          </S.CareerGo>
        </S.Career>
      )}
      <S.Figures>
        <div>
          <dt>Tournaments</dt>
          <dd>{summary.entered.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Best finish</dt>
          <dd>{summary.best ? `${summary.best.tied ? 'Tied ' : ''}${ordinal(summary.best.rank)}` : '—'}</dd>
        </div>
        <div>
          <dt>Awards</dt>
          <dd>{summary.awards.toLocaleString()}</dd>
        </div>
      </S.Figures>
      <S.Tournaments>{tournaments.map(renderTournament)}</S.Tournaments>
    </S.Card>
  );
};

export default TribesRecord;
