import {useId, useState} from 'react';
import {ChevronDown, Info, TriangleAlert} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import {ActionForm, count} from '../common';

import {ApplyPlan, applyPlan, movingNote, owner} from './membership';
import * as S from './Styles';

const PAYERS: ApplyPlan['payer'][] = ['personal', 'tribe'];

// A country card's apply button. It opens what joining costs, who pays, and what the player agrees to. A wallet that
// does not cover the fee is said here, to the player, instead of to the leader when their approval fails.
const Apply = ({
  act,
  busy,
  country,
  expanded,
  from,
  onSent,
  onToggle,
  state,
}: {
  act: TribesAction;
  busy: boolean;
  country: Tribe;
  expanded: boolean;
  // The country the player would leave. A player without one is joining, not moving.
  from?: Tribe;
  onSent: () => void;
  onToggle: () => void;
  state: TribesState;
}) => {
  const [choice, setChoice] = useState<ApplyPlan['payer']>('personal');
  const form = useId();
  const full = country.members.length >= country.shelter;
  const plan = applyPlan(state, country, choice);
  return (
    <S.Apply>
      <S.Button
        $block
        $secondary={expanded}
        aria-controls={expanded ? form : undefined}
        aria-expanded={expanded}
        disabled={busy || full}
        onClick={onToggle}
        type="button"
      >
        {from ? 'Apply to move here' : 'Apply to join'}
        <ChevronDown aria-hidden size={15} />
      </S.Button>
      {full && <S.Hint>No free houses right now.</S.Hint>}
      {expanded && !full && (
        <S.ApplyForm id={form}>
          <ActionForm
            act={act}
            action="apply_join"
            disabled={busy}
            // The fee on screen travels with the application: more is never charged without asking again
            fixed={{max_fee: plan.fee, tribe_id: country.id}}
            onSuccess={onSent}
            submit="Send application"
          >
            <S.Field>
              Who pays the {count(plan.fee)} TNB fee?
              <select
                name="payer"
                onChange={(event) => setChoice(event.target.value as ApplyPlan['payer'])}
                value={plan.payer}
              >
                <option disabled={plan.short} value="personal">
                  My wallet · {count(plan.held)} TNB
                </option>
                <option value="tribe">{owner(country.name)} treasury</option>
              </select>
            </S.Field>
            {plan.short ? (
              <S.RequestNote>
                <TriangleAlert aria-hidden size={14} />
                <span>{plan.note}</span>
              </S.RequestNote>
            ) : (
              // Both answers hold the same place, so choosing who pays never moves the button below
              <S.ApplyHints>
                {PAYERS.map((payer) => (
                  <S.Hint
                    aria-hidden={payer !== plan.payer}
                    key={payer}
                    style={{visibility: payer === plan.payer ? undefined : 'hidden'}}
                  >
                    {applyPlan(state, country, payer).note}
                  </S.Hint>
                ))}
              </S.ApplyHints>
            )}
            {from && (
              <S.ApplyNote>
                <Info aria-hidden size={14} />
                <span>{movingNote(from)}</span>
              </S.ApplyNote>
            )}
          </ActionForm>
        </S.ApplyForm>
      )}
    </S.Apply>
  );
};

export default Apply;
