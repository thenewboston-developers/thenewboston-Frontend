import {memo, ReactNode, useEffect, useRef} from 'react';

import {CasinoBet} from 'types/casino';
import {getPlinkoRules, PLINKO_RULES} from 'utils/plinkoRules';

import * as S from './Styles';
import {
  BEAM_DURATION,
  beamPosition,
  CENTER,
  crystalPoint,
  crystalRadius,
  EXIT_RADIUS,
  exitColor,
  isPlinkoResult,
  pathPoints,
  Point,
} from './utils';

interface BoardProps {
  animate: boolean;
  bets: CasinoBet[];
  lastBet: CasinoBet | null;
  onComplete(bet: CasinoBet): void;
  onTurn(row: number): void;
  rulesVersion?: number;
}

interface BeamProps {
  animate: boolean;
  bet: CasinoBet;
  onComplete(bet: CasinoBet): void;
  onTurn(row: number): void;
}

const coordinates = (points: Point[]) => points.map(({x, y}) => `${x},${y}`).join(' ');

// Each wager keeps its own animation clock across launches and sound toggles.
const Beam = ({animate, bet, onComplete, onTurn}: BeamProps) => {
  const beam = useRef<SVGCircleElement>(null);
  const callbacks = useRef({onComplete, onTurn});
  const completed = useRef(false);
  const trail = useRef<SVGPolylineElement>(null);
  callbacks.current = {onComplete, onTurn};

  useEffect(() => {
    if (completed.current || !isPlinkoResult(bet)) return undefined;
    const finish = () => {
      if (completed.current) return;
      completed.current = true;
      callbacks.current.onComplete(bet);
    };
    if (!animate) {
      finish();
      return undefined;
    }
    const route = pathPoints(bet.result.path);
    let frame: number;
    let lastTurn = 0;
    let started: number | null = null;
    const tick = (now: number) => {
      if (started === null) started = now;
      const progress = Math.min(1, (now - started) / BEAM_DURATION);
      const position = beamPosition(route, progress);
      beam.current?.setAttribute('cx', String(position.x));
      beam.current?.setAttribute('cy', String(position.y));
      const step = Math.floor(progress * (route.length - 1));
      trail.current?.setAttribute('points', coordinates([...route.slice(0, step + 1), position]));
      // Skip missed tones when a hidden tab resumes.
      if (step > lastTurn && progress < 1) callbacks.current.onTurn(step - 1);
      lastTurn = step;
      if (progress < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, bet]);

  return (
    <g data-beam-id={bet.request_id}>
      <polyline fill="none" ref={trail} stroke="#fff0a8" strokeLinejoin="round" strokeWidth="4" />
      <circle
        cx={CENTER}
        cy={CENTER}
        fill="#fffde9"
        r="7.5"
        ref={beam}
        stroke="#ffde6c"
        strokeWidth="2"
        style={{filter: 'drop-shadow(0 0 7px #ffd04f)'}}
      />
    </g>
  );
};

const Lattice = memo(({turns}: {turns: number}) => {
  const crystals = Array.from({length: turns + 1}, (_, ring) =>
    Array.from({length: ring + 1}, (__, slot) => {
      const point = crystalPoint(turns, ring, slot);
      const links =
        ring === turns
          ? [point, crystalPoint(turns, ring, slot, EXIT_RADIUS)]
          : [crystalPoint(turns, ring + 1, slot), point, crystalPoint(turns, ring + 1, slot + 1)];
      return {...point, links: `M${coordinates(links)}`, ring, slot};
    }),
  ).flat();

  return (
    <>
      <defs>
        <linearGradient id="lumen-spectrum">
          <stop offset="0" stopColor="#5fe7ff" />
          <stop offset="0.5" stopColor="#8fb4ff" />
          <stop offset="1" stopColor="#cb8aff" />
        </linearGradient>
        <radialGradient id="lumen-source">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.32" stopColor="#ffe993" />
          <stop offset="1" stopColor="#ffc663" stopOpacity="0" />
        </radialGradient>
        <g id="lumen-crystal">
          <path d="M-5 -7 L7 0 -5 7Z" fill="currentColor" stroke="currentColor" strokeLinejoin="round" />
          <path d="M-5 -7 L7 0 -1 0Z" fill="#fff" opacity="0.9" />
          <path d="M-5 7 L7 0 -1 0Z" fill="#332674" opacity="0.6" />
        </g>
      </defs>
      <g fill="none" stroke="url(#lumen-spectrum)">
        <circle cx={CENTER} cy={CENTER} opacity="0.24" r={EXIT_RADIUS} strokeDasharray="2 6" strokeWidth="4" />
        <circle cx={CENTER} cy={CENTER} opacity="0.5" r="267" />
        {Array.from({length: turns / 2}, (_, index) => (
          <circle
            cx={CENTER}
            cy={CENTER}
            key={index}
            opacity="0.22"
            r={crystalRadius(turns, index * 2 + 2)}
            strokeWidth="2"
          />
        ))}
        <path d={crystals.map(({links}) => links).join(' ')} opacity="0.3" strokeWidth="1.5" />
      </g>
      {crystals.map(({ring, slot, x, y}, index) => (
        <use
          color={(ring + slot) % 2 ? '#5fe7ff' : '#d59aff'}
          href="#lumen-crystal"
          key={index}
          transform={`translate(${x} ${y}) scale(${0.7 + (0.5 * ring) / turns})`}
        />
      ))}
      <circle cx={CENTER} cy={CENTER} fill="url(#lumen-source)" r="24" />
      <path d="M350 331 L354 346 369 350 354 354 350 369 346 354 331 350 346 346Z" fill="#fffce1" />
    </>
  );
});

interface CircuitProps {
  children?: ReactNode;
  label: string;
  path?: number[];
  rules?: (typeof PLINKO_RULES)[1];
  turns: number;
}

// The free puzzle uses the same optics without any casino amounts or receipt data.
export const Circuit = ({children, label, path, rules, turns}: CircuitProps) => {
  const exit = path?.reduce((sum, direction) => sum + direction, 0);
  return (
    <svg aria-label={label} role="img" viewBox="0 0 700 700">
      <Lattice turns={turns} />
      {path && (
        <polyline
          fill="none"
          points={coordinates(pathPoints(path))}
          stroke="#ffe281"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="5"
          style={{filter: 'drop-shadow(0 0 4px #ffbb59)'}}
        />
      )}
      {Array.from({length: turns + 1}, (_, slot) => {
        const {x, y} = crystalPoint(turns, turns, slot, EXIT_RADIUS);
        const multiplier = rules?.multipliers[slot];
        const selected = exit === slot;
        return (
          <g data-selected={selected || undefined} key={slot} textAnchor="middle" transform={`translate(${x} ${y})`}>
            <title>
              {rules
                ? `Exit ${slot + 1}: ${multiplier}× total return, ${((rules.weights[slot] / rules.bound) * 100).toFixed(3)}% chance`
                : `Exit ${slot + 1}`}
            </title>
            <path
              d="M-29 -28 H29 L40 -15 V15 L29 28 H-29 L-40 15 V-15Z"
              fill={selected ? '#ffe281' : exitColor(multiplier ?? 1)}
              stroke={selected ? '#fff' : '#b5c0ff'}
              strokeWidth={selected ? 4 : 1}
            />
            <g fill={multiplier !== undefined && multiplier < 1 && !selected ? '#eef3ff' : '#141233'} fontWeight="800">
              <text fontSize={rules ? 15 : 26} y={rules ? -7 : 9}>
                {slot + 1}
              </text>
              {rules && (
                <text fontSize="21" y="17">
                  {multiplier}×
                </text>
              )}
            </g>
          </g>
        );
      })}
      {children}
    </svg>
  );
};

const Board = ({animate, bets, lastBet, onComplete, onTurn, rulesVersion = 1}: BoardProps) => {
  const rules = getPlinkoRules(rulesVersion) ?? PLINKO_RULES[1];
  return (
    <S.Board aria-busy={bets.length > 0} aria-label="Lumen Switchback board">
      <Circuit
        label={`${rules.rows} turns through crystals to ${rules.rows + 1} payout exits`}
        path={isPlinkoResult(lastBet) ? lastBet.result.path : undefined}
        rules={rules}
        turns={rules.rows}
      >
        {bets.filter(isPlinkoResult).map((bet) => (
          <Beam animate={animate} bet={bet} key={bet.request_id} onComplete={onComplete} onTurn={onTurn} />
        ))}
      </Circuit>
    </S.Board>
  );
};

export default Board;
