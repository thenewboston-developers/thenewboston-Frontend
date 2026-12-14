import styled from 'styled-components';

import {breakpoints, cardStyle, colors, fonts} from 'styles';

import {captionStyle} from '../../mixins';

export const Grid = styled.dl`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;

  @media (max-width: ${breakpoints.tablet}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Label = styled.dt`
  ${captionStyle};
`;

export const Stat = styled.div`
  ${cardStyle};
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 18px;
`;

export const Value = styled.dd<{$isMoney: boolean}>`
  color: ${({$isMoney}) => ($isMoney ? colors.palette.green[800] : colors.primary)};
  font-size: 22px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  margin: 0;
`;
