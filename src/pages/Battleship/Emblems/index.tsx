import {mdiFish} from '@mdi/js';
import Icon from '@mdi/react';

import * as S from './Styles';

export const FishInsignia = ({size = 'large'}: {size?: S.EmblemSize}) => (
  <S.Insignia $size={size} aria-hidden="true">
    <Icon path={mdiFish} size={size === 'large' ? '26px' : '20px'} />
  </S.Insignia>
);

export const RadarScope = ({size = 'large'}: {size?: S.EmblemSize}) => (
  <S.Radar $size={size} aria-hidden="true">
    <S.RadarSweep />
    <S.RadarBlip />
  </S.Radar>
);

export const ResultArtwork = ({outcome}: {outcome: 'complete' | 'draw' | 'loss' | 'win'}) => {
  const victory = outcome === 'win';
  const color = victory ? '#ffcb74' : '#70e1d4';
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 360 240">
      <g fill="none" stroke={color}>
        <circle cx="180" cy="120" opacity=".5" r="102" strokeDasharray="2 8" strokeWidth="2" />
        <circle cx="180" cy="120" opacity=".8" r="90" />
        <circle cx="180" cy="120" fill="#082d41" r="80" strokeWidth="3" />
      </g>
      <path d={mdiFish} fill={color} transform="translate(120 60) scale(5)" />
      {victory && (
        <g className="result-sparkle" fill="#fff3cc">
          <path d="M84 92L88 102L98 106L88 110L84 120L80 110L70 106L80 102Z" />
          <path d="M276 150L279 157L286 160L279 163L276 170L273 163L266 160L273 157Z" />
          <circle cx="262" cy="84" r="3" />
          <circle cx="104" cy="170" r="2.5" />
        </g>
      )}
    </svg>
  );
};

export const ShoalArt = () => (
  <S.Engagement aria-hidden="true" viewBox="0 0 360 150">
    <g fill="none" stroke="#71dfd4">
      <circle cx="180" cy="75" opacity=".7" r="36" />
      <circle cx="180" cy="75" opacity=".4" r="55" />
      <circle cx="180" cy="75" opacity=".6" r="69" strokeDasharray="2 7" strokeWidth="2" />
    </g>
    <path d={mdiFish} fill="#ffc89c" transform="translate(153 48) scale(2.25)" />
    <path d={mdiFish} fill="#5be5d0" transform="translate(80 45) scale(1.7)" />
    <path d={mdiFish} fill="#5be5d0" transform="translate(102 92) scale(1.3)" />
    <path d={mdiFish} fill="#5be5d0" transform="translate(220 23) scale(1.5)" />
    <path d={mdiFish} fill="#5be5d0" transform="translate(250 68) scale(1.8)" />
  </S.Engagement>
);

export const SonarPing = () => (
  <S.Sonar aria-hidden="true">
    <span />
    <span />
  </S.Sonar>
);

export const SurveyMark = ({size = 'large'}: {size?: S.EmblemSize}) => (
  <S.Reticle $size={size} aria-hidden="true" viewBox="0 0 64 64">
    <circle cx="32" cy="32" fill="#0b1d2f" r="31" stroke="#ffad6a" strokeOpacity="0.55" />
    <S.ReticleRing cx="32" cy="32" fill="none" r="22" stroke="#ffad6a" strokeDasharray="4 5" strokeWidth="1.5" />
    <path d={mdiFish} fill="#ffc89c" transform="translate(17 17) scale(1.25)" />
  </S.Reticle>
);
