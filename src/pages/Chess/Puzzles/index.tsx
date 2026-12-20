import {useEffect, useRef, useState} from 'react';
import {
  mdiArrowRight,
  mdiBookOpenPageVariantOutline,
  mdiChartLine,
  mdiCheckCircleOutline,
  mdiCloseCircleOutline,
  mdiFire,
  mdiPause,
  mdiPlay,
  mdiRestart,
  mdiTarget,
} from '@mdi/js';
import Icon from '@mdi/react';
import axios from 'axios';

import {getChessPuzzle, playChessPuzzle} from 'api/chess';
import GameSoundToggle from 'components/GameSoundToggle';
import useArcadeSounds from 'hooks/useArcadeSounds';
import {ChessPuzzle} from 'types/chess';

import Board from '../Board';
import {applyMove} from '../engine';
import {formatRatingDelta, getOpponent, SIDE_LABELS} from '../utils';

import * as S from './Styles';

type Mode = {type: 'attempt'} | {type: 'practice'; ply: number} | {type: 'review'; ply: number; playing: boolean};

const reviewCue = (theme: string) => {
  const cues: Record<string, string> = {
    'Back rank mate': 'Trace the attack along the back rank. Look for the squares the king needs to escape.',
    'Bishop mate': 'Follow the checking diagonal and see what stops the king from stepping off it.',
    'Discovered attack': 'Look for a piece moving out of the way to open an attack by a second piece.',
    'Knight mate': 'A knight’s check cannot be blocked. Look at what prevents a capture or escape.',
    'Pawn mate': 'Follow the pawn’s diagonal attack. Find what protects it from the king.',
    'Pawn promotion': 'Step back to the promotion and trace the new piece’s attack.',
    'Queen contact mate': 'The queen checks from beside the king. Find the piece protecting her.',
    'Quiet move': 'Find the move that sets up a forced mate without giving check.',
    'Rook mate': 'Trace the rook’s line and see what keeps the king from stepping away.',
    'Smothered mate': 'The knight jumps over the very pieces that trap the king.',
  };
  if (theme.endsWith('sacrifice')) return 'Step back to the sacrifice. See how the capture changes the defense.';
  return cues[theme] ?? 'Look at the squares around the king. Find what blocks or attacks each one.';
};

const Progress = ({practice, puzzle}: {practice: boolean; puzzle: ChessPuzzle}) => {
  const {delta, rating, training} = puzzle;
  const {daily_goal: goal, solved_today: solved, streak} = training;

  return (
    <S.Panel aria-label="Puzzle progress">
      <div>
        <S.Score aria-live="polite">
          <div>
            <span>Puzzle rating</span>
            <strong>
              {rating}
              {!practice && delta !== null && <S.Delta $negative={delta < 0}>{formatRatingDelta(delta)}</S.Delta>}
            </strong>
          </div>
          <div>
            <span>Solve streak</span>
            <strong>
              <Icon aria-hidden path={mdiFire} size="24px" />
              {streak}
            </strong>
          </div>
        </S.Score>
        <S.Goal>
          <div>
            {solved >= goal ? 'Daily goal reached' : 'Daily goal'}
            <strong>
              {solved} / {goal} solved
            </strong>
          </div>
          <S.Meter aria-hidden>
            {Array.from({length: goal}, (_, index) => (
              <span data-solved={index < solved} key={index} />
            ))}
          </S.Meter>
          <S.Small>Rated solves count toward your goal. Resets at midnight UTC.</S.Small>
        </S.Goal>
      </div>
      <S.TextLink to="/chess/progress?pool=puzzles">
        <Icon aria-hidden path={mdiChartLine} size="19px" />
        View puzzle history
        <Icon aria-hidden path={mdiArrowRight} size="16px" />
      </S.TextLink>
    </S.Panel>
  );
};

interface PuzzleProps {
  guest: boolean;
  initial: ChessPuzzle;
  load: (next: boolean) => void;
}

const Puzzle = ({guest, initial, load}: PuzzleProps) => {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  const [miss, setMiss] = useState('');
  const [mode, setMode] = useState<Mode>({type: 'attempt'});
  const [pending, setPending] = useState<string | null>(null);
  const [puzzle, setPuzzle] = useState(initial);
  const {playSound, soundEnabled, toggleSound} = useArcadeSounds('chess');
  const board = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const mounted = useRef(false);
  const restoreFocus = useRef(false);
  const {position, side, solution, status} = puzzle;
  const rated = puzzle.rated && !guest;
  const reviewing = mode.type === 'review';
  const ply = mode.type === 'attempt' ? puzzle.ply : mode.ply;
  const current = mode.type === 'attempt' ? position : solution![ply];
  const solved = mode.type === 'practice' ? ply === solution!.length - 1 : status === 'solved';
  const missed = mode.type === 'practice' ? !!miss : status === 'missed';
  const active = mode.type === 'practice' ? !solved : status === 'active';
  const canMove = active && !error && !confirming && !pending;
  const moving = pending && pending !== 'reveal' ? pending : null;
  const turn = reviewing && ply % 2 ? getOpponent(side) : side;
  const moveLabel = active ? `Move ${Math.floor(ply / 2) + 1}` : current.san;
  const boardLabel = reviewing ? 'Solution' : moveLabel;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (mode.type !== 'review' || !mode.playing || !solution) return;
    const next = mode.ply + 1;
    const timer = setTimeout(() => {
      setMode({playing: next < solution.length - 1, ply: next, type: 'review'});
    }, 900);
    return () => clearTimeout(timer);
  }, [mode, solution]);

  useEffect(() => {
    if (!canMove || !restoreFocus.current) return;
    restoreFocus.current = false;
    if (document.activeElement === document.body) {
      board.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus({preventScroll: true});
    }
  }, [canMove]);

  const handleMove = async (move: string) => {
    if (busy.current) return;
    busy.current = true;
    restoreFocus.current = !!board.current?.contains(document.activeElement);
    setConfirming(false);
    setPending(move);
    setMiss('');
    const reveal = move === 'reveal';
    const wrong = reveal ? '' : `${move.slice(0, 2)}–${move.slice(2)}`;
    if (!reveal) playSound('move');
    // Keep the player's move visible before animating a reply or returning a missed move.
    const slide = new Promise<void>((resolve) => {
      setTimeout(resolve, 330);
    });
    try {
      if (mode.type === 'practice' && solution) {
        await slide;
        if (!mounted.current) return;
        if (solution[ply + 1].move === move) {
          const next = Math.min(ply + 2, solution.length - 1);
          setMode({ply: next, type: 'practice'});
          playSound(next === solution.length - 1 ? 'win' : 'move');
        } else {
          setMiss(wrong);
          playSound('refuse');
        }
        return;
      }
      const [next] = await Promise.all([playChessPuzzle(puzzle, move), slide]);
      if (!mounted.current) return;
      setPuzzle(next);
      if (reveal) setMode({playing: true, ply: 0, type: 'review'});
      else if (next.status === 'missed') {
        setMiss(wrong);
        playSound('refuse');
      } else playSound(next.status === 'solved' ? 'win' : 'move');
    } catch (reason) {
      if (!mounted.current) return;
      if (axios.isAxiosError(reason) && [404, 409].includes(reason.response?.status ?? 0)) {
        load(false);
      } else setError(true);
    } finally {
      busy.current = false;
      setPending(null);
    }
  };

  const practice = () => {
    setMiss('');
    setMode({ply: 0, type: 'practice'});
    restoreFocus.current = true;
  };

  const review = (index = 0, playing = true) => {
    setMode({playing, ply: index, type: 'review'});
  };

  const renderActions = () => {
    if (error) {
      return (
        <>
          <S.Error role="alert">We couldn’t confirm your move. Reload your puzzle to see the saved position.</S.Error>
          <S.Button onClick={() => load(false)} type="button">
            Reload puzzle
          </S.Button>
        </>
      );
    }

    if (confirming) {
      return (
        <>
          <S.Detail role="alert">
            Revealing the solution counts as a miss. It resets your streak and can lower your puzzle rating.
          </S.Detail>
          <S.Controls>
            <S.Button onClick={() => setConfirming(false)} type="button">
              Keep trying
            </S.Button>
            <S.Button $secondary onClick={() => handleMove('reveal')} type="button">
              Reveal anyway
            </S.Button>
          </S.Controls>
        </>
      );
    }

    const retry = !active && status === 'missed' && mode.type !== 'practice';
    return (
      <>
        {reviewing && solution && (
          <S.Line aria-label="Solution moves" role="group">
            <button
              aria-label={mode.playing ? 'Pause solution' : 'Play solution'}
              onClick={() => review(ply === solution.length - 1 ? 0 : ply, !mode.playing)}
              type="button"
            >
              <Icon aria-hidden path={mode.playing ? mdiPause : mdiPlay} size="19px" />
            </button>
            {solution.map((step, index) => (
              <button
                aria-current={index === ply ? 'step' : undefined}
                key={index}
                onClick={() => review(index, false)}
                type="button"
              >
                {step.san ?? 'Start'}
              </button>
            ))}
          </S.Line>
        )}
        <S.Controls>
          {retry && (
            <S.Button onClick={practice} type="button">
              <Icon aria-hidden path={mdiRestart} size="18px" />
              Retry unrated
            </S.Button>
          )}
          {(!active || mode.type === 'practice') && (
            <S.Button $secondary={retry || active} disabled={!!pending} onClick={() => load(true)} type="button">
              Next puzzle
              <Icon aria-hidden path={mdiArrowRight} size="18px" />
            </S.Button>
          )}
          {!reviewing && (
            <S.Button
              $secondary
              disabled={!!pending}
              onClick={() => {
                if (solution) review();
                else if (rated) setConfirming(true);
                else handleMove('reveal');
              }}
              type="button"
            >
              <Icon aria-hidden path={mdiBookOpenPageVariantOutline} size="18px" />
              {solved ? 'Review solution' : 'Show solution'}
            </S.Button>
          )}
        </S.Controls>
      </>
    );
  };

  const renderFeedback = () => {
    if (reviewing)
      return (
        <S.Verdict>
          <strong>Solution · {puzzle.theme}</strong>
          <S.Detail>
            {current.move ? `${SIDE_LABELS[getOpponent(turn)]} played ${current.san}.` : 'Starting position.'}{' '}
            {ply === solution!.length - 1 ? reviewCue(puzzle.theme) : 'Select a move to study the board.'}
          </S.Detail>
        </S.Verdict>
      );
    if (solved)
      return (
        <S.Verdict>
          <strong>
            <Icon aria-hidden path={mdiCheckCircleOutline} size="22px" />
            Puzzle solved!
          </strong>
          <S.Detail>
            {puzzle.theme} · {current.san}
            {mode.type === 'practice' && ' · Unrated retry'}
          </S.Detail>
        </S.Verdict>
      );
    if (missed)
      return (
        <S.Verdict $missed>
          <strong>
            <Icon aria-hidden path={mdiCloseCircleOutline} size="22px" />
            {miss ? `${miss} missed it` : 'Puzzle missed'}
          </strong>
          <S.Detail>
            {active ? 'Try another move on the board.' : 'Try again for practice or step through the solution.'}
          </S.Detail>
        </S.Verdict>
      );
    return (
      <S.Verdict>
        <strong>
          <Icon aria-hidden path={mdiTarget} size="21px" />
          {ply ? 'Good move. Keep going!' : 'Find the best move'}
        </strong>
        <S.Detail>
          {ply
            ? `${SIDE_LABELS[getOpponent(side)]} replied with ${current.san}. `
            : 'Select a piece to see its legal moves. '}
          {mode.type === 'practice' || !rated
            ? 'Practice won’t change your rating.'
            : 'Only your first attempt is rated.'}
        </S.Detail>
      </S.Verdict>
    );
  };

  return (
    <S.Grid>
      <S.Heading>
        <div>
          <span>
            {rated && mode.type === 'attempt' ? 'Rated puzzle' : 'Puzzle practice'} · {puzzle.difficulty}
          </span>
          <h1>{puzzle.goal}</h1>
        </div>
        <S.SoundControls>
          <GameSoundToggle onToggle={toggleSound} soundEnabled={soundEnabled} />
        </S.SoundControls>
      </S.Heading>
      <S.Table ref={board}>
        <S.Challenge>
          <strong>
            <S.SideDot $white={side === 'white'} />
            {active ? `${SIDE_LABELS[side]} to move` : `Playing as ${SIDE_LABELS[side]}`}
          </strong>
          <span>{pending ? 'Checking…' : boardLabel}</span>
        </S.Challenge>
        <Board
          board={moving ? applyMove(current.board, moving).board : current.board}
          check={moving ? null : current.check}
          lastMove={moving ?? current.move ?? undefined}
          legalMoves={current.legal_moves}
          onMove={canMove ? handleMove : undefined}
          perspective={side}
        />
      </S.Table>
      <S.Panel>
        <div aria-live="polite">{renderFeedback()}</div>
        {renderActions()}
      </S.Panel>
      {guest ? (
        <S.Panel>
          <S.Detail>Sign in to earn a puzzle rating and save your progress.</S.Detail>
          <S.AuthButtons />
        </S.Panel>
      ) : (
        <Progress practice={mode.type === 'practice'} puzzle={puzzle} />
      )}
    </S.Grid>
  );
};

const Puzzles = ({guest = false}: {guest?: boolean}) => {
  const [error, setError] = useState(false);
  const [puzzle, setPuzzle] = useState<ChessPuzzle | null>(null);
  const [request, setRequest] = useState({next: false});

  useEffect(() => {
    const controller = new AbortController();
    getChessPuzzle(request.next, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPuzzle(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [request]);

  const load = (next: boolean) => {
    setError(false);
    setPuzzle(null);
    setRequest({next});
  };

  if (error)
    return (
      <S.Status role="alert">
        We couldn’t load your puzzle.
        <S.Button onClick={() => load(request.next)} type="button">
          Try again
        </S.Button>
      </S.Status>
    );

  if (!puzzle)
    return (
      <S.Grid aria-label="Loading puzzle…" role="status">
        <S.Table>
          <S.Skeleton />
        </S.Table>
        <S.Detail>Setting the board…</S.Detail>
      </S.Grid>
    );

  return <Puzzle guest={guest} initial={puzzle} load={load} />;
};

export default Puzzles;
