import {Tribe, TribesJob, TribesPanelProps, TribesState} from 'types/tribes';

import Health from '../Combat/Health';
import {count, distance, label} from '../common';
import {placeName} from '../places';
import * as S from '../Styles';
import {clock} from '../Workers/model';

const Defenses = ({
  canPlay,
  go,
  now,
  sites,
  state,
  tribe,
}: Pick<TribesPanelProps, 'canPlay' | 'go' | 'now'> & {
  sites: TribesJob[];
  state: TribesState;
  tribe: Tribe;
}) => (
  <S.Card>
    <S.PanelTitle>
      <h2>Plot defenses</h2>
      {go && canPlay && (
        <S.Button $secondary onClick={() => go('world?build=defense')} type="button">
          Build a defense
        </S.Button>
      )}
    </S.PanelTitle>
    <S.Muted>
      Each defense protects only its own plot. The weakest takes damage first. Knocked-out defenses stop nothing until
      repaired.
    </S.Muted>
    {state.plots
      .filter((plot) => plot.tribe_id === tribe.id)
      .map((plot) => {
        const guards = state.units.filter(
          (unit) => unit.plot_id === plot.id && state.catalog.defenses[unit.item] !== undefined,
        );
        const threats = state.units.filter((unit) => {
          const weapon = state.catalog.units[unit.item];
          const origin = state.plots.find((entry) => entry.id === unit.plot_id);
          return (
            weapon &&
            origin &&
            unit.tribe_id !== tribe.id &&
            unit.listing_id == null &&
            unit.health !== 0 &&
            unit.armed !== false &&
            distance(origin, plot) <= weapon.range
          );
        });
        const damage = threats.reduce((sum, unit) => sum + state.catalog.units[unit.item].damage * unit.quantity, 0);
        const health = guards.reduce(
          (sum, unit) => sum + (unit.health ?? state.catalog.defenses[unit.item] * unit.quantity),
          0,
        );
        return (
          <section aria-label={`Defenses on ${placeName(state, plot)}`} key={plot.id}>
            <S.Row>
              <strong>{placeName(state, plot)}</strong>
              {go && (
                <S.Button $secondary $size="small" onClick={() => go(`world?plot=${plot.id}`)} type="button">
                  Open plot
                </S.Button>
              )}
            </S.Row>
            <S.Hint>
              {count(health)} defense health · {count(damage)} armed rival damage could reach this plot. Actual attacks
              appear above.
            </S.Hint>
            {guards.map((unit) => (
              <S.Row key={unit.id}>
                <span>{label(unit.item)}</span>
                <Health compact entity={unit} name={label(unit.item)} />
              </S.Row>
            ))}
            {sites
              .filter((job) => job.plot_id === plot.id)
              .map((job) => (
                <S.Hint key={job.id}>
                  {label(job.item)} being built · done {clock(Date.parse(job.end_at), now)}
                </S.Hint>
              ))}
          </section>
        );
      })}
  </S.Card>
);

export default Defenses;
