import styled from 'styled-components';

import {colors, radii, shadows} from 'styles';

export const Button = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${radii.small};
  color: ${colors.secondary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  height: 32px;
  justify-content: center;
  padding: 0;
  width: 32px;

  &[aria-pressed='true'] {
    color: ${colors.palette.blue[600]};
  }

  &:hover {
    background: ${colors.palette.blue[50]};
    color: ${colors.palette.blue[600]};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  &:disabled {
    cursor: wait;
  }
`;
