import styled from 'styled-components';

import {colors, fonts} from 'styles';

// Gold, silver and bronze, dark enough to stand out against the figures of the card
const PODIUM_COLORS: Record<number, string> = {1: '#b7791f', 2: '#71808f', 3: '#a8602c'};

export const Price = styled.span`
  color: ${colors.primary};
  font-weight: ${fonts.weight.semiBold};
`;

export const Rank = styled.span<{$place: number}>`
  align-items: center;
  display: inline-flex;
  gap: 3px;
  vertical-align: bottom;

  svg {
    color: ${({$place}) => PODIUM_COLORS[$place]};
    flex-shrink: 0;
  }
`;
