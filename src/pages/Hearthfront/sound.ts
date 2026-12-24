/** Game feedback. Audio is loaded/unlocked only after a trusted gesture. */
export type SoundCue =
  | 'select'
  | 'place'
  | 'lock'
  | 'impact'
  | 'heal'
  | 'ward'
  | 'death'
  | 'win'
  | 'loss'
  | 'draw'
  | 'warning'
  | 'pack';

const STORAGE_KEY = 'hearthfront:sound-enabled';
// About 10 dB above the original mix, with room for layered hits and samples.
const MASTER_VOLUME = 0.5;
const ATTACK_SOUNDS = {
  fire: '/static/hearthfront/sounds/attacks/fire-attack-v1.mp3',
  lightning: '/static/hearthfront/sounds/attacks/lightning-hit-v1.mp3',
  nature: '/static/hearthfront/sounds/attacks/nature-attack-v1.mp3',
  water: '/static/hearthfront/sounds/attacks/water-attack-v1.mp3',
} as const;
export type AttackElement = keyof typeof ATTACK_SOUNDS;
const attackBuffers = new Map<AttackElement, AudioBuffer>();
let loadingAttackContext: AudioContext | null = null;
const listeners = new Set<() => void>();
const sources = new Set<AudioScheduledSourceNode>();
const sourceCleanups = new Map<AudioScheduledSourceNode, () => void>();
const lastPlayed = new Map<SoundCue, number>();
let enabled = readPreference();
let context: AudioContext | null = null;
let master: GainNode | null = null;
let policyUsers = 0;
let cleanupPolicy: (() => void) | undefined;
let restoreAudioSession: (() => void) | undefined;

function readPreference(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function visible(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'visible';
}

function audioConstructor(): typeof AudioContext | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.AudioContext || (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
}

export function soundSupported(): boolean {
  return Boolean(audioConstructor());
}

export function getSoundEnabled(): boolean {
  return enabled;
}

export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Also cancels notes scheduled to start later, so unmuting cannot replay them. */
export function stopSounds(): void {
  cancelSources(sources);
}

function cancelSources(pending: Iterable<AudioScheduledSourceNode>): void {
  for (const source of Array.from(pending)) {
    try {
      source.stop();
    } catch {
      // A source may have naturally ended between collection and cancellation.
    }
    sourceCleanups.get(source)?.();
  }
}

function silence(): void {
  stopSounds();
  restoreAudioSession?.();
  restoreAudioSession = undefined;
  if (!context || !master || context.state === 'closed') return;
  try {
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setValueAtTime(0, context.currentTime);
    void context.suspend().catch(() => {});
  } catch {
    // Browser audio support must never interrupt a game action.
  }
}

function updatePreference(value: boolean, persist: boolean): void {
  enabled = value;
  if (!value) silence();
  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Private browsing or full storage still allows this session's setting.
    }
  }
  for (const listener of listeners) listener();
}

export function setSoundEnabled(value: boolean): void {
  updatePreference(value, true);
}

function requestPlaybackSession(): void {
  if (restoreAudioSession) return;
  try {
    const session = (window.navigator as Navigator & {audioSession?: {type: string}})?.audioSession;
    if (!session) return;
    const previousType = session.type;
    // iOS otherwise routes Web Audio through the silent/ringer channel, even
    // when the player has enabled sound and turned their media volume up.
    session.type = 'playback';
    restoreAudioSession = () => {
      try {
        if (session.type === 'playback') session.type = previousType;
      } catch {
        // This optional API must never prevent muting or cleanup.
      }
    };
  } catch {
    // Other browsers (or denied session changes) retain normal Web Audio.
  }
}

async function loadAttackSound(audio: AudioContext, element: AttackElement): Promise<void> {
  try {
    const response = await fetch(ATTACK_SOUNDS[element]);
    if (!response.ok) return;
    const buffer = await audio.decodeAudioData(await response.arrayBuffer());
    if (context === audio) attackBuffers.set(element, buffer);
  } catch {
    // Offline, unsupported, or missing samples leave the visual feedback intact.
  }
}

/** Loading never queues playback: a late response is only useful for future attacks. */
function preloadAttackSounds(audio: AudioContext): void {
  if (loadingAttackContext === audio) return;
  loadingAttackContext = audio;
  attackBuffers.clear();
  for (const element of Object.keys(ATTACK_SOUNDS) as AttackElement[]) void loadAttackSound(audio, element);
}

/** Call only inside a trusted pointer/key/click handler; no autoplay fallback. */
export function unlockSound(event: Event): void {
  if (!event.isTrusted || !enabled || !visible()) return;
  const Audio = audioConstructor();
  if (!Audio) return;
  try {
    requestPlaybackSession();
    if (!context || context.state === 'closed') {
      context = new Audio();
      master = context.createGain();
      master.gain.setValueAtTime(MASTER_VOLUME, context.currentTime);
      master.connect(context.destination);
    }
    preloadAttackSounds(context);
    const unlockingContext = context;
    const unlockingMaster = master!;
    unlockingMaster.gain.setValueAtTime(MASTER_VOLUME, unlockingContext.currentTime);
    if (unlockingContext.state !== 'running') {
      // There is deliberately no sound queue attached to resume().
      void unlockingContext
        .resume()
        .then(() => {
          if (!enabled || !visible()) silence();
        })
        .catch(() => {});
    }
  } catch {
    // Unsupported or denied audio leaves the entire UI fully functional.
  }
}

/** The application owns this lifecycle, including React StrictMode remounts. */
export function installSoundPolicy(): () => void {
  policyUsers += 1;
  if (policyUsers === 1) {
    const pointer = (event: Event) => unlockSound(event);
    const keyboard = (event: KeyboardEvent) => {
      if (!event.repeat && ['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        unlockSound(event);
      }
    };
    const visibility = () => {
      if (!visible()) silence();
      // Returning to the tab alone never resumes or replays audio.
    };
    const storage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        updatePreference(readPreference(), false);
      }
    };
    // Mouse activation happens on press; touch/pen activation happens on
    // release. Safari also needs touchend/click fallbacks for audio unlocking.
    const gestures = ['pointerdown', 'pointerup', 'touchend', 'click'];
    for (const gesture of gestures)
      document.addEventListener(gesture, pointer, {
        capture: true,
        passive: true,
      });
    document.addEventListener('keydown', keyboard, true);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', silence);
    window.addEventListener('storage', storage);
    cleanupPolicy = () => {
      for (const gesture of gestures) document.removeEventListener(gesture, pointer, true);
      document.removeEventListener('keydown', keyboard, true);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', silence);
      window.removeEventListener('storage', storage);
      silence();
    };
  }
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    policyUsers -= 1;
    if (policyUsers === 0) {
      cleanupPolicy?.();
      cleanupPolicy = undefined;
    }
  };
}

function track(source: AudioScheduledSourceNode, nodes: AudioNode[], group?: Set<AudioScheduledSourceNode>): void {
  sources.add(source);
  group?.add(source);
  const cleanup = () => {
    sources.delete(source);
    group?.delete(source);
    sourceCleanups.delete(source);
    source.onended = null;
    for (const node of [source, ...nodes]) {
      try {
        node.disconnect();
      } catch {
        // Cleanup stays safe when a device or browser has already released nodes.
      }
    }
  };
  sourceCleanups.set(source, cleanup);
  source.onended = cleanup;
}

/** One sample per character attack; long tails fade before the replay frame ends. */
export function playElementAttack(element: AttackElement, delay = 0, duration = 1): () => void {
  const group = new Set<AudioScheduledSourceNode>();
  const cancel = () => cancelSources(group);
  const buffer = attackBuffers.get(element);
  if (
    !enabled ||
    !visible() ||
    !context ||
    !master ||
    context.state !== 'running' ||
    !buffer ||
    !Number.isFinite(delay) ||
    delay < 0 ||
    delay > 30 ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    sources.size >= 320
  )
    return cancel;

  try {
    const start = context.currentTime + 0.006 + delay;
    const length = Math.min(buffer.duration, duration, 2);
    const fade = Math.min(0.12, length / 4);
    const volume = element === 'lightning' ? 0.35 : 0.7;
    const source = context.createBufferSource();
    const envelope = context.createGain();
    source.buffer = buffer;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + Math.min(0.005, length / 4));
    envelope.gain.setValueAtTime(volume, start + length - fade);
    envelope.gain.linearRampToValueAtTime(0, start + length);
    source.connect(envelope);
    envelope.connect(master);
    track(source, [envelope], group);
    source.start(start);
    source.stop(start + length);
  } catch {
    cancel();
    // A sample or device failure cannot stop the battle or its hit feedback.
  }
  return cancel;
}

/**
 * One brief onset per attack point, independent of the ordinary cue throttle.
 * Delays are seconds from now; callers omit already elapsed strikes on resumption.
 * At most 128 strikes and 320 total pending voices are scheduled, up to 30s ahead.
 * The returned cleanup stops only this batch. Nothing waits for audio to unlock.
 */
export function playAttackStrikes(_strikes: {delay: number; blocked: boolean}[]): () => void {
  // The original elemental recordings provide attack audio. Per-point synthesized
  // notes are omitted so the migrated game only plays its supplied sound files.
  return () => {};
}

/** Cues are best-effort. Muted, hidden, or locked audio drops them immediately. */
export function playSound(cue: SoundCue, delay = 0): void {
  const elements: Partial<Record<SoundCue, AttackElement>> = {
    heal: 'water',
    impact: 'fire',
    place: 'nature',
    ward: 'lightning',
  };
  const element = elements[cue];
  if (!element) return;
  const now = performance.now();
  if (now - (lastPlayed.get(cue) ?? -Infinity) < 90) return;
  lastPlayed.set(cue, now);
  playElementAttack(element, delay, 0.35);
}
