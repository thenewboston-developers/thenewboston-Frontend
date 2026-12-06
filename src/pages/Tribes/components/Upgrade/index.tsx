// The pieces every upgrade offer is drawn with: the ladder of levels, which shows where a building or a pack stands,
// the level on offer and how far it can still go, and the numbers the next level raises, from now to then. Both come
// in a dark form for the leather pack.

import {ArrowRight} from 'lucide-react';

import {gainDelta, gainText, UpgradeGain} from '../../World/upgradePitch';

import * as S from './Styles';

const barState = (step: number, level: number, top: boolean): S.BarState => {
  if (step < level) return 'done';
  if (step === level) return top ? 'done' : 'now';
  return step === level + 1 && !top ? 'next' : 'later';
};

// One bar for each level, as tall as what the building gives at that level. Without such numbers the bars rise
// evenly. The level after the current one glows, unless the top has been reached.
export const UpgradeLadder = ({
  dark,
  label,
  level,
  max,
  values,
}: {
  dark?: boolean;
  label: string;
  level: number;
  max: number;
  values?: number[];
}) => {
  const heights = values?.length === max ? values : Array.from({length: max}, (_, index) => index + 1);
  const highest = Math.max(...heights, 1);
  const top = level >= max;
  return (
    <S.Ladder aria-label={label} role="img">
      {heights.map((value, index) => {
        const step = index + 1;
        const state = barState(step, level, top);
        return (
          <S.Bar
            $dark={dark}
            $state={state}
            key={`bar-${step}`}
            style={{gridColumn: step, gridRow: 1, height: `${20 + (80 * value) / highest}%`}}
          />
        );
      })}
      {heights.map((_, index) => {
        const step = index + 1;
        return (
          <S.BarLevel
            $dark={dark}
            $state={barState(step, level, top)}
            aria-hidden
            key={`level-${step}`}
            style={{gridColumn: step, gridRow: 2}}
          >
            {step}
          </S.BarLevel>
        );
      })}
    </S.Ladder>
  );
};

// What each number is now and what the next level makes it, with how much more that is
export const UpgradeGains = ({dark, gains}: {dark?: boolean; gains: UpgradeGain[]}) => (
  <S.Gains $dark={dark}>
    {gains.map((gain) => {
      const delta = gainDelta(gain);
      return (
        <S.Gain $dark={dark} key={gain.label}>
          <S.GainLabel $dark={dark}>{gain.label}</S.GainLabel>
          <S.GainValues $dark={dark}>
            <S.Before $dark={dark}>{gainText(gain, gain.now)}</S.Before>
            <ArrowRight aria-hidden size={13} />
            <span className="sr-only"> to </span>
            <strong>{gainText(gain, gain.next)}</strong>
            {delta && <S.Delta $dark={dark}>{delta}</S.Delta>}
          </S.GainValues>
        </S.Gain>
      );
    })}
  </S.Gains>
);
