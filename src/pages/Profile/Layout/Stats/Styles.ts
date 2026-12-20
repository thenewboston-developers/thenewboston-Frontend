import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import {breakpoints, colors, eyebrowStyle, fonts} from 'styles';

export const Container = styled.nav`
  border-top: 1px solid ${colors.borderSubtle};
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
`;

export const CurrencyLogo = styled.img`
  border-radius: 50%;
  flex-shrink: 0;
  height: 18px;
  width: 18px;
`;

export const Label = styled.span`
  ${eyebrowStyle};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mini}) {
    letter-spacing: 0.04em;
  }
`;

// The words a label does without on a phone, where four numbers share the width
export const LabelRest = styled.span`
  @media (max-width: ${breakpoints.mini}) {
    display: none;
  }
`;

export const Stat = styled(ULink)`
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 2px;
  height: 64px;
  justify-content: center;
  min-width: 0;
  outline: none;
  padding: 0 24px;
  transition: background 0.15s ease;

  & + & {
    border-left: 1px solid ${colors.borderSubtle};
  }

  &:focus-visible {
    box-shadow: inset 0 0 0 2px ${colors.palette.blue[500]};
  }

  &:hover {
    background: ${colors.palette.gray[50]};
    text-decoration: none;
  }

  @media (max-width: ${breakpoints.mini}) {
    align-items: center;
    padding: 0 6px;
    text-align: center;
  }
`;

export const Value = styled.span`
  align-items: center;
  color: ${colors.primary};
  display: flex;
  font-size: 18px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  gap: 6px;
  height: 24px;
  letter-spacing: -0.01em;
  line-height: 24px;
  min-width: 0;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mini}) {
    font-size: 16px;
    gap: 4px;
  }
`;
