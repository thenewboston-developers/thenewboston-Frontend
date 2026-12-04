import {ReactNode} from 'react';
import {ChevronRight, TriangleAlert} from 'lucide-react';

import {count, label, plural} from '../common';

import {Delivery} from './model';
import * as S from './Styles';

// A change to the job that loses less, and what it would lead to
export interface Remedy {
  icon: ReactNode;
  key: string;
  onChoose: () => void;
  result: string;
  text: string;
}

// How much of a delivery a place would take, in a few words
export const fits = ({amount, lost}: Delivery, about?: boolean) => {
  const kept = amount - lost;
  if (!lost) return 'All of it fits';
  return `${about ? 'About ' : ''}${count(kept)} of ${count(amount)} ${kept === 1 ? 'fits' : 'fit'}`;
};

// Why the store has too little room, in a sentence. Work already queued is named only when it changes the answer:
// the room a job will find can be smaller than the room there is now, or larger.
export const reason = ({capacity, room, store, used}: Delivery) => {
  const place = store === 'pack' ? 'Your pack' : `The ${store}`;
  const inPlace = store === 'pack' ? 'in your pack' : `in the ${store}`;
  if (room === Math.max(0, capacity - used))
    return room ? `Only ${plural(room, 'space')} ${room === 1 ? 'is' : 'are'} free ${inPlace}.` : `${place} is full.`;
  return room
    ? `Only ${plural(room, 'space')} will be free ${inPlace} by then, counting the work already queued.`
    : `${place} will be full by then, counting the work already queued.`;
};

// Why goods would be lost. What a warehouse or silo cannot take goes to the player's own pack, so goods sent to the
// country are lost only when the pack runs out of room as well.
const explain = (forecast: Delivery) => {
  const {pack, store} = forecast;
  if (!pack) return `${reason(forecast)} Whatever does not fit when it arrives is lost.`;
  const behind = pack.room ? `which has room for only ${count(pack.room)}` : 'which is full too';
  return `${reason(forecast)} What the ${store} cannot take goes to your pack, ${behind}. Whatever fits in neither is lost.`;
};

// What a delivery that will not fit comes to: how much is expected, how much room it will find and how much is likely
// to be lost, with the changes that would save it. Queueing it anyway stays possible, since space can open up before
// the goods arrive.
const Overflow = ({
  about,
  forecast,
  name,
  onMakeRoom,
  remedies,
}: {
  // Gathering is an estimate, crafting is exact
  about?: boolean;
  forecast: Delivery;
  name: string;
  onMakeRoom?: () => void;
  remedies: Remedy[];
}) => {
  const {amount, capacity, lost, pack, room, store} = forecast;

  return (
    <S.Loss>
      <S.LossHead role="status">
        <TriangleAlert size={16} />
        <div>
          <strong>
            {about && 'About '}
            {count(lost)} {name} would be lost
          </strong>
          <span>{explain(forecast)}</span>
        </div>
      </S.LossHead>
      <S.Ledger $columns={pack ? 4 : 3}>
        <div>
          <dt>Expected</dt>
          <dd>{count(amount)}</dd>
        </div>
        {pack ? (
          <>
            <div>
              <dt>{label(store)}</dt>
              <dd>
                {count(room)} <small>free</small>
              </dd>
            </div>
            <div>
              <dt>Your pack</dt>
              <dd>
                {count(pack.room)} <small>free</small>
              </dd>
            </div>
          </>
        ) : (
          <div>
            <dt>Free space</dt>
            <dd>
              {count(room)} <small>of {count(capacity)}</small>
            </dd>
          </div>
        )}
        <S.LedgerLoss>
          <dt>Likely lost</dt>
          <dd>{count(lost)}</dd>
        </S.LedgerLoss>
      </S.Ledger>
      {remedies.length > 0 && (
        <S.Remedies>
          {remedies.map((remedy) => (
            <S.Remedy key={remedy.key} onClick={remedy.onChoose} type="button">
              {remedy.icon}
              <span>
                <b>{remedy.text}</b>
                <small>{remedy.result}</small>
              </span>
              <ChevronRight aria-hidden size={15} />
            </S.Remedy>
          ))}
        </S.Remedies>
      )}
      <S.LossFoot>
        {remedies.length > 0 ? (
          'Or queue it anyway, if you expect space to open up before it arrives.'
        ) : (
          <>
            Nowhere else has more room. Queue it anyway only if you expect space to open up before it arrives
            {onMakeRoom ? ', or ' : '.'}
            {onMakeRoom && (
              <S.TextButton onClick={onMakeRoom} type="button">
                make room in Inventory
              </S.TextButton>
            )}
            {onMakeRoom && '.'}
          </>
        )}
      </S.LossFoot>
    </S.Loss>
  );
};

export default Overflow;
