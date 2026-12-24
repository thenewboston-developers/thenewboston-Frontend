const STORAGE_KEY = 'thenewboston.cometline.soundEnabled';
// A pentatonic scale never sounds wrong, whatever order the stars come in
const SCALE = [0, 2, 4, 7, 9];
const ROOT = 293.66;

type AudioWindow = Window & {webkitAudioContext?: typeof AudioContext};

const getPitch = (step: number) =>
  ROOT * 2 ** ((SCALE[step % SCALE.length] + 12 * Math.floor(step / SCALE.length)) / 12);

/** Every sound is made on the spot, so there is nothing to download. */
export class Sound {
  enabled: boolean;
  private context: AudioContext | null = null;
  private output: GainNode | null = null;

  constructor() {
    this.enabled = Sound.readPreference();
  }

  private static readPreference() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) !== 'false';
    } catch {
      return true;
    }
  }

  catchStar(chain: number, graze: boolean) {
    // The melody climbs with the chain, so a long one can be heard as well as seen
    const step = Math.min(chain, 16);
    this.note(getPitch(step), 0.34, 0.2, 'triangle');
    this.note(getPitch(step) * 2, 0.2, 0.06, 'sine', 0.02);
    if (graze) this.note(getPitch(step + 5), 0.26, 0.09, 'sine', 0.07);
  }

  close() {
    this.context?.close().catch(() => undefined);
    this.context = null;
    this.output = null;
  }

  coin(index: number) {
    const pitch = getPitch(10 + (index % 5));
    this.note(pitch, 0.07, 0.07, 'square');
    this.note(pitch * 1.5, 0.14, 0.06, 'square', 0.05);
  }

  launch() {
    this.sweep(520, 240, 0.12, 0.05);
  }

  over() {
    this.sweep(300, 60, 0.5, 0.2);
    this.note(98, 0.6, 0.18, 'triangle', 0.04);
  }

  record() {
    [5, 7, 9, 12].forEach((step, index) => this.note(getPitch(step), 0.4, 0.12, 'triangle', index * 0.09));
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    try {
      window.localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
      // Without storage the choice lasts for this visit
    }
    if (enabled) this.unlock();
  }

  spark() {
    this.sweep(260, 1100, 0.2, 0.12);
    this.note(getPitch(11), 0.24, 0.08, 'triangle', 0.05);
  }

  /** Browsers only allow sound after a tap or a key, so every one of them tries. */
  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.context) {
        const Context = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
        if (!Context) return;
        this.context = new Context();
        this.output = this.context.createGain();
        this.output.gain.value = 0.5;
        this.output.connect(this.context.destination);
      }
      if (this.context.state !== 'running') this.context.resume().catch(() => undefined);
    } catch {
      // A device without sound still plays the game
    }
  }

  warn() {
    this.note(196, 0.09, 0.08, 'square');
  }

  private note(frequency: number, duration: number, level: number, type: OscillatorType, delay = 0) {
    this.play(type, duration, level, delay, (oscillator, start) =>
      oscillator.frequency.setValueAtTime(frequency, start),
    );
  }

  private play(
    type: OscillatorType,
    duration: number,
    level: number,
    delay: number,
    tune: (oscillator: OscillatorNode, start: number) => void,
  ) {
    const {context, output} = this;
    if (!this.enabled || !context || !output || context.state !== 'running') return;
    try {
      const gain = context.createGain();
      const oscillator = context.createOscillator();
      const start = context.currentTime + delay;
      oscillator.type = type;
      tune(oscillator, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(output);
      oscillator.onended = () => gain.disconnect();
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    } catch {
      // Sound never gets in the way of a flight
    }
  }

  private sweep(from: number, to: number, duration: number, level: number) {
    this.play('sine', duration, level, 0, (oscillator, start) => {
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    });
  }
}
