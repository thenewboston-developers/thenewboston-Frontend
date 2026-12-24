import {CometId} from 'types/cometline';

import {Flight} from '../engine/flight';

export interface GhostPlan {
  comet: CometId;
  name: string;
  taps: number[];
}

/** Another flight in the same sky, flown again from its taps next to the player's own. */
export class Ghost {
  readonly comet: CometId;
  readonly flight: Flight;
  readonly name: string;
  readonly trail: [number, number][] = [];
  private next = 0;
  private readonly taps: number[];
  private waited = 0;

  constructor(seed: number, {comet, name, taps}: GhostPlan) {
    this.comet = comet;
    this.flight = new Flight(seed);
    this.name = name;
    this.taps = taps;
    // The clock only starts when a comet leaves the first star, so ghosts wait there for the player to leave
    for (; this.waited < (taps[0] ?? 0); this.waited += 1) this.flight.step();
  }

  step() {
    const {flight} = this;
    if (flight.over) {
      this.trail.shift();
      return;
    }
    const taps = this.next < this.taps.length && this.waited === this.taps[this.next];
    if (taps) {
      this.next += 1;
      this.waited = 0;
    }
    flight.step(taps);
    this.waited += 1;
    flight.events.length = 0;
    this.trail.push([flight.x, flight.y]);
    if (this.trail.length > 26) this.trail.shift();
  }
}
