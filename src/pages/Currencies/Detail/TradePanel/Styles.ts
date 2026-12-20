import styled, {css} from 'styled-components';

import {breakpoints, cardStyle, colors, controlStyle, eyebrowStyle, fonts, radii, shadows} from 'styles';
import {NEGATIVE_TEXT_COLOR, POSITIVE_TEXT_COLOR} from 'styles/trading';

import {TradeSide} from './utils';

const CONTROL_HEIGHT = 48;
// Room for the ticker inside of a field
const SUFFIX_WIDTH = 72;
// Three lines of the status text: the longest message fits, so a shorter one leaves the button where it is
const STATUS_HEIGHT = 60;

const sideColors: Record<TradeSide, {hover: string; solid: string}> = {
  [TradeSide.BUY]: {hover: colors.palette.green[900], solid: colors.palette.green[800]},
  [TradeSide.SELL]: {hover: colors.palette.red[800], solid: colors.palette.red[600]},
};

// A button that reads as a link beside the label of a field
const linkButtonStyle = css<{$isHidden: boolean}>`
  background: none;
  border: none;
  border-radius: 4px;
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  outline: none;
  padding: 0;
  text-align: right;
  visibility: ${({$isHidden}) => ($isHidden ? 'hidden' : 'visible')};

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

export const Container = styled.section`
  ${cardStyle};
  color: ${colors.primary};
  min-width: 0;
  padding: 24px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 20px 16px;
  }
`;

export const Control = styled.div`
  position: relative;
`;

export const Field = styled.div`
  margin-bottom: 16px;
`;

// Stands where the price field would be while the offers of the others set the price
export const FixedPrice = styled.div`
  align-items: center;
  background: ${colors.palette.gray[50]};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  display: flex;
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  height: ${`${CONTROL_HEIGHT}px`};
  padding: ${`0 ${SUFFIX_WIDTH}px 0 14px`};
  position: relative;
`;

export const FixedPriceNote = styled.span`
  color: ${colors.secondary};
  font-size: 13px;
  font-weight: ${fonts.weight.regular};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Guest = styled.div`
  border-top: 1px solid ${colors.borderSubtle};
  padding-top: 20px;
`;

export const GuestText = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin: 0 0 16px;
`;

export const Heading = styled.h2`
  font-size: 18px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.3;
  margin: 0 0 16px;
`;

// 16px keeps phones from zooming into the field
export const Input = styled.input`
  ${controlStyle};
  display: block;
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  height: ${`${CONTROL_HEIGHT}px`};
  padding: ${`0 ${SUFFIX_WIDTH}px 0 14px`};
  width: 100%;

  &::placeholder {
    font-weight: ${fonts.weight.regular};
  }
`;

export const Label = styled.label`
  color: ${colors.secondary};
  font-size: 14px;
  font-weight: ${fonts.weight.medium};
`;

export const LabelRow = styled.div`
  align-items: baseline;
  display: flex;
  gap: 12px;
  justify-content: space-between;
  margin-bottom: 6px;
  min-height: 21px;
`;

export const Market = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-bottom: 20px;
`;

export const MarketFigure = styled.div`
  background: ${colors.palette.gray[50]};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  min-width: 0;
  padding: 10px 12px;
`;

export const MarketLabel = styled.div`
  ${eyebrowStyle};
  line-height: 1.4;
`;

export const MarketValue = styled.div<{$isEmpty?: boolean}>`
  color: ${({$isEmpty}) => ($isEmpty ? colors.secondary : colors.primary)};
  font-size: 17px;
  font-variant-numeric: tabular-nums;
  font-weight: ${({$isEmpty}) => ($isEmpty ? fonts.weight.medium : fonts.weight.bold)};
  letter-spacing: -0.01em;
  line-height: 1.4;
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// Fills in the most coins the member can buy or sell. Looks and behaves like the switch of the price below it
export const MaxButton = styled.button<{$isHidden: boolean}>`
  ${linkButtonStyle};
`;

export const PriceSwitch = styled.button<{$isHidden: boolean}>`
  ${linkButtonStyle};
`;

export const Side = styled.button<{$isActive: boolean; $side: TradeSide}>`
  background: ${({$isActive}) => ($isActive ? colors.white : 'transparent')};
  border: none;
  border-radius: ${radii.small};
  box-shadow: ${({$isActive}) => ($isActive ? shadows.card : 'none')};
  color: ${({$isActive, $side}) => {
    if (!$isActive) return colors.secondary;
    return $side === TradeSide.BUY ? POSITIVE_TEXT_COLOR : NEGATIVE_TEXT_COLOR;
  }};
  cursor: pointer;
  flex: 1;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${({$isActive}) => ($isActive ? fonts.weight.semiBold : fonts.weight.medium)};
  height: 36px;
  outline: none;
  transition:
    background 0.15s ease,
    color 0.15s ease;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }
`;

export const Sides = styled.div`
  background: rgb(15 20 25 / 6%);
  border-radius: ${radii.medium};
  display: flex;
  gap: 2px;
  margin-bottom: 20px;
  padding: 4px;
`;

export const Status = styled.p<{$isError: boolean}>`
  color: ${({$isError}) => ($isError ? colors.palette.red[600] : colors.secondary)};
  font-size: 13px;
  line-height: 20px;
  margin: 12px 0;
  min-height: ${`${STATUS_HEIGHT}px`};
`;

export const Submit = styled.button<{$side: TradeSide}>`
  align-items: center;
  background: ${({$side}) => sideColors[$side].solid};
  border: none;
  border-radius: ${radii.medium};
  color: ${colors.white};
  cursor: pointer;
  display: flex;
  font-family: ${fonts.family.default};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  height: ${`${CONTROL_HEIGHT}px`};
  justify-content: center;
  outline: none;
  transition: background 0.15s ease;
  width: 100%;

  &:disabled {
    background: ${colors.buttonDarkDisabledBackground};
    color: ${colors.buttonDarkDisabledText};
    cursor: not-allowed;
  }

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover:not(:disabled) {
    background: ${({$side}) => sideColors[$side].hover};
  }
`;

export const Suffix = styled.span`
  color: ${colors.secondary};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  max-width: ${`${SUFFIX_WIDTH - 20}px`};
  overflow: hidden;
  pointer-events: none;
  position: absolute;
  right: 14px;
  text-overflow: ellipsis;
  top: 50%;
  transform: translateY(-50%);
  white-space: nowrap;
`;

export const Summary = styled.div`
  background: ${colors.palette.gray[50]};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
`;

export const SummaryRow = styled.div`
  align-items: baseline;
  color: ${colors.secondary};
  display: flex;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  gap: 12px;
  justify-content: space-between;
  line-height: 1.5;

  > :last-child {
    color: ${colors.primary};
    font-weight: ${fonts.weight.semiBold};
    min-width: 0;
    overflow-wrap: anywhere;
    text-align: right;
  }
`;

export const SummaryValue = styled.span<{$isEmpty: boolean}>`
  opacity: ${({$isEmpty}) => ($isEmpty ? 0.5 : 1)};
`;

export const Unit = styled.span`
  color: ${colors.secondary};
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: 0;
`;
