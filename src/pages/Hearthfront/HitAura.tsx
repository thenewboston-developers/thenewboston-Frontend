import {type CSSProperties, useMemo} from 'react';

import type {AttackStrike} from './attackPresentation';
import type {AttackElement} from './sound';

import './hit-aura.css';

/** The recipient's border box, in the attack overlay's pixel coordinates. */
export interface HitBox {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

interface EdgePoint {
  x: number;
  y: number;
  /** Outward normal. */
  nx: number;
  ny: number;
  /** Clockwise position around the border, from 0 to 1. */
  along: number;
}
type Point = [number, number];
type Random = () => number;

const FADE_OUT_MS = 260;
const VINE_GROWTH_MS = 520;
const LEAF_PATH = 'M0 0C3.6-2.6 4.6-7.6 0-12.5C-4.6-7.6-3.6-2.6 0 0Z';

// Seeded by the box and element, so hit ticks and resizes keep the same shapes.
function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Walks the rounded border clockwise from the top edge. */
function border(width: number, height: number, radius: number) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const across = width - 2 * r;
  const down = height - 2 * r;
  const arc = (Math.PI * r) / 2;
  const lengths = [across, arc, down, arc, across, arc, down, arc];
  const perimeter = 2 * (across + down) + 4 * arc;
  const centers: Point[] = [
    [width - r, r],
    [width - r, height - r],
    [r, height - r],
    [r, r],
  ];
  const at = (distance: number): EdgePoint => {
    let rest = ((distance % perimeter) + perimeter) % perimeter;
    const along = rest / perimeter;
    let index = 0;
    while (index < 7 && rest > lengths[index]) rest -= lengths[index++];
    const t = lengths[index] ? rest / lengths[index] : 0;
    if (index % 2) {
      const corner = (index - 1) / 2;
      const angle = (corner + t - 1) * (Math.PI / 2);
      const [cx, cy] = centers[corner];
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      return {x: cx + nx * r, y: cy + ny * r, nx, ny, along};
    }
    if (index === 0) return {x: r + t * across, y: 0, nx: 0, ny: -1, along};
    if (index === 2) return {x: width, y: r + t * down, nx: 1, ny: 0, along};
    if (index === 4) return {x: width - r - t * across, y: height, nx: 0, ny: 1, along};
    return {x: 0, y: height - r - t * down, nx: -1, ny: 0, along};
  };
  return {perimeter, at};
}
type Border = ReturnType<typeof border>;

function spaced(shape: Border, spacing: number, random?: Random) {
  const count = Math.max(8, Math.round(shape.perimeter / spacing));
  return Array.from({length: count}, (_, index) =>
    shape.at(((index + 0.5 + (random ? (random() - 0.5) * 0.6 : 0)) * shape.perimeter) / count),
  );
}

const svgPoint = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** A closed stroke that follows the border at a varying outward offset. */
function outline(shape: Border, step: number, offset: (point: EdgePoint, index: number) => number) {
  const count = Math.max(12, Math.round(shape.perimeter / step));
  const points = Array.from({length: count}, (_, index): Point => {
    const point = shape.at((index * shape.perimeter) / count);
    const amount = offset(point, index);
    return [point.x + point.nx * amount, point.y + point.ny * amount];
  });
  const length = points.reduce((total, [x, y], index) => {
    const [px, py] = points[(index || points.length) - 1];
    return total + Math.hypot(x - px, y - py);
  }, 0);
  return {d: `M${points.map(svgPoint).join('L')}Z`, length};
}

function wave(shape: Border, base: number, amplitude: number, wavelength: number, phase = 0) {
  const cycles = Math.max(4, Math.round(shape.perimeter / wavelength));
  return outline(shape, 4, ({along}) => base + amplitude * Math.sin(2 * Math.PI * cycles * along + phase));
}

const degrees = (x: number, y: number) => (Math.atan2(y, x) * 180) / Math.PI;

/** A tongue of flame with its base at the origin and its tip pointing up. */
function flamePath(width: number, height: number) {
  const [w, h] = [width / 2, height].map((value) => +value.toFixed(1));
  const [shoulder, waist] = [+(h * 0.36).toFixed(1), +(h * 0.52).toFixed(1)];
  const neck = +(w * 0.24).toFixed(1);
  return `M${-w} 0C${-w} ${-shoulder} ${-neck} ${-waist} 0 ${-h}C${neck} ${-waist} ${w} ${-shoulder} ${w} 0Q0 ${+(h * 0.26).toFixed(1)} ${-w} 0Z`;
}

function buildAura(element: AttackElement, width: number, height: number, radius: number, strikes: number) {
  const shape = border(width, height, radius);
  const seed = (Math.round(width) * 73856093) ^ (Math.round(height) * 19349663) ^ (element.charCodeAt(0) * 83492791);
  const random = seeded(seed);
  // Full size around desktop cards and forts; smaller around phone-sized ones.
  const scale = Math.min(1, Math.max(0.65, Math.sqrt(width * height) / 200));
  // Each strike has its own seed, so earlier bursts never change shape.
  const perStrike = <T,>(count: number, make: (random: Random) => T) =>
    Array.from({length: strikes}, (_, strike) => {
      const local = seeded(seed + 7919 * (strike + 1));
      return Array.from({length: count}, () => make(local));
    });

  if (element === 'fire') {
    // Dense enough to overlap, capped so wide forts stay light to animate.
    const flames = spaced(shape, Math.max(10 * scale, shape.perimeter / 110), random).map((point) => {
      const lower = point.ny > 0.5;
      const length = scale * (lower ? 8 + random() * 5 : point.ny < -0.5 ? 16 + random() * 14 : 12 + random() * 9);
      // Tongues rise along the sides; the lower edge only licks outward.
      const dx = point.nx;
      const dy = point.ny - (lower ? 0 : 0.6);
      const norm = Math.hypot(dx, dy) || 1;
      return {
        // A third of each tongue sits inside, so the border itself burns.
        x: point.x - (dx / norm) * length * 0.3,
        y: point.y - (dy / norm) * length * 0.3,
        rotate: degrees(dx, dy) + 90,
        path: flamePath((12 + random() * 5) * scale, length),
        core: flamePath((5.5 + random() * 2) * scale, length * 0.55),
        style: {
          '--flicker': `${130 + random() * 110}ms`,
          '--flicker-delay': `${-random() * 400}ms`,
          '--ignite-delay': `${random() * 110}ms`,
        } as CSSProperties,
      };
    });
    const embers = spaced(shape, shape.perimeter / 18, random).map((point) => ({
      x: point.x,
      y: point.y,
      r: 1 + random() * 1.2,
      style: {
        '--dx': `${(point.nx * 8 + (random() - 0.5) * 10) * scale}px`,
        '--dy': `${(point.ny * 6 - 16 - random() * 12) * scale}px`,
        '--ember-duration': `${520 + random() * 360}ms`,
        '--ember-delay': `${-random() * 900}ms`,
      } as CSSProperties,
    }));
    return {kind: 'fire' as const, flames, embers};
  }

  if (element === 'lightning') {
    const arcs = [0, 1, 2].map(
      () =>
        outline(shape, 8, (_, index) => scale * (1.5 + (random() - 0.5) * 9 + (index % 4 ? 0 : (random() - 0.5) * 12)))
          .d,
    );
    // Each strike throws zigzag bolts outward from the border, with a fork.
    const zigzag = (from: Point, angle: number, segments: number, local: Random) => {
      const bolt: Point[] = [from];
      for (let segment = 0; segment < segments; segment++) {
        const [x, y] = bolt[bolt.length - 1];
        const turn = (segment % 2 ? 1 : -1) * (0.3 + local() * 0.5);
        const length = (6 + local() * 5) * scale;
        bolt.push([x + Math.cos(angle + turn) * length, y + Math.sin(angle + turn) * length]);
      }
      return bolt;
    };
    const sparks = perStrike(4, (local) => {
      const point = shape.at(local() * shape.perimeter);
      const outward = Math.atan2(point.ny, point.nx);
      const bolt = zigzag([point.x, point.y], outward, 4, local);
      const fork = zigzag(bolt[1], outward + (local() < 0.5 ? -1 : 1) * 0.8, 2, local);
      return `M${bolt.map(svgPoint).join('L')}M${fork.map(svgPoint).join('L')}`;
    });
    return {kind: 'lightning' as const, arcs, sparks};
  }

  if (element === 'water') {
    // A swell of water under two bright currents, with bubbles rising off it.
    const swell = wave(shape, 2 * scale, 3 * scale, 30, 1).d;
    const waves = [wave(shape, 3 * scale, 2.6 * scale, 24).d, wave(shape, 6 * scale, 2 * scale, 18, 2).d];
    const bubbles = spaced(shape, shape.perimeter / 16, random).map((point) => ({
      x: point.x + point.nx * 4,
      y: point.y + point.ny * 4,
      r: 1.4 + random() * 1.8,
      style: {
        '--dx': `${(point.nx * 6 + (random() - 0.5) * 6) * scale}px`,
        '--dy': `${(point.ny * 6 - 10 - random() * 10) * scale}px`,
        '--bubble-duration': `${700 + random() * 500}ms`,
        '--bubble-delay': `${-random() * 1200}ms`,
      } as CSSProperties,
    }));
    const droplets = perStrike(8, (local) => {
      const point = shape.at(local() * shape.perimeter);
      const distance = (10 + local() * 12) * scale;
      return {
        x: point.x,
        y: point.y,
        r: (1.6 + local() * 1.6) * scale,
        style: {
          '--dx': `${point.nx * distance + (local() - 0.5) * 6}px`,
          '--dy': `${point.ny * distance + 5}px`,
        } as CSSProperties,
      };
    });
    return {kind: 'water' as const, swell, waves, bubbles, droplets};
  }

  // Nature: two vines race around the border in opposite directions from the
  // top-left corner, sprouting leaves wherever the first one passes.
  const vines = [wave(shape, 1.5 * scale, 3 * scale, 34), wave(shape, 1.5 * scale, 3 * scale, 34, Math.PI)];
  const leaves = spaced(shape, Math.max(17 * scale, shape.perimeter / 70), random).map((point, index) => {
    const x = point.x + point.nx * 1.5;
    const y = point.y + point.ny * 1.5;
    const tilt = (index % 2 ? 42 : -42) + (random() - 0.5) * 16;
    const size = (1.05 + random() * 0.5) * scale;
    const reached = Math.min(point.along, 1 - point.along) * VINE_GROWTH_MS;
    return {
      transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(degrees(point.nx, point.ny) + 90 + tilt).toFixed(1)}) scale(${size.toFixed(2)})`,
      style: {'--leaf-offset': `${Math.round(reached)}ms`} as CSSProperties,
    };
  });
  const bursts = perStrike(3, (local) => {
    const point = shape.at(local() * shape.perimeter);
    return {
      // The group's scale also shortens each leaf's flight.
      transform: `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)}) rotate(${(degrees(point.nx, point.ny) + 90).toFixed(1)}) scale(${scale.toFixed(2)})`,
      style: {
        '--dx': `${(local() - 0.5) * 10}px`,
        '--dy': `${-(12 + local() * 8)}px`,
        '--spin': `${(local() < 0.5 ? -1 : 1) * (120 + local() * 120)}deg`,
      } as CSSProperties,
    };
  });
  return {kind: 'nature' as const, vines, leaves, bursts};
}

/**
 * The recipient's border takes on the attacker's element: flames, crackling
 * arcs, circling water, or wrapping vines. It appears with the first impact
 * and pulses once for every strike that lands.
 */
export function HitAura({
  id,
  element,
  box,
  strikes,
  initialElapsed,
  elapsedMs,
  durationMs,
}: {
  id: string;
  element: AttackElement;
  box: HitBox;
  strikes: AttackStrike[];
  /** Presentation time when this overlay mounted; CSS delays are fixed to it. */
  initialElapsed: number;
  elapsedMs: number;
  durationMs: number;
}) {
  const {width, height, radius} = box;
  const aura = useMemo(
    () => buildAura(element, width, height, radius, strikes.length),
    [element, width, height, radius, strikes.length],
  );
  const first = strikes[0];
  if (!first) return null;
  const css = {
    '--aura-delay': `${first.impactMs - initialElapsed}ms`,
    '--aura-out-delay': `${durationMs - FADE_OUT_MS - initialElapsed}ms`,
    '--vine-growth': `${VINE_GROWTH_MS}ms`,
  } as CSSProperties;
  const impactDelay = (strike: AttackStrike) =>
    ({
      '--impact-delay': `${strike.impactMs - initialElapsed}ms`,
    }) as CSSProperties;
  const edge = {x: -1, y: -1, width: width + 2, height: height + 2};
  return (
    <g
      className="hit-aura"
      data-element={element}
      data-active={elapsedMs >= first.impactMs}
      transform={`translate(${box.x.toFixed(1)} ${box.y.toFixed(1)})`}
      style={css}
    >
      <defs>
        <filter id={`${id}-aura-blur`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <linearGradient id={`${id}-flame`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff2b8" />
          <stop offset=".16" stopColor="#ffcf57" />
          <stop offset=".42" stopColor="#ff8a1e" />
          <stop offset=".74" stopColor="#ee3f16" />
          <stop offset="1" stopColor="#a8140a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-flame-core`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".45" stopColor="#fff0a0" />
          <stop offset="1" stopColor="#ffc04d" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-leaf`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#2f6e1f" />
          <stop offset=".55" stopColor="#6fbf3f" />
          <stop offset="1" stopColor="#c4f08e" />
        </linearGradient>
      </defs>
      <rect className="hit-aura-glow" {...edge} rx={radius + 1} filter={`url(#${id}-aura-blur)`} />
      {aura.kind === 'fire' && (
        <>
          <g className="hit-flames">
            {aura.flames.map((flame, index) => (
              <g
                key={index}
                transform={`translate(${flame.x.toFixed(1)} ${flame.y.toFixed(1)}) rotate(${flame.rotate.toFixed(1)})`}
              >
                <g className="hit-flame-ignite" style={flame.style}>
                  <g className="hit-flame">
                    <path d={flame.path} fill={`url(#${id}-flame)`} />
                    <path d={flame.core} fill={`url(#${id}-flame-core)`} />
                  </g>
                </g>
              </g>
            ))}
          </g>
          <g className="hit-embers">
            {aura.embers.map((ember, index) => (
              <circle
                key={index}
                className="hit-ember"
                cx={ember.x.toFixed(1)}
                cy={ember.y.toFixed(1)}
                r={ember.r.toFixed(1)}
                style={ember.style}
              />
            ))}
          </g>
        </>
      )}
      {aura.kind === 'lightning' && (
        <g className="hit-arcs">
          {aura.arcs.map((arc, index) => (
            <g key={index} className="hit-arc">
              <path className="hit-arc-glow" d={arc} />
              <path className="hit-arc-core" d={arc} />
            </g>
          ))}
        </g>
      )}
      {aura.kind === 'water' && (
        <>
          <path className="hit-water-swell" d={aura.swell} />
          <g className="hit-waves">
            {aura.waves.map((path, index) => (
              <path key={index} className="hit-wave" d={path} />
            ))}
          </g>
          <g className="hit-bubbles">
            {aura.bubbles.map((bubble, index) => (
              <circle
                key={index}
                className="hit-bubble"
                cx={bubble.x.toFixed(1)}
                cy={bubble.y.toFixed(1)}
                r={bubble.r.toFixed(1)}
                style={bubble.style}
              />
            ))}
          </g>
        </>
      )}
      {aura.kind === 'nature' && (
        <>
          <g className="hit-vines">
            {aura.vines.map((vine, index) => (
              <path
                key={index}
                className="hit-vine"
                d={vine.d}
                strokeDasharray={`${vine.length.toFixed(1)} ${vine.length.toFixed(1)}`}
                // A negative offset reveals the second vine from its far end.
                strokeDashoffset={(index ? -vine.length : vine.length).toFixed(1)}
              />
            ))}
          </g>
          <g className="hit-leaves">
            {aura.leaves.map((leaf, index) => (
              <g key={index} transform={leaf.transform}>
                <path className="hit-leaf" d={LEAF_PATH} fill={`url(#${id}-leaf)`} style={leaf.style} />
              </g>
            ))}
          </g>
        </>
      )}
      <rect className="hit-aura-edge" {...edge} rx={radius + 1} />
      {strikes.map((strike) => (
        <g key={strike.index} className="hit-aura-strike" data-kind={strike.kind} style={impactDelay(strike)}>
          <rect className="hit-aura-pulse" {...edge} rx={radius + 1} filter={`url(#${id}-aura-blur)`} />
          {aura.kind === 'lightning' &&
            aura.sparks[strike.index]?.map((spark, index) => (
              <g key={index} className="hit-spark">
                <path className="hit-arc-glow" d={spark} />
                <path className="hit-arc-core" d={spark} />
              </g>
            ))}
          {aura.kind === 'water' &&
            aura.droplets[strike.index]?.map((drop, index) => (
              <circle
                key={index}
                className="hit-droplet"
                cx={drop.x.toFixed(1)}
                cy={drop.y.toFixed(1)}
                r={drop.r.toFixed(1)}
                style={drop.style}
              />
            ))}
          {aura.kind === 'nature' &&
            aura.bursts[strike.index]?.map((burst, index) => (
              <g key={index} transform={burst.transform}>
                <path className="hit-leaf-burst" d={LEAF_PATH} fill={`url(#${id}-leaf)`} style={burst.style} />
              </g>
            ))}
        </g>
      ))}
    </g>
  );
}
