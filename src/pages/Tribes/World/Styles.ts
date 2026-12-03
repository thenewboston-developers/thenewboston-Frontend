import styled from 'styled-components';

import {easing, fadeIn, fonts, palette, shadows} from '../theme';

// The question a destructive action asks before it runs
export const Confirm = styled.div`
  animation: ${fadeIn} 0.2s ${easing.out} both;
  background: ${palette.emberWash};
  border: 1px solid #f3cdc2;
  border-radius: 12px;
  color: ${palette.text};
  display: flex;
  flex-direction: column;
  font-size: 13px;
  gap: 10px;
  line-height: 1.5;
  margin-top: 12px;
  padding: 12px 14px;

  p {
    margin: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Entities = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

export const Entity = styled.button<{$selected: boolean}>`
  align-items: center;
  background: ${({$selected}) => ($selected ? palette.goldWash : palette.paper)};
  border: 1px solid ${({$selected}) => ($selected ? palette.gold : palette.line)};
  border-radius: 12px;
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  font: 500 14px/1.3 ${fonts.ui};
  gap: 10px;
  padding: 8px 10px;
  text-align: left;
  transition:
    background 0.15s ${easing.out},
    border-color 0.15s ${easing.out};
  width: 100%;

  &:hover {
    border-color: ${palette.gold};
  }

  &:focus-visible {
    box-shadow: 0 0 0 3px rgba(230, 170, 60, 0.45);
    outline: none;
  }
`;

export const EntityMain = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;

  small {
    color: ${palette.muted};
    font-size: 12px;
  }
`;

// A failed read of the open plot, over the map it leaves on show, so nothing on the page moves. It stays clear of the
// map's buttons.
export const LoadError = styled.div`
  align-items: center;
  animation: ${fadeIn} 0.2s ${easing.out} both;
  background: ${palette.emberWash};
  border: 1px solid #f0cabf;
  border-radius: 12px;
  box-shadow: 0 10px 24px -14px rgba(13, 31, 26, 0.55);
  color: ${palette.emberDeep};
  display: flex;
  flex-wrap: wrap;
  font: 500 13px/1.4 ${fonts.ui};
  gap: 8px 10px;
  left: 12px;
  max-width: calc(100% - 84px);
  padding: 8px 10px 8px 12px;
  position: absolute;
  top: 12px;
  z-index: 1;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Holds the plot map and, while another plot loads or cannot be read, the note that says so
export const MapStage = styled.div`
  position: relative;
`;

// The plot map, faded and out of reach while it still shows the plot that was open before
export const MapSurface = styled.div<{$stale: boolean}>`
  opacity: ${({$stale}) => ($stale ? 0.55 : 1)};
  pointer-events: ${({$stale}) => ($stale ? 'none' : 'auto')};
  transition: opacity 0.2s ${easing.out};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Opening = styled.div`
  align-items: center;
  animation: ${fadeIn} 0.2s ${easing.out} both;
  background: rgba(13, 31, 26, 0.88);
  border-radius: 999px;
  color: ${palette.sand};
  display: flex;
  font: 500 13px/1.3 ${fonts.ui};
  gap: 8px;
  left: 12px;
  padding: 7px 12px;
  position: absolute;
  top: 12px;
  z-index: 1;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// What an action would bring, or why it cannot be taken yet. Room for two lines is kept even while it is empty, so a
// reason that comes or goes, or takes the place of the estimate, never moves the buttons below it.
export const Outlook = styled.p`
  color: ${palette.muted};
  font-size: 12.5px;
  line-height: 1.5;
  margin: 6px 0 12px;
  min-height: 3em;
`;

export const Owned = styled.div`
  margin-top: 18px;
`;

// The open plot is marked by the gold wash and border alone: a bolder label would widen it and shift the ones after it
export const PlotButton = styled.button`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.text};
  cursor: pointer;
  display: inline-flex;
  font: 500 13px/1.2 ${fonts.ui};
  gap: 6px;
  min-height: 36px;
  padding: 6px 12px;
  transition:
    background 0.15s ${easing.out},
    border-color 0.15s ${easing.out};

  svg {
    color: ${palette.muted};
    flex: none;
  }

  small {
    color: ${palette.goldDeep};
    font-size: 11px;
    font-weight: 650;
  }

  &:hover {
    border-color: ${palette.gold};
  }

  &[aria-pressed='true'] {
    background: ${palette.goldWash};
    border-color: ${palette.gold};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Plots = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

// Why an action is not available right now, inside an Outlook line. Empty while it is.
export const Problem = styled.span`
  color: ${palette.emberDeep};
  font-weight: 600;
`;
