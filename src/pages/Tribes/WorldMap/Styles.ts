import styled from 'styled-components';

import {Frame as UFrame} from '../IsoMap/Styles';

import {SEA} from './terrain';

export const Board = styled.svg`
  display: block;
  height: 100%;
  inset: 0;
  position: absolute;
  width: 100%;
`;

// As wide as its column and shaped like the world, within limits that keep it usable on phones and tall screens. The
// zero minimum width stops the minimum height from widening a narrow frame through the aspect ratio. The frame is open
// sea itself, so the world reaches its edges with no border around it.
export const Frame = styled(UFrame)<{$compact: boolean; $ratio: number}>`
  aspect-ratio: ${({$ratio}) => $ratio};
  background: ${SEA[0]};
  max-height: ${({$compact}) => ($compact ? '320px' : 'min(640px, 74vh)')};
  min-height: ${({$compact}) => ($compact ? '170px' : '300px')};
  min-width: 0;
  width: 100%;
`;
