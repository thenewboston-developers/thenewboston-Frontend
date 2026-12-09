import styled from 'styled-components';

import {breakpoints} from 'styles';

import type {HeroPhase} from './HeroScene';

const moods: Record<HeroPhase, {filter: string; tint: string}> = {
  active: {filter: 'brightness(1.04) saturate(1.04)', tint: 'transparent'},
  final: {filter: 'sepia(0.2) saturate(0.9) brightness(0.85)', tint: '#702b2626'},
  finished: {filter: 'saturate(0.65) brightness(0.7)', tint: '#15345c4d'},
  upcoming: {filter: 'none', tint: 'transparent'},
};

export const Image = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  object-position: 72% 54%;
  width: 100%;

  @media (max-width: ${breakpoints.mobile}) {
    object-position: 76% center;
  }
`;

export const Scene = styled.div<{$phase: HeroPhase}>`
  bottom: 0;
  filter: ${({$phase}) => moods[$phase].filter};
  height: 100%;
  left: 0;
  pointer-events: none;
  position: absolute;
  width: 100%;

  &::after {
    background: ${({$phase}) => moods[$phase].tint};
    content: '';
    inset: 0;
    position: absolute;
  }

  @media (max-width: ${breakpoints.mobile}) {
    height: 65%;
    mask-image: linear-gradient(180deg, transparent, #000000 24%);
  }
`;
