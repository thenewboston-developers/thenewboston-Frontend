import {useId} from 'react';
import {ChevronDown, Info, TriangleAlert} from 'lucide-react';

import {Tribe, TribesAction, TribesState} from 'types/tribes';

import {ActionForm, count} from '../common';

import {applyPlan, movingNote} from './membership';
import * as S from './Styles';

// A country card's apply button. It opens what joining costs and what the player agrees to. The player always pays
// from their own wallet, so a wallet that does not cover the fee is said here, before anything is sent.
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
  const form = useId();
  const full = country.members.length >= country.shelter;
  const plan = applyPlan(state, country);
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
            submitDisabled={plan.short}
          >
            <S.ApplyFee>
              <span>Fee, paid from your wallet</span>
              <strong>{count(plan.fee)} TNB</strong>
            </S.ApplyFee>
            {plan.short ? (
              <S.RequestNote>
                <TriangleAlert aria-hidden size={14} />
                <span>{plan.note}</span>
              </S.RequestNote>
            ) : (
              <S.Hint>{plan.note}</S.Hint>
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
