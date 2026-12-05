import styled, {css} from 'styled-components';

import {easing, fonts, palette} from '../theme';

import {SupplyLevel} from './supply';

// How a deposit's bar is filled: green for what grows back, ochre for what does not, and red when little is left
const fillColor = ($level: SupplyLevel, $renewable: boolean) => {
  if ($level === 'low') return `linear-gradient(180deg, #e2694d, ${palette.ember})`;
  return $renewable ? `linear-gradient(180deg, #62ad7f, ${palette.leaf})` : `linear-gradient(180deg, #edb857, #d99a2b)`;
};

// What the resource's deposits hold now, of what they began with
export const Amount = styled.p`
  align-items: baseline;
  color: ${palette.muted};
  display: flex;
  font: 500 12.5px/1.3 ${fonts.ui};
  font-feature-settings: 'tnum';
  gap: 5px;
  margin: 0;

  b {
    color: ${palette.text};
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  span:last-child {
    margin-left: auto;
  }
`;

// The pictures of the citizens gathering here, overlapping like a short row of coins
export const Avatars = styled.span`
  display: inline-flex;

  > * + * {
    margin-left: -6px;
  }
`;

// One bar for a resource, drawn in a part for each of its deposits. A part is as wide as its deposit is large.
export const Bar = styled.div`
  cursor: default;
  display: flex;
  gap: 2px;
  height: 10px;
  width: 100%;
`;

export const BarFill = styled.span<{$level: SupplyLevel; $renewable: boolean}>`
  background: ${({$level, $renewable}) => fillColor($level, $renewable)};
  display: block;
  height: 100%;
  /* A deposit that still holds something shows a sliver, however little that is of what it began with */
  min-width: ${({$level}) => ($level === 'empty' ? 0 : '3px')};
  transition: width 0.6s ${easing.out};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const BarPart = styled.span`
  background: #e9e2cf;
  border-radius: 3px;
  display: block;
  flex-basis: 0;
  min-width: 8px;
  overflow: hidden;
  position: relative;

  &:first-child {
    border-bottom-left-radius: 999px;
    border-top-left-radius: 999px;
  }

  &:last-child {
    border-bottom-right-radius: 999px;
    border-top-right-radius: 999px;
  }
`;

// One thing worth knowing about a resource: how fast it grows back, or who is drawing on it
export const Fact = styled.p<{$quiet?: boolean}>`
  align-items: center;
  color: ${({$quiet}) => ($quiet ? palette.faint : palette.muted)};
  display: flex;
  flex-wrap: wrap;
  font: 500 12.5px/1.35 ${fonts.ui};
  font-feature-settings: 'tnum';
  gap: 3px 6px;
  margin: 0;
  min-height: 20px;

  > svg {
    color: ${({$quiet}) => ($quiet ? palette.faint : palette.moss)};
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

// Kept at the foot of the card, so the last lines of neighbouring cards stand level
export const Facts = styled.div`
  display: grid;
  gap: 3px;
  margin-top: auto;
`;

// The key to the plot's ground, under the key to the map's marks
export const Ground = styled.section`
  border-top: 1px solid ${palette.lineSoft};
  margin-top: 14px;
  padding-top: 14px;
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
  height: 38px;
  position: relative;
  width: 40px;

  > svg:first-child {
    bottom: 0;
    left: 0;
    position: absolute;
  }

  > svg:last-child {
    filter: drop-shadow(0 1px 1px rgba(13, 31, 26, 0.25));
    left: 8px;
    position: absolute;
    top: 0;
  }
`;

export const Name = styled.div`
  display: grid;
  gap: 1px;
  min-width: 0;

  strong {
    color: ${palette.text};
    font: 650 14.5px/1.25 ${fonts.ui};
  }

  small {
    color: ${palette.muted};
    font: 500 12px/1.3 ${fonts.ui};
  }
`;

// One resource in the key. Pointing at it, or moving the focus to it, shows where it lies on the map.
export const Row = styled.li<{$bare?: boolean; $pointed: boolean}>`
  background: ${palette.paper};
  border: 1px solid ${({$pointed}) => ($pointed ? palette.gold : palette.line)};
  border-radius: 14px;
  box-shadow: ${({$pointed}) => ($pointed ? '0 0 0 3px rgba(230, 170, 60, 0.18)' : 'none')};
  display: flex;
  flex-direction: column;
  gap: 9px;
  outline: none;
  padding: 12px 14px 13px;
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
      padding: 9px 12px;
    `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Rows = styled.ul<{$bare?: boolean}>`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fill, minmax(${({$bare}) => ($bare ? 190 : 236)}px, 1fr));
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
`;

export const Top = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
`;
