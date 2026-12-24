import {fonts} from 'styles';

import {Flight} from '../engine/flight';
import {starX, WIDTH} from '../engine/sky';
import {CometLook, COMETS, night, STAR_COLORS} from '../theme';

import {Ghost} from './Ghost';
import {drawTail, getZone, stampGlow} from './paint';

export interface Flag {
  mine: boolean;
  name: string;
  passed: boolean;
  x: number;
  y: number;
}

export interface Particle {
  color: string;
  drag: number;
  fall: number;
  kind: 'bubble' | 'glow' | 'petal' | 'ring';
  life: number;
  size: number;
  span: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}

export interface Note {
  color: string;
  life: number;
  size: number;
  text: string;
  x: number;
  y: number;
}

export interface View {
  cameraY: number;
  flags: Flag[];
  flight: Flight;
  ghosts: Ghost[];
  look: CometLook;
  notes: Note[];
  particles: Particle[];
  // Where the comet was one tick ago, and how far the picture is between then and now
  previous: [number, number];
  reducedMotion: boolean;
  shake: number;
  share: number;
  tail: [number, number][];
  time: number;
  // The stars of this flight so far, in the order the comet reached them
  visited: number[];
}

// How much sky fits on screen from top to bottom, in the units the engine uses
const TALL = 640;
// The comet flies low on screen, because everything that matters is ahead of it
const HORIZON = 0.7;

const DUST = Array.from({length: 150}, (_, index) => {
  // Fixed fractions scatter the background stars the same way every time
  const place = (factor: number) => (index * factor) % 1;
  return {
    depth: 0.12 + place(0.7548776662) * 0.4,
    size: 0.6 + place(0.3819660113) * 1.5,
    x: place(0.6180339887),
    y: place(0.5698402909),
  };
});

/** The gaps between stars that can be on screen. */
const getNearGaps = (flight: Flight): number[] => {
  const first = Math.max(0, flight.star - 3);
  return Array.from({length: flight.sky.gaps.length - first}, (_, index) => first + index);
};

export class Scene {
  private readonly context: CanvasRenderingContext2D | null;
  private depth = 0;
  private height = 1;
  private scale = 1;
  private width = 1;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d');
    this.resize();
  }

  draw(view: View) {
    const {context} = this;
    if (!context) return;
    const {flight, reducedMotion, shake} = view;
    this.depth += (flight.stars - this.depth) * (flight.stars < this.depth ? 1 : 0.03);
    context.save();
    if (shake > 0 && !reducedMotion) {
      context.translate(Math.sin(view.time * 0.09) * shake, Math.cos(view.time * 0.113) * shake);
    }
    this.drawBackground(view);
    this.drawConstellation(view);
    this.drawHoles(view);
    this.drawStars(view);
    this.drawCoins(view);
    this.drawFlags(view);
    this.drawGhosts(view);
    if (!flight.over) this.drawGuide(view);
    this.drawComet(view);
    this.drawParticles(view);
    this.drawNotes(view);
    context.restore();
  }

  resize() {
    const {canvas, context} = this;
    // More than two device pixels to a point costs a lot of drawing and shows no difference
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, canvas.clientWidth);
    this.height = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(this.width * ratio);
    canvas.height = Math.round(this.height * ratio);
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.scale = Math.min(this.width / (WIDTH + 16), this.height / TALL);
  }

  private drawBackground({cameraY, reducedMotion, time}: View) {
    const context = this.context!;
    const {height, width} = this;
    const [top, bottom, first, second] = getZone(this.depth);
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    context.fillStyle = gradient;
    // The picture shakes, so it is painted a little larger than the screen
    context.fillRect(-20, -20, width + 40, height + 40);
    context.globalCompositeOperation = 'lighter';
    const drift = cameraY * this.scale * 0.08;
    const span = height * 1.7;
    const wrap = (y: number) => ((((y + drift) % span) + span) % span) - height * 0.35;
    stampGlow(context, first, width * 0.16, wrap(height * 0.2), Math.max(width, height) * 0.5, 0.2);
    stampGlow(context, second, width * 0.88, wrap(height * 1.05), Math.max(width, height) * 0.56, 0.24);
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = '#ffffff';
    for (const dust of DUST) {
      const fall = cameraY * this.scale * dust.depth;
      const y = (((dust.y * height + fall) % height) + height) % height;
      const twinkle = reducedMotion ? 0.7 : 0.55 + 0.45 * Math.sin(time * 0.0016 + dust.x * 60);
      context.globalAlpha = twinkle * (0.2 + dust.depth);
      context.fillRect(dust.x * width, y, dust.size, dust.size);
    }
    context.globalAlpha = 1;
  }

  private drawCoins(view: View) {
    const context = this.context!;
    const {flight, time} = view;
    for (const gap of getNearGaps(flight)) {
      flight.sky.gaps[gap].coins.forEach((coin, index) => {
        if (flight.taken.has(`${gap}:${index}`)) return;
        const [x, y] = this.place(view, coin.x, coin.y);
        if (y < -40 || y > this.height + 40) return;
        const big = coin.value > 1;
        const radius = (big ? 12 : 6.5) * this.scale;
        // The coin turns on its edge as it hangs there
        const turn = view.reducedMotion ? 1 : Math.abs(Math.cos(time * 0.0024 + coin.x));
        context.globalCompositeOperation = 'lighter';
        stampGlow(context, night.green, x, y, radius * (big ? 3.4 : 2.7), 0.4);
        context.globalCompositeOperation = 'source-over';
        const across = Math.max(1.4, radius * turn);
        context.fillStyle = '#14804f';
        context.beginPath();
        context.ellipse(x + 1.2 * this.scale * (1 - turn), y, across, radius, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#5df0b0';
        context.beginPath();
        context.ellipse(x, y, across, radius, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#e6fff4';
        context.lineWidth = Math.max(1, radius * 0.16);
        context.beginPath();
        context.ellipse(x, y, across * 0.62, radius * 0.62, 0, 0, Math.PI * 2);
        context.stroke();
        if (big) {
          context.fillStyle = night.greenInk;
          context.globalAlpha = turn;
          this.write('5', x, y + 0.5, 12 * this.scale, 'center');
          context.globalAlpha = 1;
        }
      });
    }
  }

  private drawComet(view: View) {
    const {flight, look, previous, share, tail} = view;
    const context = this.context!;
    const points = tail.map(([x, y]) => this.place(view, x, y));
    const x = previous[0] + (flight.x - previous[0]) * share;
    const y = previous[1] + (flight.y - previous[1]) * share;
    const [screenX, screenY] = this.place(view, x, y);
    context.globalCompositeOperation = 'lighter';
    drawTail(context, [...points, [screenX, screenY]], look, 11 * this.scale, 0.85);
    if (!flight.over) {
      stampGlow(context, look.colors[1], screenX, screenY, 30 * this.scale, 0.9);
      stampGlow(context, look.core, screenX, screenY, 13 * this.scale, 1);
    }
    context.globalCompositeOperation = 'source-over';
    if (flight.over) return;
    context.fillStyle = look.core;
    context.beginPath();
    context.arc(screenX, screenY, 4.6 * this.scale, 0, Math.PI * 2);
    context.fill();
  }

  /** The line this flight leaves behind it, from star to star: its own constellation. */
  private drawConstellation(view: View) {
    const context = this.context!;
    const {flight, visited} = view;
    const points = visited.slice(-9).map((index) => {
      const star = flight.sky.stars[index];
      return this.place(view, starX(star, flight.tick), star.y);
    });
    if (points.length < 2) return;
    context.lineCap = 'round';
    context.strokeStyle = '#ffffff';
    for (let index = 1; index < points.length; index += 1) {
      context.globalAlpha = 0.5;
      context.lineWidth = 1.6 * this.scale;
      context.beginPath();
      context.moveTo(...points[index - 1]);
      context.lineTo(...points[index]);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  private drawFlags(view: View) {
    const context = this.context!;
    for (const flag of view.flags) {
      const [x, y] = this.place(view, Math.min(WIDTH - 24, Math.max(24, flag.x)), flag.y);
      if (y > -60 && y < this.height + 60) {
        const color = flag.mine ? '#8fd0ff' : '#ffffff';
        context.globalAlpha = flag.passed ? 0.35 : 0.9;
        context.strokeStyle = color;
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y - 22 * this.scale);
        context.stroke();
        context.fillStyle = color;
        context.beginPath();
        context.moveTo(x, y - 22 * this.scale);
        context.lineTo(x + 13 * this.scale, y - 17 * this.scale);
        context.lineTo(x, y - 12 * this.scale);
        context.fill();
        this.write(flag.name, x, y + 9 * this.scale, 10.5 * this.scale, 'center');
        context.globalAlpha = 1;
      }
    }
  }

  /** The ring around the circled star burns down: first the lap that keeps the chain, then what is left in amber. */
  private drawFuse(flight: Flight, x: number, y: number, radius: number, color: string) {
    const context = this.context!;
    const star = flight.sky.stars[flight.star];
    const [angleX, angleY] = [flight.x - starX(star, flight.tick), flight.y - star.y];
    const start = Math.atan2(-angleY, angleX);
    const lapLeft = Math.max(0, 1 - flight.orbited / star.lap);
    const fuseLeft = Math.max(0, 1 - Math.max(0, flight.orbited - star.lap) / Math.max(1, star.fuse - star.lap));
    context.lineCap = 'round';
    context.lineWidth = 3.4 * this.scale;
    context.strokeStyle = flight.lingering ? night.amber : color;
    context.beginPath();
    // What is left lies ahead of the comet, so it eats the ring up as it goes
    const ahead = (flight.lingering ? fuseLeft : lapLeft) * Math.PI * 2;
    const clockwise = flight.direction < 0;
    context.arc(x, y, radius, start, clockwise ? start + ahead : start - ahead, !clockwise);
    context.stroke();
  }

  private drawGhosts(view: View) {
    // Before the first tap every ghost waits on the same star as the player, where they would only be in the way
    if (!view.flight.started) return;
    const context = this.context!;
    for (const ghost of view.ghosts) {
      const look = COMETS[ghost.comet] ?? COMETS.first_light;
      const points = ghost.trail.map(([x, y]) => this.place(view, x, y));
      const last = points[points.length - 1];
      if (last && last[1] > -40 && last[1] < this.height + 200) {
        context.globalCompositeOperation = 'lighter';
        drawTail(context, points, look, 6 * this.scale, 0.42);
        context.globalCompositeOperation = 'source-over';
        if (!ghost.flight.over) {
          context.globalAlpha = 0.6;
          context.fillStyle = look.core;
          context.beginPath();
          context.arc(last[0], last[1], 3.4 * this.scale, 0, Math.PI * 2);
          context.fill();
          context.fillStyle = '#ffffff';
          this.write(ghost.name, last[0], last[1] - 13 * this.scale, 10.5 * this.scale, 'center');
          context.globalAlpha = 1;
        }
      }
    }
  }

  /** Where the comet goes if it lets go right now. Beginners see all of it; later only the way it points. */
  private drawGuide(view: View) {
    const context = this.context!;
    const {flight} = view;
    if (flight.phase !== 'orbiting') return;
    const {end, star} = flight.preview();
    const learning = flight.stars < 10;
    const [startX, startY] = this.place(view, flight.x, flight.y);
    let [endX, endY] = this.place(view, ...end);
    const length = Math.hypot(endX - startX, endY - startY) || 1;
    const reach = learning ? Math.min(length, 250 * this.scale) : 46 * this.scale;
    endX = startX + ((endX - startX) * reach) / length;
    endY = startY + ((endY - startY) * reach) / length;
    const hits = star !== null && star > flight.star;
    context.save();
    context.setLineDash([2, 7 * this.scale]);
    context.lineCap = 'round';
    context.lineWidth = (hits && learning ? 3.2 : 2.2) * this.scale;
    context.strokeStyle = '#ffffff';
    context.globalAlpha = hits && learning ? 0.95 : 0.4;
    context.beginPath();
    context.moveTo(startX, startY);
    context.lineTo(endX, endY);
    context.stroke();
    context.restore();
    if (!hits || !learning) return;
    // Let go now and the comet gets there: the star answers with a bright ring
    const target = flight.sky.stars[star];
    const [x, y] = this.place(view, starX(target, flight.tick), target.y);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 3 * this.scale;
    context.beginPath();
    context.arc(x, y, target.radius * this.scale, 0, Math.PI * 2);
    context.stroke();
    context.globalCompositeOperation = 'lighter';
    stampGlow(context, '#ffffff', x, y, target.radius * 1.7 * this.scale, 0.28);
    context.globalCompositeOperation = 'source-over';
  }

  private drawHoles(view: View) {
    const context = this.context!;
    const {flight, time} = view;
    for (const gap of getNearGaps(flight)) {
      for (const hole of flight.sky.gaps[gap].holes) {
        const [x, y] = this.place(view, hole.x, hole.y);
        if (y > -60 && y < this.height + 60) {
          const radius = hole.radius * this.scale;
          const spin = view.reducedMotion ? 0 : time * 0.002;
          stampGlow(context, '#ff4d6d', x, y, radius * 2.7, 0.55);
          context.fillStyle = '#05030a';
          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fill();
          context.strokeStyle = '#ff7d92';
          context.lineWidth = 2 * this.scale;
          for (let arm = 0; arm < 3; arm += 1) {
            context.beginPath();
            context.arc(x, y, radius * (1 + arm * 0.14), spin + arm * 2.1, spin + arm * 2.1 + 1.5);
            context.stroke();
          }
        }
      }
    }
  }

  private drawNotes(view: View) {
    const context = this.context!;
    for (const note of view.notes) {
      const [x, y] = this.place(view, note.x, note.y);
      const rise = view.reducedMotion ? 0 : (1 - note.life) * 34 * this.scale;
      context.globalAlpha = Math.min(1, note.life * 2.2);
      context.fillStyle = note.color;
      context.shadowBlur = 6;
      context.shadowColor = '#000000aa';
      // Notes stay on screen, even next to a star at the very edge
      const inside = Math.min(this.width - 60, Math.max(60, x));
      this.write(note.text, inside, y - rise, note.size * this.scale, 'center');
      context.shadowBlur = 0;
    }
    context.globalAlpha = 1;
  }

  private drawParticles(view: View) {
    const context = this.context!;
    context.globalCompositeOperation = 'lighter';
    for (const particle of view.particles) {
      const [x, y] = this.place(view, particle.x, particle.y);
      const size = particle.size * this.scale;
      if (particle.kind === 'glow') {
        stampGlow(context, particle.color, x, y, size * (0.4 + particle.life), particle.life);
      } else if (particle.kind === 'petal') {
        context.globalAlpha = particle.life * 0.9;
        context.fillStyle = particle.color;
        context.beginPath();
        context.ellipse(x, y, size, size * 0.45, particle.vx * 3 + particle.life * 5, 0, Math.PI * 2);
        context.fill();
      } else {
        // A bubble keeps its size, while the ring of a caught star spreads until it is gone
        context.globalAlpha = particle.life * 0.8;
        context.strokeStyle = particle.color;
        context.lineWidth = (particle.kind === 'ring' ? 4 * particle.life : 1.2) * this.scale;
        context.beginPath();
        context.arc(x, y, particle.kind === 'ring' ? size * (1.9 - particle.life * 0.9) : size, 0, Math.PI * 2);
        context.stroke();
      }
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
  }

  private drawStars(view: View) {
    const context = this.context!;
    const {flight, time, visited} = view;
    const seen = new Set(visited.slice(-14));
    const first = Math.max(0, flight.star - 5);
    for (let index = first; index < flight.sky.stars.length; index += 1) {
      const star = flight.sky.stars[index];
      const [x, y] = this.place(view, starX(star, flight.tick), star.y);
      const radius = star.radius * this.scale;
      if (y > -radius * 2 && y < this.height + radius * 2) {
        const color = STAR_COLORS[(index * 7 + (index % 3)) % STAR_COLORS.length];
        const circled = flight.phase === 'orbiting' && flight.star === index && !flight.over;
        const behind = index < flight.star || (index <= flight.stars && !circled);
        const caught = seen.has(index);
        context.globalCompositeOperation = 'lighter';
        const pulse = view.reducedMotion ? 1 : 1 + 0.06 * Math.sin(time * 0.003 + index);
        stampGlow(context, color, x, y, radius * 1.5 * pulse, behind && !caught ? 0.14 : 0.42);
        stampGlow(context, '#ffffff', x, y, radius * 0.34 * pulse, behind && !caught ? 0.3 : 0.95);
        context.globalCompositeOperation = 'source-over';
        context.globalAlpha = behind ? 0.18 : 0.5;
        context.strokeStyle = color;
        context.lineWidth = 1.4 * this.scale;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 1;
        if (circled && star.fuse) this.drawFuse(flight, x, y, radius, color);
      }
    }
  }

  private place({cameraY}: View, x: number, y: number): [number, number] {
    return [this.width / 2 + (x - WIDTH / 2) * this.scale, this.height * HORIZON - (y - cameraY) * this.scale];
  }

  private write(text: string, x: number, y: number, size: number, align: CanvasTextAlign) {
    const context = this.context!;
    context.font = `700 ${Math.max(9, size)}px ${fonts.family.default}`;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(text, x, y);
  }
}
