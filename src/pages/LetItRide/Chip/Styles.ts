import styled, {keyframes} from 'styled-components';

import {fonts} from 'styles';

const slide = keyframes`
  from { opacity: 0; transform: translateY(6px) rotate(-18deg); }
`;

export const Chip = styled.span`
  animation: ${slide} 0.2s ease-out;
  display: block;
  filter: drop-shadow(0 2px 0 #701426) drop-shadow(0 4px 3px #00092880);
  font-family: ${fonts.family.navigation};
  height: var(--chip-size);
  width: var(--chip-size);

  svg {
    display: block;
    height: 100%;
    width: 100%;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
