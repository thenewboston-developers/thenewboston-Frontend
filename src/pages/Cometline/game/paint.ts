import {CometLook, night, STAR_COLORS, ZONES} from '../theme';

/** Small drawing helpers shared by the sky and the pictures made of it. */

const glows = new Map<string, HTMLCanvasElement>();

/** A soft round light in one color. Each is painted once and then stamped, which is far cheaper than a gradient. */
export const getGlow = (color: string): HTMLCanvasElement => {
  const known = glows.get(color);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.25, `${color}99`);
    gradient.addColorStop(0.55, `${color}2e`);
    gradient.addColorStop(1, `${color}00`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  glows.set(color, canvas);
  return canvas;
};

export const stampGlow = (
  context: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  radius: number,
  alpha = 1,
) => {
  if (alpha <= 0 || radius <= 0) return;
  context.globalAlpha = Math.min(1, alpha);
  context.drawImage(getGlow(color), x - radius, y - radius, radius * 2, radius * 2);
  context.globalAlpha = 1;
};

const parse = (color: string) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));

export const mix = (from: string, to: string, share: number): string => {
  const [a, b] = [parse(from), parse(to)];
  return `#${a
    .map((part, index) =>
      Math.round(part + (b[index] - part) * share)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

/** The color of a comet's tail, from its head (0) to its end (1). */
export const getTailColor = ({colors}: CometLook, share: number): string => {
  const place = Math.min(0.999, Math.max(0, share)) * (colors.length - 1);
  const index = Math.floor(place);
  return mix(colors[index], colors[index + 1], Math.round((place - index) * 8) / 8);
};

/** A comet's tail along its last positions, the oldest first, tapering off to nothing. */
export const drawTail = (
  context: CanvasRenderingContext2D,
  points: [number, number][],
  look: CometLook,
  width: number,
  alpha: number,
) => {
  if (points.length < 3) return;
  // Each point becomes the two edges of the tail, so its pieces meet exactly and light never doubles where they join
  const edges = points.map(([x, y], index) => {
    const [beforeX, beforeY] = points[Math.max(0, index - 1)];
    const [afterX, afterY] = points[Math.min(points.length - 1, index + 1)];
    const length = Math.hypot(afterX - beforeX, afterY - beforeY) || 1;
    const half = (width * (index / (points.length - 1))) / 2;
    const acrossX = (-(afterY - beforeY) / length) * half;
    const acrossY = ((afterX - beforeX) / length) * half;
    return [x + acrossX, y + acrossY, x - acrossX, y - acrossY];
  });
  for (let index = 1; index < edges.length; index += 1) {
    const share = 1 - index / edges.length;
    const [from, to] = [edges[index - 1], edges[index]];
    context.globalAlpha = alpha * (1 - share) ** 1.4;
    context.fillStyle = getTailColor(look, share);
    context.beginPath();
    context.moveTo(from[0], from[1]);
    context.lineTo(to[0], to[1]);
    context.lineTo(to[2], to[3]);
    context.lineTo(from[2], from[3]);
    context.fill();
  }
  context.globalAlpha = 1;
};

/** The colors of the sky this many stars deep. */
export const getZone = (stars: number): [string, string, string, string] => {
  let index = ZONES.length - 1;
  while (ZONES[index].from > stars) index -= 1;
  const zone = ZONES[index];
  const next = ZONES[index + 1];
  // The last few stars of a zone already lead into the next one
  const share = next ? Math.max(0, 1 - (next.from - stars) / 5) : 0;
  if (!share) return zone.colors;
  return zone.colors.map((color, part) => mix(color, next.colors[part], share)) as typeof zone.colors;
};

/**
 * The constellation of a flight, wound into a spiral so that ten stars and a hundred fit the same picture.
 * `share` is how much of it to draw, from 0 to 1.
 */
export const drawConstellation = (
  context: CanvasRenderingContext2D,
  size: number,
  path: [number, number][],
  look: CometLook,
  share = 1,
) => {
  const length = Math.max(1, path[path.length - 1][1]);
  const turns = Math.min(5, 0.7 + length / 2700);
  const [inner, outer] = [turns > 1.1 ? 0.12 : 0.24, 0.42];
  const sway = Math.min(0.09, ((outer - inner) / turns) * 0.34);
  const points = path.map(([x, y]): [number, number] => {
    const along = y / length;
    const angle = along * turns * Math.PI * 2 - Math.PI / 2;
    const radius = inner + (outer - inner) * along ** 0.8 + ((x - 180) / 108) * sway;
    return [size / 2 + Math.cos(angle) * radius * size, size / 2 + Math.sin(angle) * radius * size];
  });
  const shown = share * (points.length - 1);
  const unit = size / 240;
  const crowd = Math.max(0.5, Math.min(1, 26 / points.length + 0.35));
  context.save();
  context.globalCompositeOperation = 'lighter';
  stampGlow(context, look.colors[2], size / 2, size / 2, size * 0.5, 0.35);
  context.lineCap = 'round';
  context.lineWidth = 1.5 * unit * crowd;
  for (let index = 1; index < points.length && index - 1 < shown; index += 1) {
    const part = Math.min(1, shown - (index - 1));
    const [fromX, fromY] = points[index - 1];
    const [toX, toY] = points[index];
    context.strokeStyle = getTailColor(look, 1 - index / points.length);
    context.globalAlpha = 0.85;
    context.beginPath();
    context.moveTo(fromX, fromY);
    context.lineTo(fromX + (toX - fromX) * part, fromY + (toY - fromY) * part);
    context.stroke();
  }
  points.forEach(([x, y], index) => {
    if (index > shown) return;
    const last = index === points.length - 1;
    const color = STAR_COLORS[(index * 7 + (index % 3)) % STAR_COLORS.length];
    stampGlow(context, last ? night.green : color, x, y, (last ? 15 : 9) * unit * crowd, 0.9);
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(x, y, (last ? 3 : 1.9) * unit * crowd, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
};
