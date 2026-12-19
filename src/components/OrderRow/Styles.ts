import styled, {css, RuleSet} from 'styled-components';

import {ExchangeOrderStatus} from 'enums';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';
import {NEGATIVE_TEXT_COLOR, POSITIVE_TEXT_COLOR} from 'styles/trading';

const waitingStyle = css`
  background: ${colors.palette.blue[50]};
  color: ${colors.palette.blue[600]};
`;

const statusStyles: Record<number, RuleSet> = {
  [ExchangeOrderStatus.CANCELLED]: css`
    background: ${colors.palette.gray[100]};
    color: ${colors.secondary};
  `,
  [ExchangeOrderStatus.FILLED]: css`
    background: ${colors.palette.green[50]};
    color: ${colors.palette.green[800]};
  `,
  [ExchangeOrderStatus.OPEN]: waitingStyle,
  [ExchangeOrderStatus.PARTIALLY_FILLED]: waitingStyle,
};

export const Action = styled.button<{$isDanger?: boolean}>`
  background: ${colors.white};
  border: 1px solid ${colors.borderDarker};
  border-radius: ${radii.pill};
  color: ${({$isDanger}) => ($isDanger ? colors.palette.red[600] : colors.primary)};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  height: 32px;
  outline: none;
  padding: 0 14px;
  transition: background 0.15s ease;
  white-space: nowrap;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    background: ${colors.whiteHover};
  }
`;

export const Actions = styled.div`
  display: flex;
  flex-shrink: 0;
  gap: 8px;

  &:empty {
    display: none;
  }
`;

export const Body = styled.div`
  flex: 1;
  min-width: 0;
`;

// On a phone the status and the buttons move under what the order says
export const Container = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
  padding: 14px 0;

  @media (max-width: ${breakpoints.mini}) {
    flex-wrap: wrap;
    row-gap: 10px;

    /* What the order says takes the whole line next to the logo, so the status always starts the next one */
    ${Body} {
      flex-basis: calc(100% - 48px);
    }
  }
`;

export const Meta = styled.div`
  color: ${colors.secondary};
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  margin-top: 2px;
  overflow-wrap: anywhere;
`;

export const Price = styled.span`
  color: ${colors.secondary};
  font-weight: ${fonts.weight.medium};
`;

export const Side = styled.span<{$isBuying: boolean}>`
  color: ${({$isBuying}) => ($isBuying ? POSITIVE_TEXT_COLOR : NEGATIVE_TEXT_COLOR)};
`;

export const Status = styled.span<{$status: number}>`
  border-radius: ${radii.pill};
  flex-shrink: 0;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.5;
  padding: 2px 10px;
  white-space: nowrap;
  ${({$status}) => statusStyles[$status]};
`;

export const Title = styled.div`
  color: ${colors.primary};
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.4;
  overflow-wrap: anywhere;

  a {
    border-radius: 2px;
    color: inherit;
    outline: none;
  }

  a:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;
