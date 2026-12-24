import type {Match} from './api';
import {playSound, type SoundCue} from './sound';

interface ScheduledCue {
  cue: SoundCue;
  delay: number;
}

/** Only live, consecutive transitions have audio; opening old results is silent. */
export function transitionSoundCues(previous: Match, next: Match): ScheduledCue[] {
  if (
    previous.id !== next.id ||
    previous.status !== 'active' ||
    next.round < previous.round ||
    next.round > previous.round + 1 ||
    (next.round === previous.round && next.status === previous.status) ||
    next.log.length <= previous.log.length
  )
    return [];

  // If history was replaced/truncated, don't interpret it as newly resolved combat.
  const lastKnown = previous.log.length - 1;
  if (lastKnown >= 0 && JSON.stringify(previous.log[lastKnown]) !== JSON.stringify(next.log[lastKnown])) return [];

  const events = next.log.slice(previous.log.length).filter((event) => event.round === previous.round);
  const cues: ScheduledCue[] = [];
  if (
    events.some(
      (event) =>
        (event.type === 'item' && event.item_type === 'heal' && (event.amount ?? 0) > 0) ||
        (event.type === 'rest' && (event.amount ?? 0) > 0),
    )
  ) {
    cues.push({cue: 'heal', delay: 0});
  }
  if (
    events.some((event) => (event.type === 'item' && event.item_type === 'shield') || (event.shield_absorbed ?? 0) > 0)
  ) {
    cues.push({cue: 'ward', delay: 0.12});
  }
  // Simultaneous attacks get one restrained impact, not an overlapping cue per hit.
  if (
    events.some((event) => ['attack', 'fatigue'].includes(event.type) && (event.health_lost ?? event.amount ?? 0) > 0)
  ) {
    cues.push({cue: 'impact', delay: 0.32});
  }
  if (events.some((event) => event.type === 'death')) {
    cues.push({cue: 'death', delay: 0.5});
  }
  if (next.status === 'finished') {
    cues.push({
      cue: next.winner === 'player' ? 'win' : next.winner === 'draw' ? 'draw' : 'loss',
      delay: cues.length ? 0.88 : 0.06,
    });
  }
  return cues;
}

export function playMatchTransition(previous: Match, next: Match): void {
  for (const {cue, delay} of transitionSoundCues(previous, next)) playSound(cue, delay);
}
