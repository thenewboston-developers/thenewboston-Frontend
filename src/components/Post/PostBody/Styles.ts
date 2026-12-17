import styled from 'styled-components';

import {breakpoints, colors, fonts, shadows} from 'styles';

export const Content = styled.div`
  color: ${colors.primary};
  font-size: 15px;
  line-height: 1.55;
  margin-top: 12px;
  overflow-wrap: break-word;
  white-space: pre-wrap;
  word-wrap: break-word;

  @media (max-width: ${breakpoints.mini}) {
    padding: 0 16px;
  }
`;

export const TextLink = styled.button`
  background: none;
  border: none;
  border-radius: 4px;
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  display: block;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.medium};
  margin-top: 4px;
  padding: 0;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover {
      text-decoration: underline;
    }
  }
`;
