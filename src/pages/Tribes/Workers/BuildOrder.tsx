import {ArrowRight, Check, Clock, ListOrdered} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';

import {buildOrder, Step, StepStage} from './opening';
import * as S from './Styles';

const STAGE_NAMES: Record<StepStage, string> = {
  done: 'Done',
  later: 'Later',
  now: 'Do this now',
  rising: 'On its way',
};

// The order worth building in, with the tribe's own progress marked on it. It answers the first question of a new
// tribe, what to build first, and steps aside once the tribe has been through all of it.
const BuildOrder = ({canPlay, onStep, state, tribe}: TribesPanelProps & {onStep: (step: Step) => void}) => {
  const steps = buildOrder(state, tribe);
  const done = steps.filter((step) => step.stage === 'done').length;
  if (!steps.length || done === steps.length) return null;
  const current = steps.find((step) => step.stage === 'now');

  return (
    <S.Card id="build-order">
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <ListOrdered size={14} /> Where to start
          </S.Eyebrow>
          <h2>What to build first</h2>
        </div>
        <S.Badge $tone={done ? 'green' : 'neutral'}>
          {done} of {steps.length} done
        </S.Badge>
      </S.PanelTitle>
      <S.Steps aria-label="Build order">
        {steps.map((step, index) => (
          <S.Step
            $stage={step.stage}
            aria-current={step.stage === 'now' ? 'step' : undefined}
            data-step={step.id}
            key={step.id}
          >
            <S.StepMark $stage={step.stage}>
              {step.stage === 'done' && <Check size={13} strokeWidth={3} />}
              {step.stage === 'rising' && <Clock size={13} strokeWidth={2.6} />}
              {(step.stage === 'now' || step.stage === 'later') && index + 1}
            </S.StepMark>
            <ItemIcon item={step.icon} size={28} />
            <div>
              <strong>{step.title}</strong>
              <small>{STAGE_NAMES[step.stage]}</small>
            </div>
          </S.Step>
        ))}
      </S.Steps>
      {current && (
        <S.NextStep>
          <div>
            <strong>{current.headline}</strong> {current.why}
          </div>
          {canPlay && (
            <S.Button $size="small" $variant="accent" onClick={() => onStep(current)} type="button">
              {current.action.text} <ArrowRight size={14} />
            </S.Button>
          )}
        </S.NextStep>
      )}
    </S.Card>
  );
};

export default BuildOrder;
