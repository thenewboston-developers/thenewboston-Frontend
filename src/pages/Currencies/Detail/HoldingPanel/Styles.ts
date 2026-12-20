import styled from 'styled-components';

import {breakpoints, cardStyle, colors, eyebrowStyle, fonts, radii, shadows} from 'styles';

import {ITEM_CONTAINER} from '../mixins';

export const Action = styled.button<{$isPrimary?: boolean}>`
  background: ${({$isPrimary}) => ($isPrimary ? colors.buttonDark : colors.white)};
  border: 1px solid ${({$isPrimary}) => ($isPrimary ? colors.buttonDark : colors.borderDarker)};
  border-radius: ${radii.pill};
  color: ${({$isPrimary}) => ($isPrimary ? colors.white : colors.primary)};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  height: 40px;
  outline: none;
  padding: 0 18px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;
  white-space: nowrap;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover {
    background: ${({$isPrimary}) => ($isPrimary ? colors.buttonDarkHover : colors.whiteHover)};
  }
`;

// Where the panel is narrow (a phone, the column beside the page) the actions take a line of their own, which they
// share between them
export const Actions = styled.div`
  display: flex;
  flex-shrink: 0;
  gap: 8px;

  @container ${ITEM_CONTAINER} (max-width: 520px) {
    flex-basis: 100%;

    > * {
      flex: 1;
    }
  }

  @media (max-width: ${breakpoints.mini}) {
    flex-basis: 100%;

    > * {
      flex: 1;
    }
  }
`;

export const Amount = styled.div`
  color: ${colors.primary};
  font-size: 22px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  line-height: 1.25;
  overflow-wrap: anywhere;
`;

export const Container = styled.section`
  ${cardStyle};
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  min-width: 0;
  padding: 20px 24px;

  @media (max-width: ${breakpoints.mini}) {
    flex-wrap: wrap;
    padding: 20px 16px;
  }
`;

export const Copy = styled.div`
  flex: 1;
  min-width: 0;
`;

export const Details = styled.div`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin-top: 2px;
  overflow-wrap: anywhere;
`;

export const Icon = styled.div`
  align-items: center;
  background: ${colors.palette.green[50]};
  border-radius: 50%;
  box-shadow: ${shadows.card};
  color: ${colors.palette.green[800]};
  display: flex;
  flex-shrink: 0;
  height: 48px;
  justify-content: center;
  width: 48px;
`;

export const Label = styled.div`
  ${eyebrowStyle};
  margin-bottom: 2px;
`;

// What can be spent and what waits in open orders, when the two differ
export const Split = styled.div`
  color: ${colors.secondary};
  display: flex;
  flex-wrap: wrap;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  gap: 4px 16px;
  line-height: 1.5;
  margin-top: 2px;
`;

export const SplitPart = styled.span`
  strong {
    color: ${colors.primary};
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const Ticker = styled.span`
  color: ${colors.secondary};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: 0;
`;
