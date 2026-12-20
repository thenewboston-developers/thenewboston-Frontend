import {useEffect, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {
  mdiArrowRight,
  mdiChessKing,
  mdiFire,
  mdiLightningBoltOutline,
  mdiPuzzleOutline,
  mdiTimerOutline,
} from '@mdi/js';
import Icon from '@mdi/react';

import {getChessProgress} from 'api/chess';
import {ChessPool, ChessPoolStats, ChessProgress, ChessRatingResult, ChessTrainingStats} from 'types/chess';

import {chess} from '../theme';
import {formatRatingDelta, POOL_LABELS} from '../utils';

import RatingChart from './RatingChart';
import * as S from './Styles';

const POOLS: Record<ChessPool, {icon: string; time: string}> = {
  blitz: {icon: mdiLightningBoltOutline, time: '5 min'},
  rapid: {icon: mdiTimerOutline, time: '10 or 15 min'},
  classical: {icon: mdiChessKing, time: '30 min'},
  puzzles: {icon: mdiPuzzleOutline, time: 'Untimed'},
};
const poolKeys = Object.keys(POOLS) as ChessPool[];
const resultDate = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'short'});
const results = {draw: 'Draw', loss: 'Lost', win: 'Won'};
const puzzleResults = {draw: 'Draw', loss: 'Missed', win: 'Solved'};

const Training = ({stats}: {stats: ChessTrainingStats}) => (
  <S.Training>
    <S.Header>
      <strong>Daily goal</strong>
      <span>
        {stats.solved_today} / {stats.daily_goal} solved
      </span>
    </S.Header>
    <progress
      aria-label="Puzzles solved today"
      max={stats.daily_goal}
      value={Math.min(stats.solved_today, stats.daily_goal)}
    />
    <S.Header>
      <strong>
        <Icon aria-hidden path={mdiFire} size="18px" /> {stats.streak} in a row
      </strong>
      <span>Best streak {stats.best_streak}</span>
    </S.Header>
  </S.Training>
);

const RecordPanel = ({stats, training}: {stats: ChessPoolStats; training?: ChessTrainingStats}) => (
  <S.Panel aria-label="All-time record">
    <h2>All-time record</h2>
    <S.Stats>
      <div>
        <dt>Peak</dt>
        <dd>{stats.games ? stats.peak : '—'}</dd>
      </div>
      <div>
        <dt>{training ? 'Attempts' : 'Games'}</dt>
        <dd>{stats.games.toLocaleString()}</dd>
      </div>
      <div>
        <dt>{training ? 'Accuracy' : 'Win rate'}</dt>
        <dd>{stats.games ? `${Math.round((100 * stats.wins) / stats.games)}%` : '—'}</dd>
      </div>
    </S.Stats>
    {stats.games > 0 && (
      <>
        <S.Breakdown aria-hidden>
          <span style={{background: chess.mint, flex: stats.wins}} />
          <span style={{background: chess.mist, flex: stats.draws}} />
          <span style={{background: chess.rose, flex: stats.losses}} />
        </S.Breakdown>
        <S.Header>
          <span style={{color: chess.mint}}>
            {stats.wins} {training ? 'solved' : 'won'}
          </span>
          {!training && <span>{stats.draws} drawn</span>}
          <span style={{color: chess.rose}}>
            {stats.losses} {training ? 'missed' : 'lost'}
          </span>
        </S.Header>
      </>
    )}
    {training && <Training stats={training} />}
    {stats.games < 10 && (
      <S.Description>
        Provisional rating · {stats.games}/10. Your rating adjusts faster over the first ten{' '}
        {training ? 'puzzles' : 'games'}.
      </S.Description>
    )}
  </S.Panel>
);

const Recent = ({entries, puzzles}: {entries: ChessRatingResult[]; puzzles: boolean}) => (
  <S.Panel aria-label="Recent results">
    <h2>{puzzles ? 'Recent puzzles' : 'Recent games'}</h2>
    {entries.map((entry, index) => (
      <S.Row
        as={entry.match_id ? Link : 'div'}
        key={entry.match_id ?? index}
        to={entry.match_id ? `/chess/matches/${entry.match_id}` : undefined}
      >
        <S.Outcome data-result={entry.result}>{(puzzles ? puzzleResults : results)[entry.result]}</S.Outcome>
        <div>
          <strong>{entry.opponent}</strong> ({entry.opponent_rating})
          <time dateTime={entry.date}>{resultDate.format(new Date(entry.date))}</time>
        </div>
        <strong>{entry.rating}</strong>
        <S.Change $delta={entry.delta}>{formatRatingDelta(entry.delta)}</S.Change>
        {entry.match_id && <Icon aria-hidden path={mdiArrowRight} size="16px" />}
      </S.Row>
    ))}
  </S.Panel>
);

const Dashboard = ({progress}: {progress: ChessProgress}) => {
  const [search, setSearch] = useSearchParams();
  const {pools, training} = progress;
  const pool =
    poolKeys.find((key) => key === search.get('pool')) ??
    poolKeys.reduce(
      (last, key) => ((pools[key].recent[0]?.date ?? '') > (pools[last].recent[0]?.date ?? '') ? key : last),
      'rapid',
    );
  const {icon, time} = POOLS[pool];
  const label = POOL_LABELS[pool];
  const puzzles = pool === 'puzzles';
  const stats = pools[pool];

  return (
    <>
      <S.Header>
        <h1>Your progress</h1>
        <S.PlayLink to={puzzles ? '/chess/puzzles' : `/chess/home?pool=${pool}`}>
          {puzzles ? 'Solve puzzles' : 'Challenge a player'}
          <Icon aria-hidden path={mdiArrowRight} size="18px" />
        </S.PlayLink>
      </S.Header>
      <S.Pools aria-label="Rating categories" role="group">
        {poolKeys.map((key) => (
          <button
            aria-pressed={pool === key}
            key={key}
            onClick={() => setSearch({pool: key}, {replace: true})}
            type="button"
          >
            <span>
              <Icon aria-hidden path={POOLS[key].icon} size="20px" /> {POOL_LABELS[key]}
            </span>
            <strong>{pools[key].rating}</strong>
            <small>{POOLS[key].time}</small>
          </button>
        ))}
      </S.Pools>
      <S.Columns>
        {stats.games ? (
          <RatingChart key={pool} stats={stats} title={puzzles ? 'Puzzle' : label} />
        ) : (
          <S.Panel>
            <S.Empty>
              <Icon aria-hidden path={icon} size="44px" />
              <h2>{puzzles ? 'Start your puzzle streak' : `Play your first ${label} game`}</h2>
              <span>
                {puzzles
                  ? 'Try a puzzle to start tracking your rating. Only the first attempt counts.'
                  : `Challenge a player with ${time} per side. Your rating history starts when the game ends.`}
              </span>
            </S.Empty>
          </S.Panel>
        )}
        <RecordPanel stats={stats} training={puzzles ? training : undefined} />
      </S.Columns>
      {!!stats.recent.length && <Recent entries={stats.recent} puzzles={puzzles} />}
      <S.Description>
        Each Elo rating starts at 1200. Games against the computer are unrated.
        {puzzles && ' The daily goal resets at midnight UTC.'}
      </S.Description>
    </>
  );
};

const Progress = () => {
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState(false);
  const [progress, setProgress] = useState<ChessProgress | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getChessProgress(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setProgress(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [attempt]);

  if (error) {
    return (
      <S.Empty role="alert">
        We couldn’t load your ratings.
        <button
          onClick={() => {
            setError(false);
            setAttempt(attempt + 1);
          }}
          type="button"
        >
          Try again
        </button>
      </S.Empty>
    );
  }
  return progress ? <Dashboard progress={progress} /> : <S.Empty role="status">Loading your ratings…</S.Empty>;
};

export default Progress;
