import {CometId} from 'types/cometline';

import {Flight, FlightEvent, getMultiplier, TICKS_PER_SECOND} from '../engine/flight';
import {WIDTH} from '../engine/sky';
import {COMETS, night, STAR_COLORS} from '../theme';

import {Ghost, GhostPlan} from './Ghost';
import {Flag, Note, Particle, Scene} from './Scene';
import {Sound} from './sound';

export interface Hud {
  chain: number;
  coins: number;
  // The chain is about to break, or already has, because the comet stays too long
  lingering: boolean;
  multiplier: number;
  phase: 'flying' | 'landing' | 'paused' | 'ready';
  score: number;
  sparks: number;
  stars: number;
}

// What each star of a flight looked like, for the row of symbols a shared result carries
export type Mark = 'catch' | 'graze' | 'skip' | 'spark';

export interface Landing {
  bestChain: number;
  coins: number;
  grazes: number;
  marks: Mark[];
  // The stars it reached, as the constellation they make
  path: [number, number][];
  reason: 'hole' | 'lost' | 'time';
  score: number;
  skipped: number;
  stars: number;
  taps: number[];
}

export interface GameOptions {
  onHud(hud: Hud): void;
  onLanding(landing: Landing): void;
  reducedMotion: boolean;
  sound: Sound;
}

const TICK = 1000 / TICKS_PER_SECOND;
const TAIL = 44;
// A comet left alone on the first star starts over now and then, so its flight never begins with an endless wait
const IDLE_TICKS = 3600;
// Time to see how a flight ended before anything covers it
const LANDING_MS = 750;
const RETRY_MS = 520;
const MAX_PARTICLES = 260;

export class Game {
  private animation = 0;
  private cameraY = 0;
  private comet: CometId = 'first_light';
  private endedAt = 0;
  private flags: Flag[] = [];
  private flagPlans: Flag[] = [];
  private flight: Flight;
  private ghostPlans: GhostPlan[] = [];
  private ghosts: Ghost[] = [];
  private lastFrame = 0;
  private left = 0;
  private marks: Mark[] = [];
  private notes: Note[] = [];
  private particles: Particle[] = [];
  private paused = false;
  private phase: 'flying' | 'landed' | 'landing' | 'ready' = 'ready';
  private previous: [number, number] = [0, 0];
  private reason: Landing['reason'] = 'lost';
  private readonly scene: Scene;
  private shake = 0;
  private sparked = false;
  private tail: [number, number][] = [];
  private tapped = false;
  private visited: number[] = [0];
  private warnedMiss = false;

  constructor(
    canvas: HTMLCanvasElement,
    private seed: number,
    private readonly options: GameOptions,
  ) {
    this.scene = new Scene(canvas);
    this.flight = new Flight(seed);
    this.restart();
  }

  destroy() {
    cancelAnimationFrame(this.animation);
  }

  pause() {
    if (this.phase !== 'flying' || this.paused) return;
    this.paused = true;
    this.report();
  }

  resize() {
    this.scene.resize();
    this.draw(performance.now());
  }

  /** Put a fresh comet on the first star. */
  restart() {
    this.flight = new Flight(this.seed);
    this.ghosts = this.ghostPlans.map((plan) => new Ghost(this.seed, plan));
    this.flags = this.flagPlans.map((flag) => ({...flag, passed: false}));
    this.cameraY = 0;
    this.left = 0;
    this.marks = [];
    this.notes = [];
    this.particles = [];
    this.paused = false;
    this.phase = 'ready';
    this.previous = [this.flight.x, this.flight.y];
    this.shake = 0;
    this.sparked = false;
    this.tail = [];
    this.tapped = false;
    this.visited = [0];
    this.warnedMiss = false;
    this.report();
  }

  setComet(comet: CometId) {
    this.comet = comet;
  }

  /** The other flights to race and the places where they ended. A flight under way keeps the ones it started with. */
  setRivals(ghosts: GhostPlan[], flags: Omit<Flag, 'passed'>[]) {
    this.ghostPlans = ghosts;
    this.flagPlans = flags.map((flag) => ({...flag, passed: false}));
    if (this.phase === 'ready') this.restart();
  }

  setSeed(seed: number) {
    if (seed === this.seed) return;
    this.seed = seed;
    this.restart();
  }

  start() {
    cancelAnimationFrame(this.animation);
    this.lastFrame = 0;
    const frame = (now: number) => {
      this.advance(now);
      this.draw(now);
      this.animation = requestAnimationFrame(frame);
    };
    this.animation = requestAnimationFrame(frame);
  }

  /** The one button. */
  tap() {
    this.options.sound.unlock();
    if (this.paused) {
      this.paused = false;
      this.lastFrame = 0;
      this.report();
      return;
    }
    if (this.phase === 'ready' || this.phase === 'flying') this.tapped = true;
  }

  private addNote(text: string, x: number, y: number, color = '#ffffff', size = 15) {
    this.notes.push({color, life: 1, size, text, x, y});
  }

  private addParticles(count: number, make: (index: number) => Omit<Particle, 'life'>) {
    if (this.options.reducedMotion) return;
    for (let index = 0; index < count && this.particles.length < MAX_PARTICLES; index += 1) {
      this.particles.push({...make(index), life: 1});
    }
  }

  private advance(now: number) {
    const passed = this.lastFrame ? now - this.lastFrame : 0;
    this.lastFrame = now;
    if (this.paused) return;
    // A long frame, such as after switching tabs, never makes the comet jump ahead
    this.left += Math.min(passed, 100);
    while (this.left >= TICK) {
      this.left -= TICK;
      this.tick();
    }
    if (this.phase === 'landing' && now - this.endedAt > (this.flight.stars ? LANDING_MS : RETRY_MS)) this.land();
  }

  private celebrate(event: Extract<FlightEvent, {kind: 'catch'}>) {
    const {flight} = this;
    const star = flight.sky.stars[event.star];
    const [x, y] = [flight.x, flight.y];
    this.warnedMiss = false;
    if (!event.stars) {
      // Falling back to an old star saves the comet, but adds nothing
      this.sparked = false;
      return;
    }
    this.options.sound.catchStar(event.chain, event.graze);
    let mark: Mark = event.graze ? 'graze' : 'catch';
    if (event.stars > 1) mark = 'skip';
    if (this.sparked) mark = 'spark';
    this.marks.push(mark);
    this.sparked = false;
    this.visited.push(event.star);
    // What the catch was worth stands beside the star, on the side with more room, and never over the comet
    const side = star.x < WIDTH / 2 ? 1 : -1;
    const noteX = star.x + side * (star.radius + star.amplitude + 44);
    const feats = [event.stars > 1 && 'Skip', event.graze && 'Graze'].filter(Boolean).join(' + ');
    const isNewMultiplier = event.multiplier > getMultiplier(event.chain - 1);
    if (isNewMultiplier) this.addNote(`×${event.multiplier}`, noteX, star.y - 24, night.green, 20);
    this.addNote(`+${event.points}`, noteX, star.y, '#ffffff', 14 + event.multiplier);
    if (feats) this.addNote(feats, noteX, star.y + 20, event.stars > 1 ? '#cfc0ff' : '#ffb9cd', 13);
    const color = STAR_COLORS[(event.star * 7 + (event.star % 3)) % STAR_COLORS.length];
    this.addParticles(1, () => ({
      color,
      drag: 1,
      fall: 0,
      kind: 'ring',
      size: star.radius,
      span: 30,
      vx: 0,
      vy: 0,
      x: star.x,
      y: star.y,
    }));
    this.addParticles(8 + event.multiplier * 2, () => ({
      color,
      drag: 0.93,
      fall: 0,
      kind: 'glow',
      size: 8,
      span: 30,
      vx: (Math.random() - 0.5) * 5 + flight.vx * 0.25,
      vy: (Math.random() - 0.5) * 5 + flight.vy * 0.25,
      x,
      y,
    }));
  }

  private draw(now: number) {
    this.scene.draw({
      cameraY: this.cameraY,
      flags: this.flags,
      flight: this.flight,
      ghosts: this.ghosts,
      look: COMETS[this.comet] ?? COMETS.first_light,
      notes: this.notes,
      particles: this.particles,
      previous: this.previous,
      reducedMotion: this.options.reducedMotion,
      shake: this.shake,
      share: this.left / TICK,
      tail: this.tail,
      time: now,
      visited: this.visited,
    });
  }

  private finish(reason: 'hole' | 'lost' | 'time') {
    const {flight} = this;
    this.endedAt = performance.now();
    this.phase = 'landing';
    this.reason = reason;
    this.options.sound.over();
    this.shake = reason === 'hole' ? 9 : 5;
    const {colors} = COMETS[this.comet] ?? COMETS.first_light;
    this.addParticles(34, (index) => ({
      color: colors[index % colors.length],
      drag: 0.95,
      fall: 0,
      kind: 'glow',
      size: 8 + (index % 4) * 3,
      span: 46,
      vx: Math.cos(index * 2.4) * (1 + (index % 5)) + (reason === 'lost' ? flight.vx * 0.3 : 0),
      vy: Math.sin(index * 2.4) * (1 + (index % 5)) + (reason === 'lost' ? flight.vy * 0.3 : 0),
      x: flight.x,
      y: flight.y,
    }));
    if (!flight.stars) this.addNote('Missed! Try again', flight.x, flight.y, '#ffffff', 15);
    this.report();
  }

  private handle(event: FlightEvent) {
    const {flight} = this;
    const {sound} = this.options;
    const {x, y} = flight;
    if (event.kind === 'launch') {
      sound.launch();
    } else if (event.kind === 'burnout') {
      sound.warn();
      this.addNote('Burned out', x, y + 30, night.amber, 13);
    } else if (event.kind === 'coin') {
      sound.coin(event.coin);
      if (event.value > 1) this.addNote(`+${event.value} coins`, event.x, event.y + 16, night.green, 15);
      this.addParticles(event.value > 1 ? 14 : 5, () => ({
        color: night.green,
        drag: 0.94,
        fall: 0,
        kind: 'glow',
        size: 7,
        span: 26,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        x: event.x,
        y: event.y,
      }));
    } else if (event.kind === 'spark') {
      sound.spark();
      this.sparked = true;
      this.addNote('Spark!', x, y + 22, '#a9dcff', 14);
      this.addParticles(16, (index) => ({
        color: '#a9dcff',
        drag: 0.92,
        fall: 0,
        kind: 'glow',
        size: 9,
        span: 28,
        vx: Math.cos((index * Math.PI) / 8) * 4,
        vy: Math.sin((index * Math.PI) / 8) * 4,
        x,
        y,
      }));
    } else if (event.kind === 'sparkEarned') {
      this.addNote('+1 spark', x, y + 24, '#a9dcff', 13);
    } else if (event.kind === 'catch') {
      this.celebrate(event);
    } else if (event.kind === 'over') {
      this.finish(event.reason);
    }
  }

  private land() {
    const {flight} = this;
    if (!flight.stars) {
      // Missing the very first star is not a flight, so the next one starts right away
      this.restart();
      return;
    }
    this.phase = 'landed';
    this.options.onLanding({
      bestChain: flight.bestChain,
      coins: flight.coins,
      grazes: flight.grazes,
      marks: this.marks,
      path: this.visited.map((index) => [flight.sky.stars[index].x, flight.sky.stars[index].y]),
      reason: this.reason,
      score: flight.score,
      skipped: flight.skipped,
      stars: flight.stars,
      taps: [...flight.taps],
    });
  }

  private passFlags() {
    const {flight} = this;
    for (const flag of this.flags) {
      if (!flag.passed && flight.stars > 0 && flight.y > flag.y) {
        flag.passed = true;
        this.addNote(flag.mine ? 'Past your best!' : `Passed ${flag.name}`, flight.x, flight.y + 34, '#8fd0ff', 14);
      }
    }
  }

  private report() {
    const {flight} = this;
    let phase: Hud['phase'] = this.phase === 'landed' ? 'landing' : this.phase;
    if (this.paused) phase = 'paused';
    this.options.onHud({
      chain: flight.chain,
      coins: flight.coins,
      lingering: flight.lingering,
      multiplier: getMultiplier(flight.chain),
      phase,
      score: flight.score,
      sparks: flight.sparks,
      stars: flight.stars,
    });
  }

  private shed() {
    const {sheds, colors} = COMETS[this.comet] ?? COMETS.first_light;
    if (!sheds || this.flight.over || Math.random() > 0.34) return;
    this.addParticles(1, () => ({
      color: colors[Math.floor(Math.random() * colors.length)],
      drag: 0.97,
      fall: sheds === 'bubble' ? 0.03 : -0.02,
      kind: sheds === 'spark' ? 'glow' : sheds,
      size: sheds === 'spark' ? 5 : 2.5 + Math.random() * 2.5,
      span: 46,
      vx: (Math.random() - 0.5) * 1.1,
      vy: (Math.random() - 0.5) * 1.1,
      x: this.flight.x,
      y: this.flight.y,
    }));
  }

  private tick() {
    const {flight} = this;
    this.shake = this.shake > 0.2 ? this.shake * 0.88 : 0;
    this.notes = this.notes.filter((note) => {
      note.life -= 1 / 62;
      return note.life > 0;
    });
    this.particles = this.particles.filter((particle) => {
      particle.life -= 1 / particle.span;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vx *= particle.drag;
      particle.vy = particle.vy * particle.drag + particle.fall;
      return particle.life > 0;
    });
    if (flight.over) {
      this.previous = [flight.x, flight.y];
      this.tail.shift();
      this.ghosts.forEach((ghost) => ghost.step());
      return;
    }

    const wasLingering = flight.lingering;
    this.previous = [flight.x, flight.y];
    flight.step(this.tapped);
    if (this.tapped && this.phase === 'ready' && flight.started) this.phase = 'flying';
    this.tapped = false;
    // The step that lets go of the first star is also the first tick of every ghost
    if (this.phase === 'flying') this.ghosts.forEach((ghost) => ghost.step());
    if (this.phase === 'ready' && flight.orbited >= IDLE_TICKS) this.restart();

    this.tail.push([flight.x, flight.y]);
    if (this.tail.length > TAIL) this.tail.shift();
    this.shed();
    const target = flight.phase === 'orbiting' ? flight.sky.stars[flight.star].y : flight.y;
    this.cameraY += (target - this.cameraY) * 0.085;

    const events = flight.events.splice(0);
    events.forEach((event) => this.handle(event));
    this.passFlags();
    this.warnOfMiss();
    if (events.length || flight.lingering !== wasLingering) this.report();
  }

  /** A comet with a spark in hand can still be saved. The first few times, say so. */
  private warnOfMiss() {
    const {flight} = this;
    if (this.warnedMiss || flight.over || !flight.canSpark || flight.stars > 25) return;
    if (flight.preview().star !== null) return;
    this.warnedMiss = true;
    this.addNote('Tap to spark!', flight.x, flight.y + 26, '#a9dcff', 17);
  }
}
