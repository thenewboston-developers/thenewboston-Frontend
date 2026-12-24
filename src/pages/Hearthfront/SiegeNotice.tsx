import {Clock3, Flame} from 'lucide-react';

import {DEFAULT_SIEGE_START_ROUND, siegeStatus} from './siege';

import './siege.css';

export default function SiegeNotice({
  round,
  startRound = DEFAULT_SIEGE_START_ROUND,
  resolved = false,
}: {
  round: number;
  startRound?: number;
  resolved?: boolean;
}) {
  const siege = siegeStatus(round, startRound);
  if (!siege) return null;
  const active = siege.roundsUntil === 0;
  const Icon = active ? Flame : Clock3;
  return (
    <div className={`siege-notice${active ? ' is-active' : ''}`} role="status" aria-live="polite" aria-atomic="true">
      <Icon size={19} aria-hidden="true" />
      <div>
        <strong>
          {active
            ? resolved
              ? `Siege dealt ${siege.damage} damage to both forts this round`
              : `Siege: both forts take ${siege.damage} damage this round`
            : `Siege begins in ${siege.roundsUntil} ${siege.roundsUntil === 1 ? 'round' : 'rounds'}`}
        </strong>
        <p>
          {active
            ? 'At round end, even with every lane defended. Increases by 1 each round.'
            : `Round ${startRound}: 1 damage to both forts, then +1 each round. Defenders cannot block it.`}
        </p>
      </div>
    </div>
  );
}
