// A country's capital, at the top of its town hall: the health it has left, what losing it means and, for a rival's
// leader, the plan of an attack on it. A capital is the one target every country has from kickoff.

import {Shield} from 'lucide-react';

import {Tribe, TribesBuilding, TribesPanelProps, TribesPlot} from 'types/tribes';

import {count, memberName} from '../common';
import * as S from '../Styles';

import Attack from './Attack';
import Health from './Health';

const CapitalCard = ({
  act,
  busy,
  canPlay,
  hall,
  now,
  owner,
  plot,
  state,
  tribe,
}: TribesPanelProps & {
  // The town hall the capital stands or falls with
  hall: TribesBuilding;
  // The country the capital belongs to
  owner: Tribe;
  // The plot it stands on
  plot?: TribesPlot;
}) => {
  const {health, max_health: most} = hall;
  if (health == null || most == null) return null;
  const own = owner.id === tribe?.id;
  const fallen = health === 0;
  const lost = most - health;
  const leader = !!tribe && tribe.leader_id === state.viewer?.id;
  const title = own ? 'Your capital' : `${owner.name}’s capital`;

  const renderNote = () => {
    if (fallen) {
      return own
        ? 'Your capital has fallen. It cannot be attacked again, and your country plays on with everything else it has.'
        : `${owner.name}’s capital has fallen. It cannot be attacked again.`;
    }
    if (own) {
      return 'Rivals can attack your capital at any time. The health it loses scores for them and against you, and it never comes back: a capital cannot be repaired. Only the defenses on this plot protect it.';
    }
    return `Every point of health this capital loses scores for the attacker and against ${owner.name}, and it never comes back. The defenses on this plot stop what they can first.`;
  };

  // Who may attack, for a rival's citizen who cannot
  const renderOrders = () => {
    if (own || fallen || !tribe || !canPlay) return null;
    if (leader) return null;
    return tribe.leader_id === null
      ? 'Only a leader launches attacks, and your country has no leader yet.'
      : `Only your leader, ${memberName(state, tribe.leader_id)}, launches attacks.`;
  };

  const orders = renderOrders();
  return (
    <S.Card aria-label={title}>
      <S.Eyebrow>
        <Shield aria-hidden size={14} /> Capital
      </S.Eyebrow>
      <h2>{title}</h2>
      <S.Stack>
        <Health down="Fallen" entity={hall} name={title} />
        <S.Hint>
          {lost > 0 && !fallen && `${count(lost)} health lost so far. `}
          {renderNote()}
          {hall.targeted && ' An attack is on its way to this capital.'}
          {orders && ` ${orders}`}
        </S.Hint>
        {!own && plot && (
          <Attack
            act={act}
            busy={busy}
            canPlay={canPlay}
            now={now}
            plot={plot}
            state={state}
            target={hall}
            tribe={tribe}
          />
        )}
      </S.Stack>
    </S.Card>
  );
};

export default CapitalCard;
