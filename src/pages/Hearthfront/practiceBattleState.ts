/** A bounded, local lesson. It never creates or changes a live match. */
export const PRACTICE_CARDS = {
  gary: {
    name: 'Gary the Gnome',
    short: 'Gary',
    definitionId: 'gary-the-gnome',
    element: 'nature',
    playCost: 1,
    attackCost: 1,
    attack: 2,
    health: 3,
  },
  steve: {
    name: 'Steve the Goose',
    short: 'Steve',
    definitionId: 'steve-the-goose',
    element: 'water',
    playCost: 1,
    attackCost: 1,
    attack: 3,
    health: 1,
  },
} as const;

export type PracticeCard = keyof typeof PRACTICE_CARDS;
export type PracticeOrder = 'rest' | 'attack' | 'guard';
export type PracticeStep =
  | 'select-gary'
  | 'place-gary'
  | 'lock-one'
  | 'result-one'
  | 'select-steve'
  | 'place-steve'
  | 'guard-two'
  | 'lock-two'
  | 'result-two'
  | 'attack-three'
  | 'guard-three'
  | 'lock-three'
  | 'complete';

export interface PracticeState {
  step: PracticeStep;
  round: 1 | 2 | 3;
  selected: PracticeCard | null;
  lanes: (PracticeCard | null)[];
  orders: Record<PracticeCard, PracticeOrder>;
  energy: number;
  garyHealth: number;
  enemyHealth: number;
  enemyPresent: boolean;
}

export type PracticeAction =
  | {type: 'select'; card: PracticeCard}
  | {type: 'place'; lane: number}
  | {type: 'order'; card: PracticeCard; order: PracticeOrder}
  | {type: 'lock'}
  | {type: 'continue'}
  | {type: 'restart'};

export function initialPracticeState(): PracticeState {
  return {
    step: 'select-gary',
    round: 1,
    selected: null,
    lanes: [null, null, null, null],
    orders: {gary: 'rest', steve: 'rest'},
    energy: 1,
    garyHealth: PRACTICE_CARDS.gary.health,
    enemyHealth: 25,
    enemyPresent: false,
  };
}

export function practiceTargetLane(state: PracticeState): number | null {
  return state.step === 'place-gary' ? 0 : state.step === 'place-steve' ? 2 : null;
}

export function canLockPractice(state: PracticeState): boolean {
  return ['lock-one', 'lock-two', 'lock-three'].includes(state.step);
}

/** Only the next taught action can advance; invalid/duplicate inputs are inert. */
export function practiceReducer(state: PracticeState, action: PracticeAction): PracticeState {
  if (action.type === 'restart') return initialPracticeState();
  if (action.type === 'select') {
    if (
      (state.step === 'select-gary' && action.card === 'gary') ||
      (state.step === 'select-steve' && action.card === 'steve')
    ) {
      return {
        ...state,
        selected: action.card,
        step: action.card === 'gary' ? 'place-gary' : 'place-steve',
      };
    }
  }
  if (action.type === 'place') {
    const card = state.selected;
    if (
      card &&
      action.lane === practiceTargetLane(state) &&
      !state.lanes[action.lane] &&
      state.energy >= PRACTICE_CARDS[card].playCost
    ) {
      const lanes = [...state.lanes];
      lanes[action.lane] = card;
      return {
        ...state,
        lanes,
        selected: null,
        energy: state.energy - PRACTICE_CARDS[card].playCost,
        step: card === 'gary' ? 'lock-one' : 'guard-two',
      };
    }
  }
  if (action.type === 'order') {
    const guard =
      (state.step === 'guard-two' || state.step === 'guard-three') &&
      action.card === 'gary' &&
      action.order === 'guard';
    const attack = state.step === 'attack-three' && action.card === 'steve' && action.order === 'attack';
    const cost = guard ? 1 : PRACTICE_CARDS[action.card].attackCost;
    if ((guard || attack) && state.energy >= cost) {
      return {
        ...state,
        orders: {...state.orders, [action.card]: action.order},
        energy: state.energy - cost,
        step: attack ? 'guard-three' : state.step === 'guard-two' ? 'lock-two' : 'lock-three',
      };
    }
  }
  if (action.type === 'lock' && canLockPractice(state)) {
    if (state.round === 1) {
      return {...state, step: 'result-one', enemyPresent: true};
    }
    // Both Garys are Nature: no elemental bonus. Guard halves incoming damage,
    // rounding up, just as game/engine.py does. Steve attacks an empty lane.
    const guardedDamage = Math.ceil(PRACTICE_CARDS.gary.attack / 2);
    return {
      ...state,
      garyHealth: state.garyHealth - guardedDamage,
      enemyHealth: state.round === 3 ? state.enemyHealth - PRACTICE_CARDS.steve.attack : state.enemyHealth,
      step: state.round === 2 ? 'result-two' : 'complete',
    };
  }
  if (action.type === 'continue') {
    if (state.step === 'result-one' || state.step === 'result-two') {
      const round = state.step === 'result-one' ? 2 : 3;
      return {
        ...state,
        round,
        energy: round,
        orders: {gary: 'rest', steve: 'rest'},
        step: round === 2 ? 'select-steve' : 'attack-three',
      };
    }
  }
  return state;
}
