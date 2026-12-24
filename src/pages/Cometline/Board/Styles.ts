import styled, {css} from 'styled-components';

import {fonts} from 'styles';

import {card, focusRing} from '../Styles';
import {night} from '../theme';

const oneLine = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Card = styled.section`
  ${card};
`;

export const CoinRow = styled.p`
  align-items: center;
  color: ${night.muted};
  display: flex;
  font-size: 14px;
  gap: 7px;
  margin: 0;

  strong {
    color: ${night.ink};
    font-variant-numeric: tabular-nums;
  }
`;

export const Coins = styled.div`
  margin-bottom: 16px;
`;

export const Empty = styled.p`
  color: ${night.muted};
  font-size: 14px;
  line-height: 1.5;
  margin: 0;
  padding: 18px 6px;
  text-align: center;
`;

export const Fill = styled.div`
  background: ${night.green};
  border-radius: inherit;
  height: 100%;
  transition: width 0.6s ease;
`;

/* The height of five rows, so the panel stays put while they load */
export const List = styled.div`
  min-height: 240px;
`;

export const Name = styled.span`
  ${oneLine};
  color: ${night.ink};
  display: block;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
`;

export const Names = styled.span`
  display: block;
  line-height: 1.35;
  min-width: 0;
`;

export const Note = styled.p`
  color: ${night.quiet};
  font-size: 13px;
  line-height: 1.45;
  margin: 8px 0 0;
`;

export const Placeholder = styled.div`
  background: #ffffff0d;
  border-radius: 12px;
  height: 40px;
  margin-bottom: 8px;
`;

export const Player = styled.div`
  ${focusRing};
  align-items: center;
  border-radius: 8px;
  color: inherit;
  display: flex;
  flex: 1;
  gap: 9px;
  min-width: 0;
  text-decoration: none;

  a&:hover ${Name} {
    text-decoration: underline;
  }
`;

export const Points = styled.span`
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
`;

export const Rank = styled.span<{$first: boolean}>`
  align-items: center;
  background: ${({$first}) => ($first ? night.green : 'transparent')};
  border-radius: 50%;
  color: ${({$first}) => ($first ? night.greenInk : night.muted)};
  display: flex;
  flex-shrink: 0;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  height: 24px;
  justify-content: center;
  min-width: 24px;
`;

export const Row = styled.li<{$mine: boolean}>`
  align-items: center;
  background: ${({$mine}) => ($mine ? '#8fd0ff1f' : 'transparent')};
  border-radius: 12px;
  display: flex;
  gap: 9px;
  min-height: 48px;
  padding: 4px 8px;
`;

export const RowNote = styled.span`
  ${oneLine};
  color: ${night.quiet};
  display: block;
  font-size: 12px;
`;

export const Rows = styled.ol`
  list-style: none;
  margin: 0 -8px;
  padding: 0;
`;

export const Streak = styled.span`
  align-items: center;
  color: #ffb9a3;
  display: inline-flex;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  margin-left: auto;
`;

export const Tab = styled.button.attrs({type: 'button'})<{$on: boolean}>`
  ${focusRing};
  background: ${({$on}) => ($on ? '#ffffff1f' : 'transparent')};
  border: 0;
  border-radius: 999px;
  color: ${({$on}) => ($on ? night.ink : night.muted)};
  cursor: pointer;
  flex: 1;
  font: ${fonts.weight.semiBold} 14px/1.3 ${fonts.family.default};
  min-height: 36px;
`;

export const Tabs = styled.div`
  background: #ffffff0d;
  border-radius: 999px;
  display: flex;
  margin-bottom: 10px;
  padding: 3px;
`;

export const Track = styled.div`
  background: #ffffff14;
  border-radius: 999px;
  height: 7px;
  margin-top: 9px;
  overflow: hidden;
`;

export const Yesterday = styled.p`
  border-top: 1px solid ${night.line};
  color: ${night.muted};
  font-size: 13px;
  line-height: 1.5;
  margin: 12px 0 0;
  overflow-wrap: anywhere;
  padding-top: 12px;

  strong {
    color: ${night.ink};
  }
`;
