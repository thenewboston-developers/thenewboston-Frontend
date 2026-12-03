import {useState} from 'react';
import {Swords} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {
  AccountField,
  ActionForm,
  count,
  CountryField,
  duration,
  label,
  NumberField,
  ownedPlots,
  PlotField,
} from '../common';
import Flag from '../components/Flag';
import * as S from '../Styles';
import WorldMap from '../WorldMap';

const Military = ({act, busy, canPlay, state, tribe}: TribesPanelProps) => {
  const [craftedItem, setCraftedItem] = useState(Object.keys(state.catalog.units)[0] ?? '');
  const [selected, setSelected] = useState<number | null>(null);
  const leader = tribe?.leader_id === state.viewer?.id;
  const recipe = state.catalog.recipes[craftedItem];
  const units = state.units.filter((unit) => unit.tribe_id === tribe?.id);
  const weapon = units.find((unit) => unit.id === selected);
  const range = weapon ? state.catalog.units[weapon.item]?.range : undefined;

  const renderTarget = (id: number | null | undefined) => {
    const target = state.tribes.find((entry) => entry.id === id);
    if (!target) return 'No target selected';
    return (
      <>
        Aimed at <Flag code={target.country_code} decorative name={target.name} size={16} /> {target.name}
      </>
    );
  };

  return (
    <S.Stack>
      <S.Card>
        <S.Eyebrow>
          <Swords size={14} /> Country arsenal
        </S.Eyebrow>
        <h2>Build together. The leader aims.</h2>
        <S.Muted>
          Every member can make weapons. The elected leader controls their placement, targets and market listings. Range
          counts whole plots across both land and sea. Land cannot be captured.
        </S.Muted>
        <S.Hint>
          Finished weapons wait in the country armory until the leader deploys them. They do not fight while unplaced.
        </S.Hint>
      </S.Card>
      <S.Card>
        <h2>Manufacture a weapon</h2>
        <ActionForm
          act={act}
          action="queue_job"
          disabled={!canPlay || busy}
          fixed={{kind: 'craft', item: craftedItem, quantity: 1}}
          resetOnSuccess={false}
          submit="Queue weapon"
        >
          <S.Field>
            Weapon
            <select onChange={(event) => setCraftedItem(event.target.value)} value={craftedItem}>
              {Object.keys(state.catalog.units).map((entry) => (
                <option key={entry} value={entry}>
                  {label(entry)}
                </option>
              ))}
            </select>
          </S.Field>
          <S.Hint>
            {duration(recipe?.seconds ?? 0)} ·{' '}
            {Object.entries(recipe?.inputs ?? {})
              .map(([good, amount]) => `${amount} ${label(good).toLowerCase()}`)
              .join(', ')}
            {recipe?.facility ? ` · Requires a country ${label(recipe.facility).toLowerCase()}` : ''}
          </S.Hint>
          <AccountField label="Materials from" mode="goods" name="source" />
        </ActionForm>
      </S.Card>
      <S.Card>
        <WorldMap
          ranges={weapon?.plot_id != null && range ? [{plotId: weapon.plot_id, radius: range}] : []}
          selectedId={weapon?.plot_id}
          state={state}
          tribe={tribe}
        />
      </S.Card>
      <S.Cards $min={320}>
        {units.map((unit) => (
          <S.Card key={unit.id}>
            <S.Row>
              <S.RowMain>
                <ItemIcon item={unit.item} size={36} />
                <div>
                  <h3>{label(unit.item)}</h3>
                  <S.Hint>
                    {unit.plot_id === null
                      ? 'In the country armory · awaiting leader placement'
                      : `Plot #${unit.plot_id} · Tile ${(unit.x ?? 0) + 1}, ${(unit.y ?? 0) + 1}`}
                  </S.Hint>
                </div>
              </S.RowMain>
              <S.Badge>
                {state.catalog.defenses[unit.item]
                  ? `${count(state.catalog.defenses[unit.item])} defense`
                  : `${count(state.catalog.units[unit.item]?.damage)} damage`}
              </S.Badge>
            </S.Row>
            {unit.plot_id !== null && (
              <S.Button $secondary onClick={() => setSelected(unit.id)}>
                Show range
              </S.Button>
            )}
            {state.catalog.units[unit.item] && (
              <S.Hint>
                Range {state.catalog.units[unit.item].range} plots · {renderTarget(unit.target_id)}
              </S.Hint>
            )}
            {leader && canPlay && (
              <ActionForm
                act={act}
                action="deploy"
                disabled={busy}
                fixed={{unit_id: unit.id}}
                submit={unit.plot_id === null ? 'Deploy from armory' : 'Save position and target'}
                transform={(data) => ({...data, tile_x: Number(data.tile_x) - 1, tile_y: Number(data.tile_y) - 1})}
              >
                <PlotField
                  plots={ownedPlots(state, tribe).filter(
                    (plot) => (unit.item === 'war_galley') === (plot.terrain === 'sea'),
                  )}
                  selected={unit.plot_id ?? undefined}
                />
                <S.InlineFields>
                  <NumberField label="Tile column (1–16)" max={16} min={1} name="tile_x" />
                  <NumberField label="Tile row (1–16)" max={16} min={1} name="tile_y" />
                </S.InlineFields>
                {state.catalog.units[unit.item] && (
                  <CountryField
                    countries={state.tribes.filter((entry) => entry.id !== tribe?.id)}
                    initial={unit.target_id}
                    label="Target"
                    name="target_id"
                    placeholder="No target"
                  />
                )}
                <S.Hint>
                  The destination must be a free footprint in your territory. Targets must be within range from the new
                  position.
                </S.Hint>
              </ActionForm>
            )}
          </S.Card>
        ))}
      </S.Cards>
      {!units.length && (
        <S.Card>
          <S.Muted>
            No finished weapons or defenses yet. Battering rams and scorpions can be made without a workshop.
          </S.Muted>
        </S.Card>
      )}
      <S.Card>
        <h2>Weapon catalog</h2>
        <S.TableScroll>
          <S.Table>
            <thead>
              <tr>
                <th>Weapon</th>
                <th>Damage</th>
                <th>Range in plots</th>
                <th>Build cost</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(state.catalog.units).map(([item, stats]) => (
                <tr key={item}>
                  <td>{label(item)}</td>
                  <td>{stats.damage}</td>
                  <td>{stats.range}</td>
                  <td>
                    {Object.entries(state.catalog.recipes[item]?.inputs ?? {})
                      .map(([good, amount]) => `${amount} ${label(good)}`)
                      .join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </S.Table>
        </S.TableScroll>
      </S.Card>
    </S.Stack>
  );
};
export default Military;
