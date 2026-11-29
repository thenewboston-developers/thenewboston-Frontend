import {ReactNode, useState} from 'react';
import {Clock, Hammer, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesInventory, TribesPanelProps, TribesPlot} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, duration, label, time} from '../common';

import {queueEnd, shortage} from './rules';
import * as S from './Styles';
import {list} from './words';

// The order for one building on one plot. Where it goes is settled before this form opens (a facility by the game,
// a land upgrade by the plot it was opened on), so all that is left to choose is which store pays for it.
const Build = ({
  act,
  busy,
  canPlay,
  item,
  note,
  now,
  onDone,
  plot,
  state,
  submit,
  tribe,
}: TribesPanelProps & {item: string; note: ReactNode; onDone: () => void; plot: TribesPlot; submit: string}) => {
  const {catalog} = state;
  const definition = catalog.recipes[item];
  const inputs = Object.entries(definition.inputs);
  const pack = state.viewer?.inventory ?? {};
  const warehouse = tribe?.inventory ?? {};
  const covers = (stock: TribesInventory) => !shortage(inputs, stock).length;
  // The warehouse pays unless only the pack can
  const [source, setSource] = useState<TribesAccount>(() =>
    !covers(warehouse) && covers(pack) ? 'personal' : 'tribe',
  );
  const stock = source === 'tribe' ? warehouse : pack;
  const other = source === 'tribe' ? pack : warehouse;
  const missing = shortage(inputs, stock);
  const finish = queueEnd(state, now) + definition.seconds * 1000;
  const reserved = state.jobs.filter(
    (job) => job.plot_id === plot.id && job.kind === 'build' && ['working', 'queued'].includes(job.status),
  );

  let warning: ReactNode = '';
  if (plot.tribe_id !== tribe?.id) warning = 'Your tribe must own this plot before building here.';
  else if (plot.buildings.includes(item) || reserved.some((job) => job.item === item))
    warning = 'This upgrade is already built or on its way.';
  else if (plot.buildings.length + reserved.length >= catalog.building_capacity)
    warning = 'This plot has no building space left.';
  else if (finish > now + catalog.queue_seconds * 1000)
    warning = `This would push your worker past ${Math.round(catalog.queue_seconds / 3600)} hours of queued work.`;
  else if (finish > new Date(state.tournament.ends_at).getTime()) warning = 'This would finish after the final battle.';
  else if (missing.length)
    warning = (
      <>
        {source === 'tribe' ? 'The warehouse' : 'Your pack'} is short {list(missing, 'and')}.
        {covers(other) && (
          <>
            {' '}
            {source === 'tribe' ? 'Your pack' : 'The warehouse'} has enough.{' '}
            <S.TextButton onClick={() => setSource(source === 'tribe' ? 'personal' : 'tribe')} type="button">
              Use {source === 'tribe' ? 'my pack' : 'the warehouse'}
            </S.TextButton>
          </>
        )}
      </>
    );

  return (
    <>
      <S.BuildNote>{note}</S.BuildNote>
      <S.FieldGroup as="div">
        Materials
        <S.Ingredients>
          {inputs.map(([entry, need]) => (
            <S.Ingredient $short={(stock[entry] ?? 0) < need} key={entry}>
              <ItemIcon item={entry} size={26} />
              <span>
                {count(need)} {label(entry)}
                <small>
                  <S.Stock $used={source === 'personal'}>Pack {count(pack[entry])}</S.Stock>
                  {' · '}
                  <S.Stock $used={source === 'tribe'}>Warehouse {count(warehouse[entry])}</S.Stock>
                </small>
              </span>
            </S.Ingredient>
          ))}
        </S.Ingredients>
      </S.FieldGroup>
      <ActionForm
        act={act}
        action="queue"
        disabled={busy || !canPlay}
        fixed={{item, kind: 'build', plot_id: plot.id, quantity: 1}}
        icon={<Hammer size={16} />}
        onSuccess={onDone}
        resetOnSuccess={false}
        submit={submit}
        submitDisabled={!!warning}
      >
        <AccountField label="Use materials from" mode="goods" name="source" onChange={setSource} value={source} />
        <S.Estimate>
          <Clock size={18} />
          <span>
            Takes <strong>{duration(definition.seconds)}</strong> of your worker’s time. Done around{' '}
            <strong>{time(new Date(finish).toISOString())}</strong>.
          </span>
        </S.Estimate>
        {warning && (
          <S.Estimate $warning role="status">
            <TriangleAlert size={18} />
            <span>{warning}</span>
          </S.Estimate>
        )}
      </ActionForm>
    </>
  );
};

export default Build;
