import {Link as ULink} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, radii} from 'styles';

const oneLine = css`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// One height for every state of the line, so the tabs under it stay where they are while it loads. Nothing in it
// wraps: on a wide page it is one line, and on a phone the tournament and the standing go under the country.
const strip = css`
  ${cardStyle};
  align-items: center;
  border-radius: ${radii.medium};
  box-shadow: none;
  display: flex;
  gap: 12px;
  height: 52px;
  margin-top: 16px;
  padding: 0 14px;

  @media (max-width: ${breakpoints.mini}) {
    height: 68px;
  }
`;

const text = css`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.4;

  strong {
    color: ${colors.primary};
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const Container = styled(ULink)`
  ${strip};
  color: inherit;
  justify-content: space-between;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
    outline: none;
  }

  &:hover {
    background: ${colors.palette.gray[50]};
    border-color: ${colors.borderDarker};
    text-decoration: none;
  }
`;

// Who the member plays for
export const Lead = styled.span`
  ${oneLine};
  ${text};
  grid-area: lead;
`;

export const Line = styled.span`
  align-items: center;
  display: flex;
  min-width: 0;

  @media (max-width: ${breakpoints.mini}) {
    column-gap: 10px;
    display: grid;
    flex: 1;
    grid-template-areas: 'mark lead' 'mark rest';
    grid-template-columns: auto minmax(0, 1fr);
    row-gap: 3px;
  }
`;

export const Mark = styled.span`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-shrink: 0;
  grid-area: mark;
  margin-right: 10px;

  @media (max-width: ${breakpoints.mini}) {
    margin-right: 0;
  }
`;

export const More = styled.span`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-shrink: 0;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  gap: 2px;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mobile}) {
    span {
      display: none;
    }
  }
`;

// Where the member's country stands. First place is green with a trophy, as the game itself shows its leaders.
export const Place = styled.span<{$isFirst: boolean}>`
  align-items: center;
  background: ${({$isFirst}) => ($isFirst ? colors.palette.green[50] : colors.palette.gray[100])};
  border-radius: ${radii.pill};
  color: ${({$isFirst}) => ($isFirst ? colors.palette.green[800] : colors.primary)};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  line-height: 1;
  padding: 5px 9px;
  white-space: nowrap;
`;

export const Placeholder = styled.div`
  ${strip};
  color: ${colors.secondary};
  font-size: 14px;
`;

// The tournament and the standing in it
export const Rest = styled.span`
  align-items: center;
  display: flex;
  gap: 10px;
  grid-area: rest;
  margin-left: 0.28em;
  min-width: 0;

  @media (max-width: ${breakpoints.mini}) {
    margin-left: 0;
  }
`;

// The line of a member who is in no tournament: what they have played, in numbers
export const Solo = styled.span`
  align-items: center;
  display: flex;
  min-width: 0;

  @media (max-width: ${breakpoints.mini}) {
    gap: 10px;
  }
`;

export const Where = styled.span`
  ${oneLine};
  ${text};
`;
