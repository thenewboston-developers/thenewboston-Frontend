import {Tribe, TribesJob, TribesPanelProps, TribesState} from 'types/tribes';

import Category, {WEAPON_CATEGORIES} from '../Combat/Category';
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
      Each defense stops only its listed categories on its own plot, weakest first. A shared health bar protects against
      both Ground and Artillery. Fire bypasses wooden defenses. Knocked-out defenses stop nothing until repaired.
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
            (weapon.unlimited_range || distance(origin, plot) <= weapon.range)
          );
        });
        const healthOf = (unit: (typeof guards)[number]) =>
          unit.health ?? state.catalog.defenses[unit.item] * unit.quantity;
        const health = guards.reduce((sum, unit) => sum + healthOf(unit), 0);
        const damage = threats.reduce((sum, unit) => sum + state.catalog.units[unit.item].damage * unit.quantity, 0);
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
            {state.catalog.defense_categories && (
              <S.TableScroll>
                <S.Table>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Rival damage in range</th>
                      <th>Defenses standing here</th>
                    </tr>
                  </thead>
                  <tbody>
                    {WEAPON_CATEGORIES.map((category) => {
                      const matching = threats.filter((unit) => state.catalog.units[unit.item].category === category);
                      const shielding = guards.filter(
                        (unit) =>
                          state.catalog.defense_categories?.[unit.item]?.includes(category) && healthOf(unit) > 0,
                      );
                      const incoming = matching.reduce(
                        (sum, unit) => sum + state.catalog.units[unit.item].damage * unit.quantity,
                        0,
                      );
                      const fire = matching.some((unit) => state.catalog.units[unit.item].fire);
                      return (
                        <tr key={category}>
                          <td>{label(category)}</td>
                          <td>
                            {count(incoming)}
                            {fire ? ' · includes fire' : ''}
                          </td>
                          <td>
                            {shielding.length
                              ? shielding
                                  .map(
                                    (unit) =>
                                      `${label(unit.item)} (${count(healthOf(unit))}${state.catalog.burns?.includes(unit.item) ? ', burns' : ''})`,
                                  )
                                  .join(', ')
                              : 'None'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </S.Table>
              </S.TableScroll>
            )}
            {guards.map((unit) => (
              <S.Row key={unit.id}>
                <span>
                  {label(unit.item)} <Category catalog={state.catalog} item={unit.item} />
                </span>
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
