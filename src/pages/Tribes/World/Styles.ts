import styled, {css} from 'styled-components';

import {breakpoints} from 'styles';

import {easing, fadeIn, fonts, palette, shadows} from '../theme';

// Under the plot map: the build menu beside what the plot holds, or one under the other on a narrow screen
export const Below = styled.div<{$split: boolean}>`
  align-items: start;
  display: grid;
  gap: 22px;
  grid-template-columns: ${({$split}) => ($split ? 'minmax(0, 1.9fr) minmax(300px, 1fr)' : 'minmax(0, 1fr)')};
  margin-top: 20px;

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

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

// An amount of one material: what a building costs, or what the store holds. Red when the store is short of it.
export const Cost = styled.span<{$short: boolean}>`
  align-items: center;
  background: ${({$short}) => ($short ? palette.emberWash : palette.sand)};
  border-radius: 999px;
  color: ${({$short}) => ($short ? palette.emberDeep : palette.text)};
  display: inline-flex;
  font: 600 12px/1 ${fonts.ui};
  gap: 4px;
  padding: 3px 8px 3px 4px;

  small {
    color: ${palette.muted};
    font-size: 11.5px;
    font-weight: 500;
  }
`;

export const Costs = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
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

// Holds the plot map and, while another plot loads or cannot be read, the note that says so. Picking something to
// build brings it into view, clear of the bar along the top of the page.
export const MapStage = styled.div`
  position: relative;
  scroll-margin: 88px 0 16px;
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

export const Menu = styled.section`
  min-width: 0;
`;

export const MenuHead = styled.div`
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  justify-content: space-between;

  h3 {
    margin-bottom: 2px;
  }

  > div:first-child {
    flex: 1 1 200px;
    min-width: 0;
  }
`;

export const MenuSource = styled.div`
  flex: 0 1 300px;
  min-width: 220px;

  @media (max-width: ${breakpoints.mini}) {
    flex-basis: 100%;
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

// One thing the build menu offers. Every card is the same size whatever it says, so nothing moves when a reason comes
// or goes. A card that cannot be built is dimmed and says why; the one in hand is ringed in gold.
export const Option = styled.button<{$blocked: boolean}>`
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 14px;
  color: ${palette.text};
  cursor: ${({$blocked}) => ($blocked ? 'not-allowed' : 'pointer')};
  display: flex;
  flex-direction: column;
  font: 500 13px/1.3 ${fonts.ui};
  gap: 8px;
  min-width: 0;
  padding: 10px 11px 11px;
  text-align: left;
  transition:
    background 0.15s ${easing.out},
    border-color 0.15s ${easing.out},
    box-shadow 0.15s ${easing.out},
    transform 0.12s ${easing.out};

  ${({$blocked}) =>
    $blocked
      ? css`
          background: ${palette.sand};

          svg {
            filter: grayscale(0.85);
            opacity: 0.6;
          }

          strong,
          small {
            color: ${palette.faint};
          }
        `
      : css`
          &:hover {
            border-color: ${palette.gold};
            box-shadow: ${shadows.card};
            transform: translateY(-1px);
          }

          &:active {
            transform: translateY(0) scale(0.985);
          }
        `}

  &[aria-pressed='true'] {
    background: ${palette.goldWash};
    border-color: ${palette.gold};
    box-shadow: ${shadows.glow};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (max-width: ${breakpoints.mini}) {
    flex: none;
    scroll-snap-align: start;
    width: 158px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const OptionName = styled.span`
  display: flex;
  flex-direction: column;
  min-width: 0;

  strong {
    font-size: 13.5px;
    font-weight: 650;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${palette.muted};
    font-size: 12px;
  }
`;

// What the thing is for, or why it cannot be built yet. Room for two lines is always kept.
export const OptionNote = styled.span<{$warning: boolean}>`
  color: ${({$warning}) => ($warning ? palette.emberDeep : palette.muted)};
  font-size: 12px;
  font-weight: ${({$warning}) => ($warning ? 600 : 500)};
  line-height: 1.35;
  min-height: 2.7em;
`;

export const OptionTop = styled.span`
  align-items: center;
  display: flex;
  gap: 9px;
  min-width: 0;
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

// Why an action is not available right now, inside an Outlook line. Empty while it is.
export const Problem = styled.span`
  color: ${palette.emberDeep};
  font-weight: 600;
`;

// The build menu's cards. On a phone they sit in one row that scrolls sideways, close under the plot map, so picking
// one and placing it happen on the same screen.
export const Shelf = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  margin-top: 12px;

  @media (max-width: ${breakpoints.mini}) {
    display: flex;
    margin: 12px -16px 0;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    padding: 2px 16px 10px;
    scroll-padding: 0 16px;
    scroll-snap-type: x proximity;
  }
`;

// What the chosen store holds of each building material. One row on a phone, which scrolls sideways if it must.
export const Stock = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 10px;

  @media (max-width: ${breakpoints.mini}) {
    flex-wrap: nowrap;
    margin: 10px -16px 0;
    overflow-x: auto;
    padding: 0 16px;
    scrollbar-width: none;
    white-space: nowrap;

    > span {
      flex: none;
    }
  }
`;
