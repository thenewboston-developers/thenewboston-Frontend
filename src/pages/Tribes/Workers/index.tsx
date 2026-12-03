import {useState} from 'react';
import {ArrowDown, ArrowRight, ArrowUp, Hammer, Timer, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, duration, label, ownedPlots, PlotField} from '../common';
import {availableRoom} from '../economy';
import * as S from '../Styles';

// On the overview the queue stands alone, away from the forms that fill it, so it links to them
export const WorkerQueue = ({
  act,
  busy,
  canPlay,
  go,
  now,
  overview,
  state,
}: TribesPanelProps & {overview?: boolean}) => {
  const [speedAccount, setSpeedAccount] = useState<TribesAccount>('personal');
  const jobs = state.jobs
    .filter((job) => job.user_id === state.viewer?.id && ['queued', 'working'].includes(job.status))
    .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at) || a.id - b.id);
  const queued = jobs.filter((job) => job.status === 'queued' && Date.parse(job.start_at) > now);
  return (
    <S.Card>
      {overview ? (
        <S.PanelTitle>
          <div>
            <S.Eyebrow>
              <Timer size={14} /> Your work
            </S.Eyebrow>
            <h2>Work queue</h2>
          </div>
          {canPlay && go && (
            <S.Button $secondary $size="small" onClick={() => go('production')} type="button">
              Queue work <ArrowRight size={14} />
            </S.Button>
          )}
        </S.PanelTitle>
      ) : (
        <>
          <S.Eyebrow>
            <Timer size={14} /> Your work
          </S.Eyebrow>
          <h2>Work queue</h2>
        </>
      )}
      <S.Muted>
        You do one job at a time. Materials reserved for queued work still occupy their original storage.
      </S.Muted>
      {canPlay && jobs.some((job) => ['build', 'upgrade'].includes(job.kind)) && (
        <AccountField
          label="Pay for construction speed-ups from"
          mode="tnb"
          onChange={setSpeedAccount}
          value={speedAccount}
        />
      )}
      {!jobs.length && (
        <S.Hint>
          No work queued. Gather or craft {overview ? 'in Production' : 'below'}, or place buildings on the world map.
        </S.Hint>
      )}
      {jobs.map((job) => (
        <S.Row key={job.id}>
          <S.RowMain>
            <ItemIcon item={job.item} size={30} />
            <div>
              <strong>{label(job.item)}</strong>
              <small>
                {label(job.kind)} ·{' '}
                {job.kind === 'gather'
                  ? `About ${count(job.expected_amount)} expected`
                  : `${count(job.completed)} / ${count(job.quantity)}`}{' '}
                · {duration(Math.max(0, Date.parse(job.end_at) - now) / 1000)} left
              </small>
              {job.storage_warning && (
                <S.Hint role="status">The destination may overflow; excess output will be lost.</S.Hint>
              )}
            </div>
          </S.RowMain>
          {canPlay && (
            <S.Actions>
              {queued.includes(job) && (
                <>
                  <S.Button
                    $secondary
                    aria-label={`Move ${label(job.item).toLowerCase()} earlier`}
                    disabled={busy || queued.indexOf(job) === 0}
                    onClick={() =>
                      act('move_job', {job_id: job.id, before_job_id: queued[queued.indexOf(job) - 1]?.id ?? null})
                    }
                  >
                    <ArrowUp size={16} />
                  </S.Button>
                  <S.Button
                    $secondary
                    aria-label={`Move ${label(job.item).toLowerCase()} later`}
                    disabled={busy || queued.indexOf(job) === queued.length - 1}
                    onClick={() =>
                      act('move_job', {job_id: job.id, before_job_id: queued[queued.indexOf(job) + 2]?.id ?? null})
                    }
                  >
                    <ArrowDown size={16} />
                  </S.Button>
                </>
              )}
              <S.Button $secondary disabled={busy} onClick={() => act('cancel_job', {job_id: job.id})}>
                Cancel
              </S.Button>
              {['build', 'upgrade'].includes(job.kind) &&
                !state.catalog.units[job.item] &&
                !state.catalog.defenses[job.item] && (
                  <S.Button
                    disabled={busy || !job.speed_up_price}
                    onClick={() => act('speed_up', {job_id: job.id, account: speedAccount})}
                  >
                    Finish · {count(job.speed_up_price)} TNB
                  </S.Button>
                )}
            </S.Actions>
          )}
        </S.Row>
      ))}
      {(!overview || jobs.length > 0) && (
        <S.Hint>
          Cancelling your own work returns unused materials. Paid speed-ups are final. Gathering, crafting, weapons and
          defenses cannot be sped up.
        </S.Hint>
      )}
    </S.Card>
  );
};

const Workers = (props: TribesPanelProps) => {
  const [destination, setDestination] = useState<TribesAccount>('tribe');
  const [gatherDestination, setGatherDestination] = useState<TribesAccount>('tribe');
  const [gatherHours, setGatherHours] = useState(1);
  const [gatherItem, setGatherItem] = useState('wheat');
  const [item, setItem] = useState('bread');
  const [quantity, setQuantity] = useState(1);
  const {act, busy, canPlay, go, state, tribe} = props;
  const crafts = Object.keys(state.catalog.recipes).filter(
    (entry) => !state.catalog.buildings[entry] && !state.catalog.units[entry] && !state.catalog.defenses[entry],
  );
  const room = availableRoom(state, tribe, destination, item);
  const recipe = state.catalog.recipes[item];
  const gatherRoom = availableRoom(state, tribe, gatherDestination, gatherItem);
  const tool = gatherItem === 'timber' ? 'axe' : 'pickaxe';
  const boosted =
    ['timber', 'stone', 'iron_ore', 'coal'].includes(gatherItem) && (state.viewer?.inventory[tool] ?? 0) > 0;
  const gatherExpected =
    gatherHours *
    state.catalog.gather_rate *
    (boosted ? 2 : 1) *
    (tribe?.hungry && !['wheat', 'fish'].includes(gatherItem) ? 0.5 : 1);

  return (
    <S.Stack>
      <WorkerQueue {...props} />
      <S.Grid $even>
        <S.Card>
          <S.Eyebrow>By hand</S.Eyebrow>
          <h2>Gather resources</h2>
          <S.Muted>
            Gather from a country plot. The tools currently in your pack improve output; tools in storage or sell
            listings do not. There is no gatherer limit.
          </S.Muted>
          {tribe?.hungry && (
            <S.Banner $tone="gold">
              Your country is hungry. Non-food gathering yields half; wheat and fish remain at full output.
            </S.Banner>
          )}
          <ActionForm
            act={act}
            action="queue_job"
            disabled={!canPlay || busy}
            fixed={{kind: 'gather'}}
            submit="Queue gathering"
          >
            <PlotField plots={ownedPlots(state, tribe)} />
            <S.Field>
              Resource
              <select name="item" onChange={(event) => setGatherItem(event.target.value)} required value={gatherItem}>
                {Object.values(state.catalog.land)
                  .map((entry) => entry.resource)
                  .filter((resource, index, values) => values.indexOf(resource) === index)
                  .map((resource) => (
                    <option key={resource} value={resource}>
                      {label(resource)}
                    </option>
                  ))}
              </select>
            </S.Field>
            <S.Field>
              Hours
              <input
                max={24}
                min={1}
                name="hours"
                onChange={(event) => setGatherHours(Number(event.target.value))}
                required
                step={1}
                type="number"
                value={gatherHours}
              />
            </S.Field>
            <AccountField
              label="Deliver to"
              mode="goods"
              name="destination"
              onChange={setGatherDestination}
              value={gatherDestination}
            />
            {gatherExpected > gatherRoom && (
              <S.Banner $tone="gold" role="status">
                About {count(gatherExpected)} expected, with {count(gatherRoom)} spaces free now. Output that does not
                fit is lost.
              </S.Banner>
            )}
          </ActionForm>
          <S.Hint>
            Output is an estimate. Deposits, food supply and the tools you carry determine the amount as work happens.
            Overflow is lost and recorded.
          </S.Hint>
        </S.Card>
        <S.Card>
          <S.Eyebrow>Recipes</S.Eyebrow>
          <h2>Craft goods and food</h2>
          <ActionForm
            act={act}
            action="queue_job"
            disabled={!canPlay || busy}
            fixed={{kind: 'craft', item, quantity, destination}}
            resetOnSuccess={false}
            submit="Queue crafting"
          >
            <PlotField plots={ownedPlots(state, tribe)} selected={ownedPlots(state, tribe)[0]?.id} />
            <S.Field>
              Recipe
              <select onChange={(event) => setItem(event.target.value)} value={item}>
                {crafts.map((entry) => (
                  <option key={entry} value={entry}>
                    {label(entry)}
                  </option>
                ))}
              </select>
            </S.Field>
            <S.Hint>
              {Object.entries(recipe?.inputs ?? {})
                .map(([good, amount]) => `${count(amount)} ${label(good).toLowerCase()}`)
                .join(' + ')}{' '}
              · {duration(recipe?.seconds ?? 0)} each{recipe?.facility ? ` · Requires ${label(recipe.facility)}` : ''}
            </S.Hint>
            <S.Field>
              Quantity
              <input
                min={1}
                onChange={(event) => setQuantity(Number(event.target.value))}
                required
                step={1}
                type="number"
                value={quantity}
              />
            </S.Field>
            <AccountField label="Materials from" mode="goods" name="source" />
            <AccountField
              label="Deliver to"
              mode="goods"
              name="destination"
              onChange={setDestination}
              value={destination}
            />
            {quantity > room && (
              <S.Banner $tone="gold" role="status">
                <TriangleAlert size={18} />
                Only {count(room)} spaces are free now. Output that does not fit when work finishes will be lost.
              </S.Banner>
            )}
          </ActionForm>
        </S.Card>
      </S.Grid>
      <S.Card>
        <S.Eyebrow>
          <Hammer size={14} /> Autonomous production
        </S.Eyebrow>
        <h2>Build on the map</h2>
        <S.Muted>
          Place farms, docks, mines, houses and other buildings on a plot’s tiles. Production buildings run on their own
          and stop when their store fills. Collect what fits, then upgrade their output and capacity.
        </S.Muted>
        <S.Button onClick={() => go?.('world')}>Open world map</S.Button>
      </S.Card>
    </S.Stack>
  );
};
export default Workers;
