import {useEffect, useId, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Castle,
  Check,
  Flag,
  Heart,
  LockKeyhole,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Swords,
} from 'lucide-react';

import {CharacterArt} from './Art';
import WorldSceneArt from './WorldSceneArt';

import './guest-battle-demo.css';

// An instructional excerpt, deliberately separate from the live game state.
// Steve and Frank each have 3 base Attack; both attack an undefended lane.
const company = [
  {name: 'Gary the Gnome', short: 'Gary', element: 'nature', attack: false},
  null,
  {name: 'Steve the Goose', short: 'Steve', element: 'water', attack: true},
  {
    name: 'Brenda and Her Cow',
    short: 'Brenda',
    element: 'nature',
    attack: false,
  },
] as const;
const opponents = [
  {
    name: 'Wally the Weather Watcher',
    short: 'Wally',
    element: 'lightning',
    attack: false,
  },
  {name: 'Frank the Tank', short: 'Frank', element: 'fire', attack: true},
  null,
  {name: 'Gary the Gnome', short: 'Gary', element: 'nature', attack: false},
] as const;
type DemoCharacter = NonNullable<(typeof company)[number] | (typeof opponents)[number]>;

const scenes = [
  {
    title: 'Place your heroes.',
    detail: 'Spend energy to place characters in any of four lanes. Steve spots an opening in lane 3.',
    label: 'Place characters',
    phase: 0,
    enemyHealth: 6,
    playerHealth: 9,
    duration: 4600,
  },
  {
    title: 'Give hidden orders.',
    detail: 'Guard the defended lanes. Send Steve to attack the open one. Your opponent makes a secret plan, too.',
    label: 'Choose orders',
    phase: 1,
    enemyHealth: 6,
    playerHealth: 9,
    duration: 4600,
  },
  {
    title: 'Reveal together.',
    detail: 'Both plans resolve at the same time. Steve attacks their open lane; Frank attacks yours.',
    label: 'Reveal both plans',
    phase: 2,
    enemyHealth: 6,
    playerHealth: 9,
    duration: 3600,
  },
  {
    title: 'Open lanes hit home.',
    detail: 'With no character in the way, each 3-Attack character deals 3 damage directly to the opposing fort.',
    label: 'Resolve the attacks',
    phase: 2,
    enemyHealth: 3,
    playerHealth: 6,
    duration: 4000,
  },
  {
    title: 'A new round. A new plan.',
    detail: 'Characters stay on the field. Choose fresh orders each round—and protect your own openings.',
    label: 'Plan the final round',
    phase: 1,
    enemyHealth: 3,
    playerHealth: 6,
    duration: 4400,
  },
  {
    title: 'One last exchange.',
    detail: 'Both sides commit to another attack. Steve has a clear path to the enemy fort again.',
    label: 'Reveal the final plans',
    phase: 2,
    enemyHealth: 3,
    playerHealth: 6,
    duration: 3400,
  },
  {
    title: 'Their fort falls. You win.',
    detail: 'Steve lands the final 3 damage. Your fort survives at 3 health. Bring theirs to zero to claim victory.',
    label: 'Your fort stands',
    phase: 3,
    enemyHealth: 0,
    playerHealth: 3,
    duration: 0,
  },
] as const;

function DemoFort({
  enemy = false,
  health,
  damaged = false,
  compact = false,
}: {
  enemy?: boolean;
  health: number;
  damaged?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={`guest-demo-fort ${enemy ? 'is-enemy' : 'is-player'} ${damaged ? 'is-damaged' : ''}`}>
      <div className="guest-demo-fort-art" aria-hidden="true">
        <WorldSceneArt filename={`${enemy ? 'enemy' : 'player'}-fort.png`} sizes={compact ? '70px' : '110px'} />
      </div>
      <div className="guest-demo-fort-info">
        <span>{enemy ? 'Enemy fort' : 'Your fort'}</span>
        <div
          className="guest-demo-health-track"
          role="meter"
          aria-label={`${enemy ? 'Enemy' : 'Your'} fort health`}
          aria-valuemin={0}
          aria-valuemax={25}
          aria-valuenow={health}
        >
          <span style={{width: `${(health / 25) * 100}%`}} />
        </div>
      </div>
      <strong className="guest-demo-health">
        <Heart size={compact ? 15 : 19} aria-hidden="true" />
        {health}
        <span>/ 25</span>
      </strong>
      {damaged && (
        <span className="guest-demo-damage" aria-hidden="true">
          −3
        </span>
      )}
    </div>
  );
}

function DemoCard({
  character,
  hidden = false,
  showOrder = true,
  arriving = false,
}: {
  character: DemoCharacter | null;
  hidden?: boolean;
  showOrder?: boolean;
  arriving?: boolean;
}) {
  if (!character) {
    return (
      <div className="guest-demo-empty">
        <span>
          Open
          <br />
          lane
        </span>
      </div>
    );
  }
  return (
    <div className={`guest-demo-card element-${character.element} ${arriving ? 'is-arriving' : ''}`}>
      <div className="guest-demo-portrait">
        <CharacterArt name={character.name} element={character.element} sizes="(max-width: 600px) 20vw, 150px" />
      </div>
      <span className="guest-demo-name" title={character.name}>
        {character.short}
      </span>
      {showOrder && (
        <span className={`guest-demo-order ${hidden ? 'is-hidden' : character.attack ? 'is-attack' : 'is-guard'}`}>
          {hidden ? (
            <LockKeyhole size={12} aria-hidden="true" />
          ) : character.attack ? (
            <Swords size={12} aria-hidden="true" />
          ) : (
            <Shield size={12} aria-hidden="true" />
          )}
          <span>{hidden ? 'Hidden' : character.attack ? 'Attack · 3' : 'Guard'}</span>
        </span>
      )}
    </div>
  );
}

function DemoBoard({
  compact = false,
  preview = false,
  scene = 1,
}: {
  compact?: boolean;
  preview?: boolean;
  scene?: number;
}) {
  const staticPreview = compact || preview;
  const frame = scenes[scene];
  const reveal = staticPreview || scene === 2 || scene === 3 || scene >= 5;
  const strike = !staticPreview && (scene === 3 || scene === 6);
  return (
    <div
      className={`guest-demo-board ${compact ? 'is-compact' : ''} ${reveal ? 'is-revealed' : ''} ${strike ? 'is-striking' : ''}`}
    >
      <DemoFort enemy health={staticPreview ? 25 : frame.enemyHealth} damaged={strike} compact={compact} />
      <div className="guest-demo-lanes">
        {company.map((character, index) => (
          <div
            className={`guest-demo-lane ${index === 2 ? 'is-your-opening' : ''} ${index === 1 ? 'is-enemy-opening' : ''}`}
            key={index}
          >
            <span className="guest-demo-lane-number">Lane {index + 1}</span>
            <DemoCard character={opponents[index]} hidden={!reveal} showOrder={staticPreview || scene > 0} />
            <div className="guest-demo-lane-path" aria-hidden="true">
              {index === 2 ? <ArrowUp /> : index === 1 ? <ArrowDown /> : <Shield />}
              {index === 2 && <span>{reveal ? 'Clear shot' : 'An opening'}</span>}
            </div>
            <DemoCard
              character={!staticPreview && scene === 0 && index === 2 ? null : character}
              showOrder={staticPreview || scene > 0}
              arriving={!staticPreview && scene === 1 && index === 2}
            />
          </div>
        ))}
      </div>
      <DemoFort health={staticPreview ? 25 : frame.playerHealth} damaged={strike} compact={compact} />
    </div>
  );
}

/** A static, lightweight first impression of the four-lane battlefield. */
export function GuestBattlePreview({expanded = false}: {expanded?: boolean}) {
  return (
    <figure className={`guest-battle-preview ${expanded ? 'is-expanded' : ''}`}>
      <div className="guest-preview-heading">
        <span>
          <Swords size={16} aria-hidden="true" /> Four lanes. One clever plan.
        </span>
        <span className="guest-preview-badge">The battlefield</span>
      </div>
      <DemoBoard compact={!expanded} preview />
      <figcaption>
        <Castle size={18} aria-hidden="true" />
        <span>
          Defend your lanes. Find an opening.
          <br />
          <strong>Bring their fort from 25 health to zero.</strong>
        </span>
      </figcaption>
    </figure>
  );
}

/** A bounded, silent tutorial; no game requests or real battle state. */
export default function GuestBattleDemo() {
  const id = useId();
  const container = useRef<HTMLElement>(null);
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(
    () => typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState === 'visible',
  );
  const frame = scenes[scene];
  const finished = scene === scenes.length - 1;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => {
      if (preference.matches) setPlaying(false);
    };
    preference.addEventListener('change', changed);
    const visibility = () => setPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', visibility);
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= 0.15), {
            threshold: 0.15,
          });
    if (container.current) observer?.observe(container.current);
    if (!observer) setInView(true);
    return () => {
      preference.removeEventListener('change', changed);
      document.removeEventListener('visibilitychange', visibility);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing || !inView || !pageVisible || finished) return;
    const timeout = window.setTimeout(() => {
      setScene((current) => Math.min(current + 1, scenes.length - 1));
      if (scene + 1 === scenes.length - 1) setPlaying(false);
    }, frame.duration);
    return () => window.clearTimeout(timeout);
  }, [playing, inView, pageVisible, finished, scene, frame.duration]);

  function next() {
    setPlaying(false);
    setScene((current) => Math.min(current + 1, scenes.length - 1));
  }

  function replay() {
    setScene(0);
    // Reduced-motion users can start playback explicitly using Play.
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  return (
    <section
      className={`guest-battle-demo ${playing && inView && pageVisible ? 'is-playing' : 'is-paused'}`}
      ref={container}
      aria-labelledby={`${id}-title`}
    >
      <header className="guest-demo-heading">
        <div>
          <span className="guest-demo-eyebrow">See a plan in action</span>
          <h2 id={`${id}-title`}>Small heroes. Decisive moves.</h2>
        </div>
        <p>
          A short example of the final two rounds.
          <br />
          Every battle starts with <strong>25 health per fort.</strong>
        </p>
      </header>
      <div className="guest-demo-stage">
        <div className="guest-demo-table">
          <div className="guest-demo-table-label">
            <span>
              <Swords size={16} aria-hidden="true" /> {scene < 4 ? 'Late battle' : 'Final round'}
            </span>
            <span>Illustrative battle</span>
          </div>
          <DemoBoard scene={scene} />
        </div>
        <div className="guest-demo-commentary">
          <ol className="guest-demo-progress" aria-label="The three parts of a round">
            {['Place your heroes', 'Give hidden orders', 'Reveal together'].map((label, index) => (
              <li
                key={label}
                className={frame.phase === index ? 'is-current' : frame.phase > index ? 'is-complete' : ''}
                aria-current={frame.phase === index ? 'step' : undefined}
              >
                <span>{frame.phase > index ? <Check size={15} aria-hidden="true" /> : index + 1}</span>
                {label}
              </li>
            ))}
          </ol>
          <div
            className={`guest-demo-explanation ${finished ? 'is-victory' : ''}`}
            aria-live={playing ? 'off' : 'polite'}
            aria-atomic="true"
          >
            <span className="guest-demo-scene-icon" aria-hidden="true">
              {finished ? (
                <Flag size={27} />
              ) : frame.phase === 0 ? (
                <Castle size={27} />
              ) : frame.phase === 1 ? (
                <LockKeyhole size={27} />
              ) : (
                <Swords size={27} />
              )}
            </span>
            <h3>{frame.title}</h3>
            <p>{frame.detail}</p>
            <span className="guest-demo-score-summary">
              Enemy fort: {frame.enemyHealth} / 25 · Your fort: {frame.playerHealth} / 25
            </span>
          </div>
          <div className="guest-demo-controls">
            <button
              type="button"
              className="guest-demo-play"
              onClick={() => {
                if (finished) replay();
                else setPlaying((current) => !current);
              }}
              aria-label={finished ? 'Replay battle example' : playing ? 'Pause battle example' : 'Play battle example'}
            >
              {finished ? (
                <RotateCcw size={17} aria-hidden="true" />
              ) : playing ? (
                <Pause size={17} aria-hidden="true" />
              ) : (
                <Play size={17} aria-hidden="true" />
              )}
              {finished ? 'Replay' : playing ? 'Pause' : 'Play'}
            </button>
            <button type="button" onClick={next} disabled={finished} aria-label="Show next battle step">
              Next step
              <SkipForward size={16} aria-hidden="true" />
            </button>
            {!finished && (
              <button
                type="button"
                className="guest-demo-restart"
                onClick={replay}
                aria-label="Restart battle example"
                title="Restart example"
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <span className="guest-demo-scene-count">
            {scene + 1} / {scenes.length} <span>· {frame.label}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
