// A player's career in Tribes: the level they hold, what they have done over every tournament, and how each
// tournament added to it. Anyone may read anyone's.

import {useSelector} from 'react-redux';
import {Link, useLocation} from 'react-router-dom';
import {ArrowLeft, ArrowRight, Crown, LogIn, Medal, RefreshCw, Trophy} from 'lucide-react';

import {PATH_AUTHENTICATION} from 'constants/paths';
import {getSelf} from 'selectors/state';
import {TribesCareer, TribesCareerEntry} from 'types/tribes';
import {analyticsArea} from 'utils/analyticsAttributes';
import {getAuthenticationPath} from 'utils/authentication';

import ItemIcon from '../art/ItemIcon';
import {count, day, plural} from '../common';
import EmptyState from '../components/EmptyState';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';
import {awardTitle, ordinal} from '../History/awardKinds';

import LevelBadge from './LevelBadge';
import LevelCard from './LevelCard';
import {figure, FIGURES, figuresLine, headline, placing, ruleLines, xp} from './model';
import * as S from './Styles';
import {useCareer} from './useCareer';
import XpLines from './XpLines';

const Entry = ({entry}: {entry: TribesCareerEntry}) => {
  const {country, tournament} = entry;
  const awards = entry.awards.map(awardTitle).filter((title): title is string => !!title);
  const line = figuresLine(entry.figures);
  return (
    <S.Entry>
      <div>
        <S.EntryHead>
          <Flag code={country.country_code} decorative name={country.name} size={40} />
          <div>
            <h3>
              <S.EntryLink to={`/tribes/tournaments/${tournament.id}/history`}>{tournament.title}</S.EntryLink>
            </h3>
            <p>
              Played for {country.name}
              {country.is_leader ? ' as its leader' : ''} · {day(tournament.starts_at)} to {day(tournament.ends_at)}
            </p>
          </div>
        </S.EntryHead>
        <S.EntryFacts>
          <S.Fact $lead={entry.won}>
            {entry.won && <Trophy aria-hidden size={13} />}
            {placing(entry)}
          </S.Fact>
          {country.is_leader && (
            <S.Fact>
              <Crown aria-hidden size={13} /> Leader
            </S.Fact>
          )}
          {awards.map((title) => (
            <S.Fact key={title}>
              <Medal aria-hidden size={13} /> {title}
            </S.Fact>
          ))}
        </S.EntryFacts>
        {line && <S.EntryFigures>{line}</S.EntryFigures>}
        {entry.level > entry.level_before && (
          <S.Step aria-label={`Rose from level ${entry.level_before} to level ${entry.level}`} style={{marginTop: 12}}>
            <LevelBadge level={entry.level_before} size={32} />
            <ArrowRight aria-hidden size={16} />
            <LevelBadge level={entry.level} size={32} />
            <S.Hint as="span">{entry.new_title ? `Became ${entry.title}` : `Reached level ${entry.level}`}</S.Hint>
          </S.Step>
        )}
      </div>
      <S.EntryXp>
        <XpLines sources={entry.xp} totalLabel="Earned" />
      </S.EntryXp>
    </S.Entry>
  );
};

const Rules = ({career}: {career: TribesCareer}) => {
  const {rules} = career;
  const lines = ruleLines(rules);
  const held = career.level.level;
  const next = career.level.next_title?.level;
  return (
    <S.Card>
      <h2>How XP works</h2>
      <S.Muted>
        XP comes from the work you do in a tournament and is added to your career when the tournament ends. It is never
        spent or lost, and it gives no advantage inside a tournament.
      </S.Muted>
      <S.Rules>
        <div>
          <h3>Your work</h3>
          <S.Lines>
            {lines.work.map((line) => (
              <div key={line.label}>
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
          </S.Lines>
          <S.Hint style={{marginTop: 8}}>
            Work counts at its normal length, so research and speed-ups change how fast you earn, never how much.
          </S.Hint>
        </div>
        <div>
          <h3>Bonuses at the end</h3>
          <S.Lines>
            {lines.bonuses.map((line) => (
              <div key={line.label}>
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
          </S.Lines>
          <S.Hint style={{marginTop: 8}}>
            A placing or an award adds a share of the XP your own work earned in that tournament, so it is worth more
            the more you did. Bonuses never add more than that work earned, and a placing only counts when your country
            finished ahead of another.
          </S.Hint>
        </div>
      </S.Rules>
      <h3 style={{margin: '20px 0 10px'}}>Titles</h3>
      <S.Ladder>
        {rules.titles.map((step) => {
          let state: 'ahead' | 'held' | 'now' = step.level <= held ? 'held' : 'ahead';
          if (step.level === next) state = 'now';
          return (
            <S.Rung $state={state} key={step.level}>
              <LevelBadge level={step.level} size={34} />
              <div>
                <strong>{step.title}</strong>
                <small>{state === 'now' ? `Next · ${xp(step.xp)}` : `Level ${step.level} · ${xp(step.xp)}`}</small>
              </div>
            </S.Rung>
          );
        })}
      </S.Ladder>
    </S.Card>
  );
};

const Career = ({userId}: {userId?: number}) => {
  const self = useSelector(getSelf);
  const location = useLocation();
  const signedOut = userId === undefined && !self.id;
  const {data: career, error, loading, missing, retry} = useCareer(userId, !signedOut);
  const own = !!career?.user && career.user.id === self.id;
  const name = career?.user?.username ?? 'Player';

  const renderHeader = (title: string) => (
    <S.GuideHeader>
      <div>
        <S.Eyebrow>Tribes / Career</S.Eyebrow>
        <h1>{title}</h1>
      </div>
      <S.Actions>
        <S.Button $secondary as={Link} to="/tribes/leaderboard">
          <Trophy size={16} /> Leaderboard
        </S.Button>
        <S.Button $secondary as={Link} to="/tribes">
          <ArrowLeft size={16} /> All tournaments
        </S.Button>
      </S.Actions>
    </S.GuideHeader>
  );

  const renderBody = () => {
    if (signedOut)
      return (
        <S.Card>
          <EmptyState scene="banners" title="Sign in to see your career">
            Everything you gather, craft and build in a tournament earns XP that stays with you from one tournament to
            the next.
          </EmptyState>
          <S.Actions style={{justifyContent: 'center', marginTop: 16}}>
            <S.Button as={Link} to={getAuthenticationPath(PATH_AUTHENTICATION.SIGN_IN, location.pathname)}>
              <LogIn size={16} /> Sign in
            </S.Button>
            <S.Button
              $secondary
              as={Link}
              to={getAuthenticationPath(PATH_AUTHENTICATION.CREATE_ACCOUNT, location.pathname)}
            >
              Create account
            </S.Button>
          </S.Actions>
        </S.Card>
      );
    if (missing)
      return (
        <S.Card>
          <EmptyState scene="banners" title="No such player">
            This career does not exist. The leaderboard lists every player who has finished a tournament.
          </EmptyState>
        </S.Card>
      );
    if (error)
      return (
        <S.Banner $tone="ember" role="alert">
          <div>{error}</div>
          <S.Button $size="small" onClick={retry}>
            <RefreshCw size={14} /> Try again
          </S.Button>
        </S.Banner>
      );
    if (!career)
      return (
        <S.Card aria-busy={loading}>
          <S.Loading role="status">Loading the career…</S.Loading>
        </S.Card>
      );

    const {countries, entries, place, playing, totals} = career;
    return (
      <>
        <S.Card $dark>
          <S.Summit>
            <div>
              {career.user && (
                <S.Player>
                  <PlayerAvatar avatar={career.user.avatar} name={career.user.username} size={52} />
                  <div>
                    <strong>
                      <S.ProfileLink to={`/profile/${career.user.id}`}>{career.user.username}</S.ProfileLink>
                    </strong>
                    <small>
                      {place
                        ? `Ranked ${ordinal(place.rank)} of ${plural(place.players, 'player')} by XP`
                        : 'Not ranked yet'}
                    </small>
                  </div>
                </S.Player>
              )}
              <LevelCard dark level={career.level} size={84} />
            </div>
            <S.Headline $dark>
              {headline(totals).map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{count(item.value)}</dd>
                </div>
              ))}
            </S.Headline>
          </S.Summit>
        </S.Card>
        {playing.length > 0 && (
          <S.Card>
            <h2>Still in play</h2>
            <S.Muted>
              {own ? 'Your' : 'Their'} work in a tournament is added to {own ? 'your' : 'their'} career when it ends,
              with bonuses for finishing, placing and awards.
            </S.Muted>
            <S.Playing>
              {playing.map((entry) => (
                <li key={entry.id}>
                  <div>
                    <strong>{entry.title}</strong>
                    <small>
                      {entry.status === 'active' ? `Ends ${day(entry.ends_at)}` : `Starts ${day(entry.starts_at)}`}
                    </small>
                  </div>
                  <S.Button $secondary $size="small" as={Link} to={`/tribes/tournaments/${entry.id}/home`}>
                    Open <ArrowRight size={14} />
                  </S.Button>
                </li>
              ))}
            </S.Playing>
          </S.Card>
        )}
        <S.Card>
          <h2>Lifetime totals</h2>
          <S.Muted>Everything {own ? 'you have' : `${name} has`} done across every finished tournament.</S.Muted>
          <S.Cards $min={190}>
            {FIGURES.map((kind) => (
              <S.Figure key={kind.key}>
                <ItemIcon item={kind.icon} size={36} />
                <div>
                  <span>{kind.label}</span>
                  <strong>{figure(totals[kind.key])}</strong>
                </div>
              </S.Figure>
            ))}
          </S.Cards>
          {countries.played.length > 0 && (
            <>
              <h3 style={{margin: '20px 0 10px'}}>
                Countries played: {count(countries.played.length)} of {count(countries.available)}
              </h3>
              <S.Countries>
                {countries.played.map((country) => (
                  <li key={country.country_code}>
                    <Flag code={country.country_code} decorative name={country.name} size={22} />
                    {country.name}
                    {country.tournaments > 1 && <small>×{count(country.tournaments)}</small>}
                  </li>
                ))}
              </S.Countries>
            </>
          )}
        </S.Card>
        <S.Card>
          <h2>Tournaments</h2>
          {!entries.length ? (
            <>
              <EmptyState scene="banners" title="No finished tournament yet">
                {own
                  ? 'Your career starts when your first tournament ends. Join a country, get to work, and see it through.'
                  : `${name} has not finished a tournament yet.`}
              </EmptyState>
              {own && (
                <S.Actions style={{justifyContent: 'center', marginTop: 16}}>
                  <S.Button as={Link} to="/tribes">
                    Browse tournaments <ArrowRight size={16} />
                  </S.Button>
                </S.Actions>
              )}
            </>
          ) : (
            <>
              <S.Muted>What each tournament added, newest first.</S.Muted>
              <S.Stack style={{gap: 12}}>
                {entries.map((entry) => (
                  <Entry entry={entry} key={entry.tournament.id} />
                ))}
              </S.Stack>
              {totals.tournaments > entries.length && (
                <S.Hint style={{marginTop: 12}}>
                  Showing the latest {count(entries.length)} of {count(totals.tournaments)} tournaments.
                </S.Hint>
              )}
            </>
          )}
        </S.Card>
        <Rules career={career} />
      </>
    );
  };

  let title = 'Career';
  if (career?.user) title = own ? 'Your career' : `${name}’s career`;
  if (signedOut) title = 'Your career';
  return (
    <S.Container {...analyticsArea('tribes')}>
      <S.Content>
        {renderHeader(title)}
        {renderBody()}
      </S.Content>
    </S.Container>
  );
};

export default Career;
