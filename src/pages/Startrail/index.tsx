import {useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import {Navigate, Route, Routes, useLocation, useSearchParams} from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Flag,
  GraduationCap,
  Mountain,
  Orbit,
  RefreshCw,
  Rocket,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Undo2,
} from 'lucide-react';

import {claimStartrailReward, getStartrailBoard, submitStartrailResult} from 'api/startrail';
import ShareResult from 'components/GameShare/ShareResult';
import {useIsAuthenticated, useRequireAuthentication} from 'hooks';
import {getSelf} from 'selectors/state';
import {StartrailBoard, StartrailRewardReceipt, StartrailScore} from 'types/startrail';
import {captureAnalyticsEvent} from 'utils/analytics';

import Board from './Board';
import {canMoveTo, canSaveDate, formatBoardDate, getScore, isBetterScore, isValidBoard, TUTORIAL_BOARD} from './engine';
import Leaderboard from './Leaderboard';
import RewardPanel from './RewardPanel';
import {readProgress, saveProgress} from './storage';
import * as S from './Styles';

interface SessionProps {
  board: StartrailBoard;
  onDaily(): void;
  onPractice(): void;
  onTutorial(): void;
  tutorial: boolean;
}

const Session = ({board, onDaily, onPractice, onTutorial, tutorial}: SessionProps) => {
  const [claimError, setClaimError] = useState('');
  const [claimPending, setClaimPending] = useState(false);
  const [leaderboardRefresh, setLeaderboardRefresh] = useState(0);
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(Date.now);
  const [pending, setPending] = useState(false);
  const [personalBest, setPersonalBest] = useState(board.personal_best);
  const [progress, setProgress] = useState(() => readProgress(board));
  const [reward, setReward] = useState(board.reward ?? null);
  const [rewardReceipt, setRewardReceipt] = useState<StartrailRewardReceipt | null>(null);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const finishedHeading = useRef<HTMLHeadingElement>(null);
  const focusResult = useRef(false);
  const isAuthenticated = useIsAuthenticated();
  const mounted = useRef(false);
  const requireAuthentication = useRequireAuthentication();
  const started = useRef(progress.path.length > 1);
  const submission = useRef<AbortController | null>(null);
  const {completed, path} = progress;
  const mode = tutorial ? 'tutorial' : board.mode;
  const current = path[path.length - 1];
  const score = getScore(board, path);
  const left = board.move_budget - score.moves;
  const atPortal = current === board.finish;
  const legalMoves = Array.from({length: board.size ** 2}, (_, cell) => cell).filter((cell) =>
    canMoveTo(board, path, cell),
  );
  const fullStars = score.stars === board.total_stars;
  const bestFlight = progress.best && isBetterScore(progress.best, personalBest) ? progress.best : personalBest;
  const bestOnAccount = bestFlight !== null && bestFlight === personalBest;
  const eligible = board.mode === 'daily' && canSaveDate(board.date, now);
  const newDay = !!board.next_daily_at && now >= Date.parse(board.next_daily_at);
  const telemetry = {auth_state: isAuthenticated ? 'authenticated' : 'guest', game: 'startrail', mode};
  let flightLabel = board.date ? `${formatBoardDate(board.date)} UTC` : 'Practice flight';
  if (tutorial) flightLabel = 'Training flight';
  let saveLabel = isAuthenticated ? 'Save daily result' : 'Sign in to save result';
  if (fullStars && eligible && reward?.available && !reward.claimed) {
    saveLabel = isAuthenticated
      ? `Save result & claim ${reward.amount.toLocaleString()} TNB`
      : 'Sign in to save & claim';
  }
  if (pending) saveLabel = 'Saving result…';
  if (saved) saveLabel = 'Saved to leaderboard';
  let bestLabel = 'Finish a route to set your first best. You can retry as often as you like.';
  if (bestFlight) bestLabel = 'Best completed route on this browser for this board.';
  if (bestOnAccount) bestLabel = 'Saved to your account for this daily board.';

  useEffect(() => {
    mounted.current = true;
    captureAnalyticsEvent('startrail_ready', {
      auth_state: isAuthenticated ? 'authenticated' : 'guest',
      game: 'startrail',
      mode,
    });
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => {
      mounted.current = false;
      submission.current?.abort();
      clearInterval(timer);
    };
  }, [isAuthenticated, mode]);

  useEffect(() => {
    const available = saveProgress(board, path, completed);
    if (available !== progress.storageAvailable)
      setProgress((previous) => ({...previous, storageAvailable: available}));
  }, [board, completed, path, progress.storageAvailable]);

  useEffect(() => {
    if (completed && focusResult.current) {
      focusResult.current = false;
      finishedHeading.current?.focus();
    }
  }, [completed]);

  const applyRewardReceipt = (receipt: StartrailRewardReceipt, best: StartrailScore | null) => {
    setRewardReceipt(receipt);
    setClaimError('');
    setReward((previous) => ({
      amount: previous?.amount ?? receipt.amount,
      available: receipt.status === 'fund_empty' ? false : !!previous?.available,
      can_claim:
        ['fund_empty', 'retry'].includes(receipt.status) &&
        !previous?.claimed &&
        (!!previous?.can_claim || best?.stars === board.total_stars) &&
        eligible,
      claimed: receipt.status === 'paid' || !!previous?.claimed,
      currency: 'TNB',
    }));
  };

  const handleClaim = async () => {
    if (
      !board.date ||
      !eligible ||
      !reward?.can_claim ||
      reward.claimed ||
      submission.current !== null ||
      !requireAuthentication('claim your saved daily Startrail reward')
    )
      return;
    const controller = new AbortController();
    submission.current = controller;
    setClaimPending(true);
    setClaimError('');
    captureAnalyticsEvent('startrail_reward_claim_requested', telemetry);
    try {
      const result = await claimStartrailReward(board.date, controller.signal);
      if (!mounted.current || controller.signal.aborted) return;
      setPersonalBest(result.personal_best);
      applyRewardReceipt(result.reward, result.personal_best);
    } catch (error) {
      if (!mounted.current || controller.signal.aborted) return;
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 401) setClaimError('Sign in again, then retry this reward claim. Your saved result is unchanged.');
      else if (status === 400 || status === 409)
        setClaimError('Only today’s and yesterday’s daily rewards can be claimed. Your saved score is unchanged.');
      else if (status === 429) setClaimError('Too many claim attempts. Wait a moment, then retry.');
      else
        setClaimError(
          'The reward could not be confirmed. Retry to check the payment; this daily result can only be paid once.',
        );
    } finally {
      if (mounted.current && !controller.signal.aborted) setClaimPending(false);
      if (submission.current === controller) submission.current = null;
    }
  };

  const handleFinish = () => {
    if (!atPortal || completed) return;
    focusResult.current = true;
    setProgress((previous) => ({
      ...previous,
      best: isBetterScore(score, previous.best) ? score : previous.best,
      completed: true,
    }));
    setMessage('Flight complete. Your result is ready to share.');
    captureAnalyticsEvent('startrail_finished', {...telemetry, moves: score.moves, stars: score.stars});
  };

  const handleMove = (cell: number) => {
    if (completed || pending || cell === current) return;
    if (!canMoveTo(board, path, cell)) {
      if (atPortal) setMessage('You reached the portal. Finish this route, or undo to try another direction.');
      else if (path.includes(cell)) setMessage('Your route cannot cross itself. Undo to retrace your steps.');
      else if (board.rocks.includes(cell))
        setMessage('That asteroid blocks the way. Choose an open neighboring space.');
      else if (left === 0) setMessage('No moves left. Undo a step to find a shorter route.');
      else setMessage('Move one space at a time: up, down, left, or right.');
      return;
    }
    if (!started.current) {
      started.current = true;
      captureAnalyticsEvent('startrail_started', telemetry);
    }
    setMessage(board.stars.includes(cell) ? 'Star collected. Keep an eye on your route to the portal.' : '');
    setProgress((previous) =>
      canMoveTo(board, previous.path, cell) ? {...previous, path: [...previous.path, cell]} : previous,
    );
  };

  const handleReplay = () => {
    if (pending) return;
    started.current = false;
    setMessage('A fresh route. Your best result stays saved.');
    setProgress((previous) => ({...previous, completed: false, path: [board.start]}));
    setSaved(false);
    setSaveError('');
    captureAnalyticsEvent('startrail_replayed', telemetry);
  };

  const handleSave = async () => {
    if (
      !completed ||
      pending ||
      submission.current !== null ||
      saved ||
      !eligible ||
      !requireAuthentication('save your Startrail result to the daily leaderboard')
    )
      return;
    const controller = new AbortController();
    submission.current = controller;
    setPending(true);
    setSaveError('');
    try {
      const result = await submitStartrailResult(board, path, controller.signal);
      if (!mounted.current || controller.signal.aborted) return;
      setPersonalBest(result.personal_best);
      setSaved(true);
      if (result.reward) applyRewardReceipt(result.reward, result.personal_best);
      setLeaderboardRefresh((value) => value + 1);
      captureAnalyticsEvent('startrail_score_saved', {
        ...telemetry,
        moves: result.result.moves,
        stars: result.result.stars,
      });
    } catch (error) {
      if (!mounted.current || controller.signal.aborted) return;
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 401)
        setSaveError('Your sign-in has expired. Sign in again, then retry saving. Your route is kept here.');
      else if (status === 400 || status === 409)
        setSaveError(
          'This result could not be saved. Daily results can be saved today or tomorrow; you can still share this flight.',
        );
      else if (status === 429)
        setSaveError('Too many save attempts. Wait a moment, then try again. Your route is kept here.');
      else
        setSaveError(
          'The save could not be confirmed. Your route is kept here; retry to check the result and any reward.',
        );
      captureAnalyticsEvent('startrail_score_save_failed', telemetry);
    } finally {
      if (mounted.current && !controller.signal.aborted) setPending(false);
      if (submission.current === controller) submission.current = null;
    }
  };

  const handleUndo = () => {
    if (completed || pending || path.length <= 1) return;
    setMessage('One step back. Try a different direction.');
    setProgress((previous) => (previous.path.length > 1 ? {...previous, path: previous.path.slice(0, -1)} : previous));
  };

  const renderStatus = () => {
    if (completed) return 'Flight complete. Try another route, share your result, or explore a new board.';
    if (atPortal)
      return `Portal reached with ${score.stars} of ${board.total_stars} stars. Finish your route, or undo to collect more.`;
    if (left === 0) return 'No moves left. Undo a step to find a route to the portal.';
    if (legalMoves.length === 0) return 'This route is blocked. Undo a step and try another turn.';
    if (message) return message;
    if (path.length === 1)
      return tutorial
        ? 'Your ship starts at the bottom left. Move up to collect your first star.'
        : 'Tap a glowing neighboring space to launch. Collect stars, then reach the purple portal.';
    return 'Look ahead: every star is a detour worth planning.';
  };

  return (
    <S.Layout>
      <div>
        <S.BoardPanel aria-label="Your flight">
          <S.Stats>
            <div>
              <Star aria-hidden color="#f4d585" fill="#f4d585" size={20} />
              <strong>
                {score.stars}
                <span> / {board.total_stars}</span>
              </strong>
              <span>stars</span>
            </div>
            <div>
              <strong>{left}</strong>
              <span>moves left</span>
            </div>
          </S.Stats>
          <Board board={board} completed={completed} onMove={handleMove} onUndo={handleUndo} path={path} />
          <S.Controls>
            <div>
              <S.Button disabled={completed || path.length <= 1 || pending} onClick={handleUndo} type="button">
                <Undo2 aria-hidden size={16} /> Undo
              </S.Button>
              <S.Button disabled={path.length <= 1 || pending} onClick={handleReplay} type="button">
                <RotateCcw aria-hidden size={16} /> Restart
              </S.Button>
            </div>
            {atPortal && !completed && (
              <S.Button $primary onClick={handleFinish} type="button">
                <Flag aria-hidden size={16} /> Finish route
              </S.Button>
            )}
            {completed && (
              <S.Badge>
                <Check aria-hidden size={14} /> Flight complete
              </S.Badge>
            )}
          </S.Controls>
          <S.Status aria-atomic="true" aria-live="polite" role="status">
            {renderStatus()}
            <S.Hidden>
              {' '}
              {score.stars} of {board.total_stars} stars; {left} moves left.
            </S.Hidden>
          </S.Status>
          <S.Hint id="startrail-controls-help">
            Tap a neighboring space, or focus your ship and use arrow keys. Press Z or Backspace to undo. No timer.
          </S.Hint>
        </S.BoardPanel>
        <S.Legend aria-label="Map legend">
          <span>
            <Star aria-hidden color="#f4d585" fill="#f4d585" size={14} /> Star
          </span>
          <span>
            <Mountain aria-hidden size={15} /> Asteroid
          </span>
          <span>
            <Orbit aria-hidden color="#b5b0ff" size={16} /> Portal
          </span>
        </S.Legend>
        {!progress.storageAvailable && (
          <S.Note role="status">
            Browser storage is unavailable. You can keep playing, but this route will not survive a page reload.
          </S.Note>
        )}
        {newDay && (
          <S.Note>
            A new daily board is ready. Your current route stays here until you choose{' '}
            <S.TextButton onClick={onDaily} type="button">
              today’s challenge
            </S.TextButton>
            .
          </S.Note>
        )}
      </div>
      <S.Side>
        {completed ? (
          <S.Panel aria-labelledby="startrail-result">
            <S.Eyebrow>{tutorial ? 'Test flight complete' : 'A path worth sharing'}</S.Eyebrow>
            <h2 id="startrail-result" ref={finishedHeading} tabIndex={-1}>
              {fullStars ? 'Every star. Safely home.' : 'A successful landing.'}
            </h2>
            <S.Result>
              <strong>{score.stars}</strong>
              <span>/ {board.total_stars} stars</span>
            </S.Result>
            <S.Hint>
              {score.moves} moves · {flightLabel}
            </S.Hint>
            <S.Stars aria-hidden>
              {Array.from({length: board.total_stars}, (_, index) => (
                <Star
                  fill={index < score.stars ? '#f4d585' : 'none'}
                  key={index}
                  opacity={index < score.stars ? 1 : 0.35}
                  size={22}
                />
              ))}
            </S.Stars>
            <S.Note>
              {fullStars
                ? 'Now see whether you can find a shorter route.'
                : 'There is a route that collects every star. Try again when you’re ready.'}
            </S.Note>
            {tutorial ? (
              <S.Actions>
                <S.Button $primary onClick={onDaily} type="button">
                  Play the daily challenge <ArrowRight aria-hidden size={16} />
                </S.Button>
              </S.Actions>
            ) : (
              <>
                <S.Actions>
                  <ShareResult
                    detail={`${board.date ? `${board.date} UTC · ` : 'Practice · '}${score.stars}/${board.total_stars} stars in ${score.moves} moves`}
                    game="startrail"
                    matchPath={board.date ? `/startrail/home?date=${board.date}` : `/startrail/home?seed=${board.seed}`}
                    outcome="complete"
                  />
                  <S.Button onClick={handleReplay} type="button" disabled={pending}>
                    <RotateCcw aria-hidden size={16} /> Try another route
                  </S.Button>
                </S.Actions>
                {eligible && (
                  <S.Actions>
                    <S.Button $primary disabled={pending || saved} onClick={handleSave} type="button">
                      {saved ? <Check aria-hidden size={16} /> : <Flag aria-hidden size={16} />}
                      {saveLabel}
                    </S.Button>
                  </S.Actions>
                )}
                {board.mode === 'daily' && !eligible && (
                  <S.Note>
                    This archived board is for practice. Only today’s and yesterday’s daily results can enter the
                    leaderboard.
                  </S.Note>
                )}
                {saveError && (
                  <S.Note $error role="alert">
                    {saveError}
                  </S.Note>
                )}
                {!isAuthenticated && eligible && (
                  <S.Hint>Signing in is optional. Your flight is already complete.</S.Hint>
                )}
                <S.TextButton onClick={onPractice} type="button">
                  <Shuffle aria-hidden size={15} /> Explore a new practice board
                </S.TextButton>
              </>
            )}
          </S.Panel>
        ) : (
          <S.Panel aria-labelledby="startrail-mission">
            <S.Eyebrow>{tutorial ? 'Learn by flying' : 'Small map. Big possibilities.'}</S.Eyebrow>
            <h2 id="startrail-mission">{tutorial ? 'A tiny test flight' : 'Collect the stars. Find your way home.'}</h2>
            <S.Rules>
              <li>Move one space up, down, left, or right.</li>
              <li>Collect stars. Avoid asteroids and spaces you have already visited.</li>
              <li>
                Reach the purple portal within {board.move_budget} moves. Finish when you are happy with your route.
              </li>
            </S.Rules>
            <S.Note>Every star is reachable in a single route. Undo freely before you finish.</S.Note>
            {!tutorial && (
              <S.TextButton onClick={onTutorial} type="button">
                <GraduationCap aria-hidden size={17} /> Try a tiny practice lesson
              </S.TextButton>
            )}
            {tutorial && (
              <S.TextButton onClick={onDaily} type="button">
                Skip to the daily challenge <ArrowRight aria-hidden size={15} />
              </S.TextButton>
            )}
          </S.Panel>
        )}
        {board.date && !tutorial && (
          <RewardPanel
            eligible={eligible}
            error={claimError}
            onClaim={handleClaim}
            pending={claimPending || pending}
            receipt={rewardReceipt}
            reward={reward}
          />
        )}
        {!tutorial && (
          <S.Panel aria-label="Your best flight">
            <S.Eyebrow>Your best flight</S.Eyebrow>
            <h2>
              {bestFlight
                ? `${bestFlight.stars} stars · ${bestFlight.moves} moves`
                : 'Your next great route starts here.'}
            </h2>
            <S.Hint>{bestLabel}</S.Hint>
            {board.date && <S.Hint>Everyone gets the same daily map. A fresh challenge arrives at 00:00 UTC.</S.Hint>}
          </S.Panel>
        )}
        {board.date && !tutorial && <Leaderboard date={board.date} refresh={leaderboardRefresh} />}
      </S.Side>
    </S.Layout>
  );
};

const Home = () => {
  const [board, setBoard] = useState<StartrailBoard | null>(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const [tutorial, setTutorial] = useState(false);
  const isAuthenticated = useIsAuthenticated();
  const pinnedRequest = useRef('');
  const userId = useSelector(getSelf).id;
  const date = searchParams.get('date');
  const dateCount = searchParams.getAll('date').length;
  const seed = searchParams.get('seed');
  const seedCount = searchParams.getAll('seed').length;
  let mode = seed !== null ? 'practice' : 'daily';
  if (tutorial) mode = 'tutorial';
  let badge = mode === 'practice' ? 'Unlimited practice' : 'One shared daily challenge';
  if (board?.date) badge = `${formatBoardDate(board.date)} · UTC`;
  if (tutorial) badge = 'A little flight training';

  useEffect(() => {
    const controller = new AbortController();
    const signature = JSON.stringify([date, dateCount, seed, seedCount, tutorial, userId, isAuthenticated, refresh]);
    if (pinnedRequest.current === signature) {
      pinnedRequest.current = '';
      return () => controller.abort();
    }
    setBoard(null);
    setError('');
    if (tutorial) {
      setBoard(TUTORIAL_BOARD);
      return () => controller.abort();
    }
    if (
      (date !== null && seed !== null) ||
      dateCount > 1 ||
      seedCount > 1 ||
      (seed !== null && (!/^(0|[1-9]\d{0,9})$/.test(seed) || Number(seed) > 4294967295))
    ) {
      setError('This challenge link is not valid. Open today’s board to start a new flight.');
      return () => controller.abort();
    }
    getStartrailBoard(
      {...(date !== null ? {date} : {}), ...(seed !== null ? {seed: Number(seed)} : {})},
      controller.signal,
    )
      .then((next) => {
        if (controller.signal.aborted) return;
        if (!isValidBoard(next)) throw new Error('Unsupported Startrail board');
        if (
          (date !== null && next.date !== date) ||
          (seed !== null && (next.mode !== 'practice' || next.seed !== Number(seed)))
        )
          throw new Error('Mismatched Startrail board');
        setBoard(next);
        // Pin a daily run to the server's date before a guest can leave to sign in. An in-progress
        // flight remains the same puzzle through midnight, refreshes, and account changes.
        if (date === null && seed === null && next.mode === 'daily' && next.date) {
          pinnedRequest.current = JSON.stringify([next.date, 1, null, 0, false, userId, isAuthenticated, refresh]);
          setSearchParams({date: next.date}, {replace: true});
        }
      })
      .catch((reason) => {
        if (controller.signal.aborted) return;
        const invalid = axios.isAxiosError(reason) && reason.response?.status === 400;
        setError(
          invalid
            ? 'This daily challenge is unavailable. Try today’s board instead.'
            : 'The star map could not be loaded. Check your connection and try again.',
        );
      });
    return () => controller.abort();
  }, [date, dateCount, isAuthenticated, refresh, seed, seedCount, setSearchParams, tutorial, userId]);

  const handleDaily = () => {
    setTutorial(false);
    setSearchParams({});
    setRefresh((value) => value + 1);
    captureAnalyticsEvent('startrail_mode_selected', {
      auth_state: isAuthenticated ? 'authenticated' : 'guest',
      game: 'startrail',
      mode: 'daily',
    });
  };

  const handlePractice = () => {
    setTutorial(false);
    setSearchParams({seed: String(Math.floor(Math.random() * 4294967296))});
    captureAnalyticsEvent('startrail_mode_selected', {
      auth_state: isAuthenticated ? 'authenticated' : 'guest',
      game: 'startrail',
      mode: 'practice',
    });
  };

  const handleTutorial = () => {
    setTutorial(true);
    captureAnalyticsEvent('startrail_mode_selected', {
      auth_state: isAuthenticated ? 'authenticated' : 'guest',
      game: 'startrail',
      mode: 'tutorial',
    });
  };

  const renderBody = () => {
    if (error)
      return (
        <S.Loading>
          <Orbit aria-hidden color="#b5b0ff" size={38} />
          <p role="alert">{error}</p>
          <S.Actions>
            <S.Button onClick={() => setRefresh((value) => value + 1)} type="button">
              <RefreshCw aria-hidden size={16} /> Retry
            </S.Button>
            <S.Button $primary onClick={handleDaily} type="button">
              Play today’s board
            </S.Button>
          </S.Actions>
          <S.TextButton onClick={handleTutorial} type="button">
            Try the offline lesson
          </S.TextButton>
        </S.Loading>
      );
    if (board)
      return (
        <Session
          board={board}
          key={`${board.id}:${userId ?? 'guest'}:${refresh}`}
          onDaily={handleDaily}
          onPractice={handlePractice}
          onTutorial={handleTutorial}
          tutorial={tutorial}
        />
      );
    return (
      <S.Loading role="status">
        <Rocket aria-hidden color="#f4d585" size={38} />
        <p>Charting your star map…</p>
      </S.Loading>
    );
  };

  return (
    <S.Container>
      <S.Content>
        <S.TopLine>
          <S.Back to="/games">
            <ArrowLeft aria-hidden size={15} /> All games
          </S.Back>
          <S.Badge>
            <Sparkles aria-hidden size={13} /> {badge}
          </S.Badge>
        </S.TopLine>
        <S.Header>
          <div>
            <S.Eyebrow>A daily journey through the stars</S.Eyebrow>
            <h1>
              Startrail<span aria-hidden> ✦</span>
            </h1>
            <p>A handful of stars. One unbroken route. How much can you collect on your way home?</p>
          </div>
          <S.Modes aria-label="Choose your flight" role="group">
            <S.Mode aria-pressed={mode === 'daily'} onClick={handleDaily} type="button">
              <CalendarDays aria-hidden size={16} /> Daily
            </S.Mode>
            <S.Mode aria-pressed={mode === 'practice'} onClick={handlePractice} type="button">
              <Shuffle aria-hidden size={16} /> Practice
            </S.Mode>
            <S.Mode aria-pressed={tutorial} onClick={handleTutorial} type="button">
              <GraduationCap aria-hidden size={17} /> Learn
            </S.Mode>
          </S.Modes>
        </S.Header>
        {renderBody()}
      </S.Content>
    </S.Container>
  );
};

const Startrail = () => {
  const {hash, search} = useLocation();
  return (
    <Routes>
      <Route element={<Home />} path="/home" />
      <Route element={<Navigate replace to={{hash, pathname: '/startrail/home', search}} />} path="*" />
    </Routes>
  );
};

export default Startrail;
