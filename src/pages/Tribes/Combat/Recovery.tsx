import {useState} from 'react';

import {TribesAccount, TribesHealth, TribesPanelProps} from 'types/tribes';

import {AccountField, count, duration, label} from '../common';
import * as S from '../Styles';
import {schedule} from '../World/Build';

export const goods = (inputs: Record<string, number>) =>
  Object.entries(inputs)
    .map(([item, amount]) => `${count(amount)} ${label(item).toLowerCase()}`)
    .join(', ');

const Recovery = ({
  act,
  busy,
  canPlay,
  entity,
  now,
  onChanged,
  plotId,
  state,
  tribe,
}: TribesPanelProps & {
  entity: TribesHealth & {id: number; item: string};
  onChanged?: () => void;
  plotId: number;
}) => {
  const [source, setSource] = useState<TribesAccount>('tribe');
  const inventory = source === 'tribe' ? tribe?.inventory : state.viewer?.inventory;
  const job = state.jobs.find(
    (entry) =>
      entry.building_id === entity.id &&
      ['repair', 'rearm'].includes(entry.kind) &&
      ['queued', 'working'].includes(entry.status),
  );
  if (!canPlay || !tribe) return null;
  if (entity.recovery_job_id || job)
    return <S.Hint>Recovery work is queued or under way. Open Work to manage it.</S.Hint>;
  if (!entity.repair && !entity.rearm) return null;
  return (
    <S.Stack>
      <AccountField mode="goods" label="Use materials from" onChange={setSource} value={source} />
      {(['repair', 'rearm'] as const).map((kind) => {
        const quote = entity[kind];
        if (!quote) return null;
        const short = Object.entries(quote.inputs).some(([item, amount]) => (inventory?.[item] ?? 0) < amount);
        const timing = schedule(state, now, quote.seconds);
        const title = kind === 'repair' ? 'Repair' : 'Re-arm';
        return (
          <div key={kind}>
            <S.Hint>
              {title}: {goods(quote.inputs)} · {duration(quote.seconds)}
            </S.Hint>
            <S.Button
              disabled={busy || short || !!timing.problem}
              onClick={async () => {
                if (await act('queue_job', {building_id: entity.id, kind, plot_id: plotId, source})) onChanged?.();
              }}
              type="button"
            >
              Queue {title.toLowerCase()}
            </S.Button>
            {short && <S.Hint>Not enough materials in {source === 'tribe' ? 'country storage' : 'your pack'}.</S.Hint>}
            {timing.problem && (
              <S.Hint>
                {timing.problem === 'queue'
                  ? 'Your work queue is full.'
                  : 'This work would finish after the tournament ends.'}
              </S.Hint>
            )}
          </div>
        );
      })}
    </S.Stack>
  );
};

export default Recovery;
