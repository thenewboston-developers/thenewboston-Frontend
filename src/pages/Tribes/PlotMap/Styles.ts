import styled, {css} from 'styled-components';

import {easing, fonts, palette} from '../theme';

import {SupplyLevel} from './supply';

// How a resource's bar is filled: green for what grows back, ochre for a fixed amount, and red when little is left
const fillColor = ($level: SupplyLevel, $renewable: boolean) => {
  if ($level === 'low') return `linear-gradient(180deg, #e2694d, ${palette.ember})`;
  return $renewable ? `linear-gradient(180deg, #62ad7f, ${palette.leaf})` : `linear-gradient(180deg, #edb857, #d99a2b)`;
};

// What the ground holds of the resource now, of what it began with
export const Amount = styled.p`
  color: ${palette.muted};
  font: 500 12.5px/1.3 ${fonts.ui};
  font-feature-settings: 'tnum';
  margin: 0 0 0 auto;
  text-align: right;
  white-space: nowrap;

  b {
    color: ${palette.text};
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
`;

// The pictures of the citizens gathering here, overlapping like a short row of coins
export const Avatars = styled.span`
  display: inline-flex;

  > * + * {
    margin-left: -6px;
  }
`;

// One bar for a resource: how much of what the plot's ground began with is left
export const Bar = styled.div`
  background: #e9e2cf;
  border-radius: 999px;
  cursor: default;
  height: 7px;
  overflow: hidden;
  width: 100%;
`;

export const BarFill = styled.span<{$level: SupplyLevel; $renewable: boolean}>`
  background: ${({$level, $renewable}) => fillColor($level, $renewable)};
  border-radius: 999px;
  display: block;
  height: 100%;
  /* Ground that still holds something shows a sliver, however little that is of what it began with */
  min-width: ${({$level}) => ($level === 'empty' ? 0 : '4px')};
  transition: width 0.6s ${easing.out};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// One thing worth knowing about a resource: whether it grows back, or who is drawing on it
export const Fact = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font: 500 12px/1.35 ${fonts.ui};
  font-feature-settings: 'tnum';
  gap: 2px 5px;
  margin: 0;

  > svg {
    color: ${palette.moss};
    flex: none;
  }

  b {
    color: ${palette.text};
    font-weight: 650;
  }
`;

// The dot between two parts of one fact
export const FactBreak = styled.span`
  color: ${palette.faint};
`;

// The line under the bar: whether the resource grows back on the left, and how many tiles hold it on the right
export const Facts = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  justify-content: space-between;
`;

// The key to the plot's ground, under the key to the map's marks
export const Ground = styled.section`
  border-top: 1px solid ${palette.lineSoft};
  margin-top: 12px;
  padding-top: 12px;
`;

export const GroundHead = styled.div`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  justify-content: space-between;

  h3 {
    margin: 0;
  }
`;

export const GroundNote = styled.p`
  color: ${palette.muted};
  font: 500 12.5px/1.4 ${fonts.ui};
  margin: 0;
`;

// A resource's icon standing on a tile of the ground it lies in, in the colour the map draws that ground
export const GroundTile = styled.span`
  display: block;
  flex: none;
  height: 30px;
  position: relative;
  width: 32px;

  > svg:first-child {
    bottom: 0;
    left: 0;
    position: absolute;
  }

  > svg:last-child {
    filter: drop-shadow(0 1px 1px rgba(13, 31, 26, 0.25));
    left: 6px;
    position: absolute;
    top: 0;
  }
`;

export const Name = styled.strong`
  color: ${palette.text};
  font: 650 14px/1.25 ${fonts.ui};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// One resource in the key. Pointing at it, or moving the focus to it, shows where it lies on the map.
export const Row = styled.li<{$bare?: boolean; $pointed: boolean}>`
  background: ${palette.paper};
  border: 1px solid ${({$pointed}) => ($pointed ? palette.gold : palette.line)};
  border-radius: 12px;
  box-shadow: ${({$pointed}) => ($pointed ? '0 0 0 3px rgba(230, 170, 60, 0.18)' : 'none')};
  display: flex;
  flex-direction: column;
  gap: 5px;
  outline: none;
  padding: 7px 12px 8px;
  transition:
    border-color 0.15s ${easing.out},
    box-shadow 0.15s ${easing.out};

  &:focus-visible {
    border-color: ${palette.gold};
    box-shadow: 0 0 0 3px rgba(230, 170, 60, 0.35);
  }

  ${({$bare}) =>
    $bare &&
    css`
      padding: 6px 12px;
    `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Rows = styled.ul<{$bare?: boolean}>`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(${({$bare}) => ($bare ? 200 : 264)}px, 1fr));
  list-style: none;
  margin: 10px 0 0;
  padding: 0;
`;

// How many of the plot's tiles hold the resource
export const Tiles = styled.small`
  color: ${palette.muted};
  flex: none;
  font: 500 12px/1.35 ${fonts.ui};
  font-feature-settings: 'tnum';
  margin-left: auto;
  white-space: nowrap;
`;

export const Top = styled.div`
  align-items: center;
  display: flex;
  gap: 9px;
`;
