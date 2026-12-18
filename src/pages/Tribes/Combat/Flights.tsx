import {TribesPanelProps} from 'types/tribes';

import {count, date, duration, label, tribeName} from '../common';
import * as S from '../Styles';

import {targetName} from './capital';
import Forecast from './Forecast';

const Flights = ({
  go,
  now,
  plotId,
  state,
  tribe,
}: Pick<TribesPanelProps, 'go' | 'now' | 'state' | 'tribe'> & {plotId?: number}) => {
  const flights = (state.attacks ?? []).filter(
    (attack) => attack.status === 'in_flight' && (plotId === undefined || attack.target_plot_id === plotId),
  );
  if (!flights.length) return null;
  return (
    <S.Card>
      <h2>Attacks in flight</h2>
      {flights.map((attack) => {
        const incoming = attack.target_tribe_id === tribe?.id;
        const hold = attack.forecast.defenses.reduce((sum, defense) => sum + defense.health, 0);
        const needed = Math.max(0, attack.sent - hold);
        return (
          <S.Card aria-label={`${incoming ? 'Incoming attack' : 'Attack'} #${attack.id}`} key={attack.id}>
            <h3>
              {tribeName(state, attack.attacker_id)} → {tribeName(state, attack.target_tribe_id)}
            </h3>
            <p>
              {targetName(attack.target_item)} · lands in{' '}
              {duration(Math.max(0, Date.parse(attack.lands_at) - now) / 1000)} ({date(attack.lands_at)})
            </p>
            <S.Hint>
              {attack.weapons.map((weapon) => `${label(weapon.item)} (${count(weapon.damage)})`).join(' + ')}
            </S.Hint>
            <Forecast forecast={attack.forecast} />
            {incoming && (
              <S.Hint>
                Defenses on this plot hold {count(hold)}.{' '}
                {needed
                  ? `Build or repair defenses for ${count(needed)} more health before it lands to keep the target untouched.`
                  : 'They currently stop the whole attack.'}{' '}
                Citizens with shared access can build defenses or queue repairs. The target stays put until every
                incoming attack lands.
              </S.Hint>
            )}
            {go && (
              <S.Button
                $secondary
                onClick={() => go(`world?plot=${attack.target_plot_id}&target=${attack.target_id}`)}
                type="button"
              >
                Open target plot
              </S.Button>
            )}
          </S.Card>
        );
      })}
    </S.Card>
  );
};

export default Flights;
