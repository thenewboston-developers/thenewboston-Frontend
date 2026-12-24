import {MouseEvent, PointerEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Play, Volume2, VolumeX, Zap} from 'lucide-react';

import {useRequireAuthentication} from 'hooks';
import {analyticsArea} from 'utils/analyticsAttributes';

import Board from '../Board';
import {CHAIN_STEP, MAX_MULTIPLIER, MAX_SPARKS} from '../engine/flight';
import {Game, Hud, Landing} from '../game/Game';
import {Sound} from '../game/sound';
import Hangar from '../Hangar';
import Results from '../Results';
import {getFlags, getGhosts, getRival} from '../rivals';
import Share from '../Share';
import {CoinDot} from '../Styles';
import useCometline, {Outcome} from '../useCometline';
import {getTimeLeft} from '../words';

import * as S from './Styles';

interface Result {
  // The best score before this flight, to tell whether it is a new one
  best: number;
  landing: Landing;
  outcome: Outcome;
  sky: string;
}

// A press meant for the flight that just ended must not skip its result
const RESULT_GUARD_MS = 400;
const INTERACTIVE = 'a, button, input, select, textarea, [role="dialog"], [data-overlay]';

const EMPTY_HUD: Hud = {
  chain: 0,
  coins: 0,
  lingering: false,
  multiplier: 1,
  phase: 'ready',
  score: 0,
  sparks: 1,
  stars: 0,
};

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const Home = () => {
  const [hud, setHud] = useState<Hud>(EMPTY_HUD);
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<Result | null>(null);
  const [sharing, setSharing] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const {failed, guestBest, isAuthenticated, land, load, setHangar, today} = useCometline();
  const gameRef = useRef<Game | null>(null);
  const landedAt = useRef(0);
  const landingRef = useRef<(landing: Landing) => void>(() => undefined);
  const requireAuthentication = useRequireAuthentication();
  const sound = useMemo(() => new Sound(), []);
  const best = today?.you?.score ?? guestBest?.score ?? 0;
  const flying = today?.hangar.flying;
  const hasSky = !!today;
  const seed = today?.sky.seed;
  const skyOver = !!today && now >= new Date(today.sky.ends_at).getTime();

  useEffect(() => {
    landingRef.current = async (landing) => {
      if (!today) return;
      const sky = today.sky.date;
      landedAt.current = performance.now();
      setResult({best, landing, outcome: {state: isAuthenticated ? 'saving' : 'guest'}, sky});
      if (landing.score > best && best > 0) sound.record();
      const outcome = await land(landing, sky);
      setResult((current) => (current?.landing === landing ? {...current, outcome} : current));
    };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || seed === undefined) return undefined;
    const game = new Game(canvas, seed, {
      onHud: setHud,
      onLanding: (landing) => landingRef.current(landing),
      reducedMotion: prefersReducedMotion(),
      sound,
    });
    gameRef.current = game;
    game.start();
    const observer = new ResizeObserver(() => game.resize());
    observer.observe(canvas);
    // Looking away, at another tab or another window, never costs a flight
    const handleAway = () => game.pause();
    document.addEventListener('visibilitychange', handleAway);
    window.addEventListener('blur', handleAway);
    return () => {
      document.removeEventListener('visibilitychange', handleAway);
      window.removeEventListener('blur', handleAway);
      observer.disconnect();
      game.destroy();
      gameRef.current = null;
    };
  }, [seed, sound]);

  useEffect(() => {
    if (!today) return;
    gameRef.current?.setRivals(getGhosts(today, guestBest), getFlags(today));
  }, [guestBest, today]);

  useEffect(() => {
    if (flying) gameRef.current?.setComet(flying);
  }, [flying, hasSky]);

  useEffect(() => {
    setSoundOn(sound.enabled);
    return () => sound.close();
  }, [sound]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(clock);
  }, []);

  // A new sky rises at midnight, but never in the middle of a flight
  useEffect(() => {
    if (skyOver && hud.phase === 'ready' && !result) load();
  }, [hud.phase, load, result, skyOver]);

  const flyAgain = useCallback(() => {
    setResult(null);
    gameRef.current?.restart();
  }, []);

  const press = useCallback(() => {
    if (result) {
      if (performance.now() - landedAt.current > RESULT_GUARD_MS) flyAgain();
      return;
    }
    gameRef.current?.tap();
  }, [flyAgain, result]);

  const toggleSound = useCallback(() => {
    sound.setEnabled(!sound.enabled);
    setSoundOn(sound.enabled);
  }, [sound]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || (event.target as Element | null)?.closest?.(INTERACTIVE)) {
        return;
      }
      if (event.code === 'Space' || event.code === 'Enter' || event.code === 'ArrowUp') {
        event.preventDefault();
        if (!event.repeat) press();
      } else if (event.key.toLowerCase() === 'm' && !event.repeat) {
        toggleSound();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [press, toggleSound]);

  // After a flight only a whole click counts, so swiping down to the leaderboard does not start the next one
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (result && !(event.target as Element).closest(INTERACTIVE)) press();
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (result || event.button !== 0 || !event.isPrimary || (event.target as Element).closest(INTERACTIVE)) return;
    // Pressing the game takes the focus from any button, so the space bar flies the comet again
    (document.activeElement as HTMLElement | null)?.blur?.();
    press();
  };

  const renderHud = () => {
    const pips = hud.multiplier >= MAX_MULTIPLIER ? CHAIN_STEP : hud.chain % CHAIN_STEP;
    return (
      <>
        <S.ScoreBox>
          <S.Score>{hud.score.toLocaleString()}</S.Score>
          <S.ScoreNote>{hud.stars === 1 ? '1 star' : `${hud.stars} stars`}</S.ScoreNote>
          <S.Chain $breaking={hud.lingering} $on={hud.chain > 0}>
            ×{hud.multiplier}
            <S.Pips aria-hidden="true">
              {Array.from({length: CHAIN_STEP}, (_, index) => (
                <S.Pip $on={index < pips} key={index} />
              ))}
            </S.Pips>
          </S.Chain>
        </S.ScoreBox>
        <S.Tools>
          <S.Chip aria-label={`${hud.coins} coins`}>
            <CoinDot />
            <S.ChipNumber>{hud.coins}</S.ChipNumber>
          </S.Chip>
          <S.Chip aria-label={`${hud.sparks} sparks`} title="Sparks: tap in open sky to turn to the nearest star">
            {Array.from({length: MAX_SPARKS}, (_, index) => (
              <S.Spark $on={index < hud.sparks} aria-hidden="true" as={Zap} key={index} size={15} />
            ))}
          </S.Chip>
          <S.IconButton
            aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
            aria-pressed={soundOn}
            onClick={toggleSound}
            title={soundOn ? 'Turn sound off (M)' : 'Turn sound on (M)'}
            type="button"
          >
            {soundOn ? <Volume2 aria-hidden="true" size={18} /> : <VolumeX aria-hidden="true" size={18} />}
          </S.IconButton>
        </S.Tools>
      </>
    );
  };

  const renderReady = () => {
    if (!today || result || hud.phase !== 'ready') return null;
    const rival = getRival(today, guestBest);
    let goal = 'Be the first to fly this sky';
    if (rival) goal = `Beat ${rival.user.username}: ${rival.score.toLocaleString()} points`;
    else if (today.you) goal = `You lead with ${today.you.score.toLocaleString()} points`;
    else if (guestBest) goal = `Your best: ${guestBest.score.toLocaleString()} points`;
    return (
      <S.Ready>
        <S.SkyNumber>Today’s sky, #{today.sky.number}</S.SkyNumber>
        <S.SkyName>{today.sky.name}</S.SkyName>
        <S.Goal>{goal}</S.Goal>
        <S.Prompt>
          <S.PromptTitle>Tap to let go</S.PromptTitle>
          <S.PromptNote>Leave the ring and reach the next star</S.PromptNote>
        </S.Prompt>
      </S.Ready>
    );
  };

  const renderStatus = () => {
    if (today) return null;
    return (
      <S.Status role="status">
        <S.SkyName>Cometline</S.SkyName>
        {failed ? (
          <>
            <S.Goal>The sky did not load. Check your connection.</S.Goal>
            <S.Retry onClick={() => load()} type="button">
              Try again
            </S.Retry>
          </>
        ) : (
          <S.Goal>Raising today’s sky</S.Goal>
        )}
      </S.Status>
    );
  };

  return (
    <S.Container {...analyticsArea('cometline')}>
      <S.Layout>
        <S.Stage
          $flying={hud.phase === 'flying'}
          aria-label="Cometline game"
          onClick={handleClick}
          onPointerDown={handlePointerDown}
        >
          <S.Canvas
            aria-label="A comet circling a star. Press space, click or tap to let go and fly to the next star."
            ref={canvasRef}
            role="img"
          />
          {today && renderHud()}
          {renderReady()}
          {renderStatus()}
          {hud.phase === 'paused' && (
            <S.Paused>
              <Play aria-hidden="true" size={34} />
              <S.PromptTitle>Paused</S.PromptTitle>
              <S.PromptNote>Tap to fly on</S.PromptNote>
            </S.Paused>
          )}
          {result && today && (
            <Results
              best={result.best}
              landing={result.landing}
              onAgain={flyAgain}
              onShare={() => setSharing(true)}
              onSignIn={() => requireAuthentication('keep your coins and join the leaderboard')}
              outcome={result.outcome}
              today={today}
            />
          )}
        </S.Stage>
        <S.Panel aria-label="Today in Cometline">
          <S.SkyCard>
            <div>
              <S.CardLabel>Sky #{today?.sky.number ?? 1}</S.CardLabel>
              <S.CardTitle>{today?.sky.name ?? 'Cometline'}</S.CardTitle>
            </div>
            <S.Countdown>
              <span>New sky in</span>
              <strong>{today ? getTimeLeft(today.sky.ends_at, now) : '–'}</strong>
            </S.Countdown>
          </S.SkyCard>
          <Board guestBest={guestBest} isAuthenticated={isAuthenticated} today={today} />
          <Hangar isAuthenticated={isAuthenticated} onChange={setHangar} today={today} />
          <S.Rules aria-labelledby="cometline-rules">
            <S.RulesTitle id="cometline-rules">How to fly</S.RulesTitle>
            <ul>
              <li>Tap, click or press space to let go of a star. Fly into the next ring to catch it.</li>
              <li>Leave each star within one lap to keep your chain. Every four stars raise your points, up to ×5.</li>
              <li>Fly past a star and it counts double. Skim the edge of a ring for a graze bonus.</li>
              <li>
                Missing? Tap again in open sky to use a spark, which turns you to the nearest star. 10 coins earn one.
              </li>
              <li>Stay clear of the red holes, and leave before a star burns out.</li>
            </ul>
          </S.Rules>
        </S.Panel>
      </S.Layout>
      {sharing && result && today && <Share close={() => setSharing(false)} landing={result.landing} today={today} />}
    </S.Container>
  );
};

export default Home;
