import styled from 'styled-components';

import {easing, palette, reducedMotion, shadows} from '../theme';

import {Deed as DeedName} from './describe';

export * from '../Styles';

export const Day = styled.h3`
  align-items: center;
  background: ${palette.white};
  color: ${palette.faint};
  display: flex;
  flex-wrap: wrap;
  font-size: 11px;
  font-weight: 750;
  gap: 6px 12px;
  justify-content: space-between;
  letter-spacing: 0.1em;
  margin: 0;
  padding: 14px 0 8px;
  position: sticky;
  text-transform: uppercase;
  top: 0;
  z-index: 1;

  &:first-child {
    padding-top: 2px;
  }
`;

// The color of each mark, by what the entry did: green for what the land gave, gold for what was made or paid, blue
// for what moved, red for what was lost or aimed at someone
const DEED_COLORS: Record<DeedName, string> = {
  build: palette.moss,
  cancel: palette.faint,
  collect: palette.sky,
  craft: palette.goldDeep,
  gather: palette.leaf,
  land: palette.forest,
  loss: palette.ember,
  move: palette.sky,
  news: palette.goldDeep,
  pay: palette.gold,
  people: palette.forest,
  queue: palette.muted,
  remove: palette.emberDeep,
  talk: palette.muted,
  trade: palette.goldDeep,
  upgrade: palette.moss,
  weapon: palette.emberDeep,
};

export const Deed = styled.span<{$deed: DeedName}>`
  align-items: center;
  background: ${({$deed}) => DEED_COLORS[$deed]};
  border: 2px solid ${palette.white};
  border-radius: 50%;
  bottom: -4px;
  color: ${palette.white};
  display: flex;
  height: 19px;
  justify-content: center;
  position: absolute;
  right: -5px;
  width: 19px;
`;

export const Entry = styled.article`
  align-items: flex-start;
  border-bottom: 1px solid ${palette.lineSoft};
  display: flex;
  font-size: 13.5px;
  gap: 11px;
  line-height: 1.5;
  padding: 10px 0;

  &:last-child {
    border-bottom: 0;
  }

  p {
    color: ${palette.muted};
    flex: 1;
    line-height: 1.75;
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
    padding-top: 2px;
  }

  strong {
    color: ${palette.text};
  }

  time {
    color: ${palette.faint};
    flex-shrink: 0;
    font-feature-settings: 'tnum';
    font-size: 11.5px;
    padding-top: 7px;
    white-space: nowrap;
  }
`;

export const Feed = styled.div`
  display: flex;
  flex-direction: column;
  max-height: 460px;
  overflow-y: auto;
  padding-right: 6px;
`;

export const Filter = styled.button`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.muted};
  cursor: pointer;
  font: inherit;
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1;
  padding: 8px 12px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
  white-space: nowrap;

  &:hover {
    border-color: #cfc6ae;
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    background: ${palette.forest};
    border-color: ${palette.forest};
    color: ${palette.white};
  }

  ${reducedMotion}
`;

export const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 12px;
`;

// Goods an entry names, drawn with their picture so a glance down the record shows what came and went
export const Good = styled.span`
  align-items: center;
  background: ${palette.sand};
  border: 1px solid ${palette.lineSoft};
  border-radius: 999px;
  display: inline-flex;
  gap: 4px;
  line-height: 1.3;
  margin: 0 1px;
  padding: 1px 8px 1px 3px;
  vertical-align: 1px;
  white-space: nowrap;

  strong {
    font-weight: 700;
  }
`;

export const Haul = styled.span`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 6px;
  letter-spacing: 0;
  text-transform: none;
`;

export const HaulGood = styled.span`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.text};
  display: inline-flex;
  font-feature-settings: 'tnum';
  font-size: 12px;
  font-weight: 700;
  gap: 4px;
  padding: 2px 8px 2px 4px;
`;

export const HaulLabel = styled.span`
  color: ${palette.faint};
  font-size: 11px;
  font-weight: 650;
`;

export const HaulMore = styled.span`
  color: ${palette.faint};
  font-size: 11.5px;
  font-weight: 650;
`;

export const Mate = styled.button`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: 10px;
  min-width: 0;
  padding: 9px 11px;
  text-align: left;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.2s ${easing.out};

  strong {
    font-size: 13.5px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${palette.muted};
    font-size: 12px;
    line-height: 1.4;
  }

  &:hover {
    border-color: #cfc6ae;
    transform: translateY(-1px);
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    background: ${palette.goldWash};
    border-color: ${palette.gold};
    box-shadow: 0 0 0 1px ${palette.gold};
  }

  ${reducedMotion}
`;

export const MateBar = styled.span`
  background: ${palette.dune};
  border-radius: 999px;
  display: block;
  height: 4px;
  margin-top: 5px;
  overflow: hidden;

  span {
    background: ${palette.leaf};
    border-radius: inherit;
    display: block;
    height: 100%;
    transition: width 1s linear;
  }
`;

export const MateItem = styled.span<{$idle: boolean}>`
  align-self: center;
  display: flex;
  flex-shrink: 0;
  margin-left: auto;
  opacity: ${({$idle}) => ($idle ? 0.45 : 1)};
`;

export const MateText = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
`;

export const Quiet = styled.p`
  color: ${palette.faint};
  font-size: 13px;
  margin: 0;
  padding: 18px 0 8px;
  text-align: center;
`;

export const Status = styled.i<{$busy: boolean}>`
  background: ${({$busy}) => ($busy ? palette.leaf : palette.dune)};
  border: 2px solid ${palette.paper};
  border-radius: 50%;
  bottom: -2px;
  height: 11px;
  position: absolute;
  right: -2px;
  width: 11px;
`;

export const Team = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  margin: 0 0 14px;
`;

export const TeamLabel = styled.p`
  color: ${palette.faint};
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.1em;
  margin: 0 0 8px;
  text-transform: uppercase;
`;

export const Who = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  position: relative;
`;
