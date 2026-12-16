import styled, {css} from 'styled-components';

import {breakpoints} from 'styles';

import {easing, fadeIn, fonts, palette, shadows, stripes} from '../theme';

// The space between two cards on a shelf
const SHELF_GAP = 10;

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

// The end of a building's card: its state, and the button that closes it
export const CardEnd = styled.span`
  align-items: center;
  display: inline-flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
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

export const Entity = styled.button<{$selected?: boolean}>`
  align-items: center;
  background: ${({$selected}) => ($selected ? palette.goldWash : palette.paper)};
  border: 1px solid ${({$selected}) => ($selected ? palette.gold : palette.line)};
  border-radius: 12px;
  box-shadow: ${({$selected}) => ($selected ? `0 0 0 1px ${palette.gold}` : 'none')};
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

// The name of the list of what stands on the plot, with the button that selects several of it together
export const ListHead = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  justify-content: space-between;
  margin-bottom: 10px;

  h3 {
    margin: 0;
  }
`;

// How full a building is: what it holds over a bar, with the button that empties it. Gold as it nears the top, red when
// it is full.
const GAUGE_TONES: Record<GaugeTone, {fill: string; text: string; wash: string}> = {
  full: {fill: `linear-gradient(90deg, #e9765c 0%, ${palette.ember} 100%)`, text: palette.emberDeep, wash: '#fdf3ef'},
  high: {
    fill: `linear-gradient(90deg, ${palette.goldBright} 0%, ${palette.gold} 100%)`,
    text: palette.goldDeep,
    wash: '#fefaf0',
  },
  normal: {fill: `linear-gradient(90deg, #6fb586 0%, ${palette.leaf} 100%)`, text: palette.muted, wash: palette.paper},
};

type GaugeTone = 'full' | 'high' | 'normal';

// Who is working on an entry of the list, and when it is due
export const EntityWho = styled.small`
  align-items: center;
  display: flex;
  gap: 5px;
  margin-top: 2px;
`;

export const Gauge = styled.div<{$tone: GaugeTone}>`
  background: ${({$tone}) => GAUGE_TONES[$tone].wash};
  border: 1px solid ${({$tone}) => ($tone === 'full' ? '#f3cdc2' : palette.line)};
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 12px 0 4px;
  padding: 12px 14px 12px 12px;
`;

// Beside the amount while there is room, under it on a narrow card
export const GaugeAction = styled.div`
  flex-shrink: 0;
  margin-left: auto;
`;

export const GaugeAmount = styled.p`
  color: ${palette.text};
  font: 500 14px/1.2 ${fonts.ui};
  margin: 0;

  strong {
    font-size: 22px;
    font-variant-numeric: tabular-nums;
    font-weight: 750;
    letter-spacing: -0.02em;
  }

  span {
    color: ${palette.muted};
    font-variant-numeric: tabular-nums;
  }
`;

export const GaugeFigures = styled.div`
  display: flex;
  flex: 1 1 160px;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
`;

export const GaugeFill = styled.span<{$filling: boolean; $tone: GaugeTone}>`
  background: ${({$tone}) => GAUGE_TONES[$tone].fill};
  border-radius: inherit;
  display: block;
  height: 100%;
  min-width: 6px;
  position: relative;
  transition: width 0.8s ${easing.out};

  ${({$filling}) =>
    $filling &&
    css`
      &::after {
        animation: ${stripes} 1.2s linear infinite;
        background-image: linear-gradient(
          45deg,
          rgba(255, 255, 255, 0.24) 25%,
          transparent 25%,
          transparent 50%,
          rgba(255, 255, 255, 0.24) 50%,
          rgba(255, 255, 255, 0.24) 75%,
          transparent 75%
        );
        background-size: 28px 28px;
        border-radius: inherit;
        content: '';
        inset: 0;
        position: absolute;
      }
    `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &::after {
      animation: none;
    }
  }
`;

export const GaugeIcon = styled.span`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(28, 43, 37, 0.06);
  display: inline-flex;
  flex-shrink: 0;
  height: 44px;
  justify-content: center;
  width: 44px;
`;

export const GaugeNote = styled.p<{$tone: GaugeTone}>`
  align-items: flex-start;
  color: ${({$tone}) => ($tone === 'full' ? palette.emberDeep : palette.muted)};
  display: flex;
  font-size: 12.5px;
  font-weight: ${({$tone}) => ($tone === 'full' ? 600 : 500)};
  gap: 6px;
  line-height: 1.5;
  margin: 0;

  svg {
    flex-shrink: 0;
    margin-top: 3px;
  }
`;

export const GaugePace = styled.span<{$tone: GaugeTone}>`
  color: ${({$tone}) => GAUGE_TONES[$tone].text};
  font-size: 12.5px;
  font-weight: ${({$tone}) => ($tone === 'normal' ? 500 : 650)};
`;

export const GaugeTop = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 12px;
`;

// The bar, with a faint mark at each quarter
export const GaugeTrack = styled.div`
  background:
    linear-gradient(90deg, transparent calc(25% - 1px), rgba(28, 43, 37, 0.08) 25%, transparent calc(25% + 1px)),
    linear-gradient(90deg, transparent calc(50% - 1px), rgba(28, 43, 37, 0.08) 50%, transparent calc(50% + 1px)),
    linear-gradient(90deg, transparent calc(75% - 1px), rgba(28, 43, 37, 0.08) 75%, transparent calc(75% + 1px)),
    #ebe4d2;
  border-radius: 999px;
  box-shadow: inset 0 1px 2px rgba(28, 43, 37, 0.12);
  height: 12px;
  overflow: hidden;
`;

// The card of the building that is open under the plot map. A building with no place of its own has only this card,
// kept to a width its lines read well at.
export const Inside = styled.div<{$alone: boolean}>`
  animation: ${fadeIn} 0.2s ${easing.out} both;
  margin-top: 20px;
  max-width: ${({$alone}) => ($alone ? '720px' : 'none')};

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// What a building's place on the plot gives it: the ground it works, and whether wagons collect from it
export const Layout = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 7px;
  list-style: none;
  margin: 12px 0 0;
  padding: 0;

  b {
    color: ${palette.text};
    font-weight: 650;
  }

  li {
    align-items: flex-start;
    color: ${palette.muted};
    display: flex;
    font: 500 13px/1.45 ${fonts.ui};
    gap: 8px;
  }

  svg {
    color: ${palette.moss};
    flex: none;
    margin-top: 3px;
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

// The building that is open under the plot map. It takes the focus when an entry in the list opened it, since the
// entry goes away with the list.
export const Opened = styled.div`
  &:focus {
    outline: none;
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
// or goes. A card that can be built stands up off the page, white and shadowed, with a green check in its corner. One
// that cannot lies flat on it: no fill, a dashed edge, its picture and name grayed, a lock in its corner and its
// reason in red. The one in hand is ringed in gold.
export const Option = styled.button<{$blocked: boolean}>`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 14px;
  box-shadow:
    0 1px 2px rgba(28, 43, 37, 0.06),
    0 6px 14px -10px rgba(28, 43, 37, 0.3);
  color: ${palette.text};
  cursor: ${({$blocked}) => ($blocked ? 'not-allowed' : 'pointer')};
  display: flex;
  flex-direction: column;
  font: 500 13px/1.3 ${fonts.ui};
  gap: 8px;
  min-width: 0;
  padding: 10px 11px 11px;
  position: relative;
  text-align: left;
  transition:
    background 0.15s ${easing.out},
    border-color 0.15s ${easing.out},
    box-shadow 0.15s ${easing.out},
    transform 0.12s ${easing.out};

  ${({$blocked}) =>
    $blocked
      ? css`
          background: transparent;
          border: 1px dashed #d6cbb0;
          box-shadow: none;

          ${OptionTop} > svg {
            filter: grayscale(1);
            opacity: 0.45;
          }

          ${OptionName} strong,
          ${OptionName} small {
            color: ${palette.faint};
          }

          ${OptionNote} {
            color: ${palette.faint};
          }

          ${Cost} {
            background: transparent;
            box-shadow: inset 0 0 0 1px ${palette.lineSoft};
          }

          ${Cost} svg {
            filter: grayscale(0.6);
            opacity: 0.7;
          }
        `
      : css`
          &:hover {
            border-color: ${palette.gold};
            box-shadow: ${shadows.lifted};
            transform: translateY(-2px);
          }

          &:active {
            transform: translateY(0) scale(0.985);
          }
        `}

  &[aria-pressed='true'] {
    background: ${palette.goldWash};
    border: 1px solid ${palette.gold};
    box-shadow: ${shadows.glow};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// The corner of a card: a green check on one that can be built, a lock on one that cannot
export const OptionMark = styled.span<{$ready: boolean}>`
  align-items: center;
  background: ${({$ready}) => ($ready ? '#e3f1e3' : palette.sand)};
  border-radius: 50%;
  color: ${({$ready}) => ($ready ? palette.moss : palette.faint)};
  display: inline-flex;
  height: 20px;
  justify-content: center;
  position: absolute;
  right: 8px;
  top: 8px;
  width: 20px;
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

// What the thing is for. Room for two lines is always kept, so every card is the same height.
export const OptionNote = styled.span`
  color: ${palette.muted};
  display: flex;
  flex-direction: column;
  font-size: 12px;
  font-weight: 500;
  gap: 1px;
  line-height: 1.35;
  min-height: 2.7em;
`;

// Why this card alone cannot be built yet. What holds back most of the cards is said once, above them.
export const OptionProblem = styled.span`
  color: ${palette.emberDeep};
  font-weight: 600;
`;

// Clear of the mark in the card's corner
export const OptionTop = styled.span`
  align-items: center;
  display: flex;
  gap: 9px;
  min-width: 0;
  padding-right: 20px;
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

// One of the country's own places, opened under the plot map: its shelves, its form or what is made there
// A place that is a whole page stands below the plot's card, on the page itself, so its own cards keep their width
export const Place = styled.section<{$page?: boolean}>`
  animation: ${fadeIn} 0.2s ${easing.out} both;
  border-top: ${({$page}) => ($page ? 'none' : `1px solid ${palette.line}`)};
  display: flex;
  flex-direction: column;
  gap: ${({$page}) => ($page ? '18px' : '16px')};
  margin-top: ${({$page}) => ($page ? '0' : '20px')};
  padding-top: ${({$page}) => ($page ? '0' : '18px')};
  scroll-margin-top: 88px;

  h4 {
    color: ${palette.text};
    font: 650 14px/1.3 ${fonts.ui};
    margin: 0 0 2px;
  }
`;

// The bar a page opens with is a card of its own, since no card holds it
export const PlaceHead = styled.div<{$bar?: boolean}>`
  align-items: center;
  display: flex;
  gap: 12px;

  ${({$bar}) =>
    $bar &&
    css`
      background: ${palette.white};
      border: 1px solid ${palette.line};
      border-radius: 16px;
      box-shadow: ${shadows.card};
      padding: 14px 18px;
    `}

  > div {
    flex: 1;
    min-width: 0;
  }

  h3 {
    margin: 0;
  }

  p {
    margin: 2px 0 0;
  }
`;

// Holds the price of finishing a site at once clear of the card's buttons, which stand right above it
export const Price = styled.div`
  margin-top: 14px;
`;

// Why an action is not available right now, inside an Outlook line. Empty while it is.
export const Problem = styled.span`
  color: ${palette.emberDeep};
  font-weight: 600;
`;

// The name of a group of cards, above the first of them, with a line that runs on over the rest of the group. The
// line crosses the space between two cards and stops short of the next group, so it only breaks where a group ends.
export const Rail = styled.span<{$last: boolean}>`
  align-items: center;
  color: ${palette.faint};
  display: flex;
  font: 700 10.5px/1 ${fonts.ui};
  gap: 8px;
  height: 14px;
  letter-spacing: 0.08em;
  margin-right: ${({$last}) => ($last ? `${SHELF_GAP}px` : 0)};
  text-transform: uppercase;
  white-space: nowrap;

  &::after {
    background: ${palette.line};
    content: '';
    flex: 1;
    height: 1px;
  }
`;

// The build menu's cards. Each card brings the space to its right with it, so a group's line can run across it; the
// shelf reaches that much past its edge to keep the last column flush. On a phone the cards sit in one row that
// scrolls sideways, close under the plot map, so picking one and placing it happen on the same screen.
export const Shelf = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(${170 + SHELF_GAP}px, 1fr));
  margin: 10px -${SHELF_GAP}px 0 0;
  row-gap: 12px;

  @media (max-width: ${breakpoints.mini}) {
    display: flex;
    margin: 10px -16px 0;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    padding: 2px ${16 - SHELF_GAP}px 10px 16px;
    scroll-padding: 0 16px;
    scroll-snap-type: x proximity;
  }
`;

export const ShelfActions = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

// What holds back most of the cards, said once, with the buttons that help. The row is always there and keeps its
// height, so nothing moves when the store fills up or runs short. On a phone the words take two lines and the buttons
// go under them, and room for that is kept.
export const ShelfNote = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  margin-top: 12px;
  min-height: 34px;

  @media (max-width: ${breakpoints.mini}) {
    align-content: flex-start;
    min-height: 84px;
  }
`;

export const ShelfText = styled.p<{$ready: boolean}>`
  align-items: flex-start;
  color: ${({$ready}) => ($ready ? palette.muted : palette.emberDeep)};
  display: flex;
  flex: 1 1 260px;
  font-size: 12.5px;
  font-weight: ${({$ready}) => ($ready ? 500 : 650)};
  gap: 7px;
  line-height: 1.45;
  margin: 0;

  svg {
    color: ${({$ready}) => ($ready ? palette.leaf : palette.ember)};
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

// A card with its group's line above it, and the space that parts it from the next card
export const Slot = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;

  > button {
    flex: 1;
    margin-right: ${SHELF_GAP}px;
  }

  @media (max-width: ${breakpoints.mini}) {
    flex: none;
    scroll-snap-align: start;
    width: ${158 + SHELF_GAP}px;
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

// Something a workshop lets the country build, which can be picked up from the workshop's own panel
export const Unlock = styled(Entity)<{$blocked: boolean}>`
  cursor: ${({$blocked}) => ($blocked ? 'not-allowed' : 'pointer')};
  opacity: ${({$blocked}) => ($blocked ? 0.72 : 1)};

  &:hover {
    border-color: ${({$blocked}) => ($blocked ? palette.line : palette.gold)};
  }
`;

export const Unlocks = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  margin-top: 10px;
`;

// The crafting queued or under way at a furnace or workshop, one line for each citizen's batch
// Who put a site's work in the queue and when it is due, beside their picture
export const Who = styled.div`
  align-items: center;
  display: flex;
  font: 500 13px/1.45 ${fonts.ui};
  gap: 8px;
  margin: 2px 0 8px;

  b {
    font-weight: 650;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12.5px;
  }
`;

// The line of work between the two maps. Its two halves keep their height whatever they say, so the maps stay put.
export const WorkBar = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: ${breakpoints.mobile}) {
    gap: 8px;
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const WorkBody = styled.div`
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 16px 20px 24px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 12px 12px 24px;
  }
`;

export const WorkButton = styled.button`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 14px;
  box-shadow: ${shadows.card};
  color: ${palette.muted};
  cursor: pointer;
  display: flex;
  font: 500 13px/1.35 ${fonts.ui};
  gap: 12px;
  height: 60px;
  min-width: 0;
  padding: 0 14px;
  text-align: left;
  touch-action: manipulation;
  transition: border-color 0.15s ease;

  > span {
    flex: 1 1 auto;
    min-width: 0;
  }

  > svg {
    flex-shrink: 0;
  }

  small,
  strong {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    font-size: 12.5px;
  }

  strong {
    color: ${palette.text};
    font-size: 14px;
    font-weight: 650;
  }

  &:hover {
    border-color: #cfc6ae;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const WorkClose = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 999px;
  color: ${palette.muted};
  cursor: pointer;
  display: flex;
  height: 44px;
  justify-content: center;
  margin: -6px -10px -6px auto;
  padding: 0;
  width: 44px;

  &:hover {
    background: ${palette.sand};
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const WorkHead = styled.header`
  align-items: center;
  background: ${palette.white};
  border-bottom: 1px solid ${palette.line};
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  gap: 10px;
  padding: 16px 20px 12px;

  h2 {
    color: ${palette.text};
    font: 700 21px/1.2 ${fonts.display};
    margin: 0;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 12px 16px 10px;
  }
`;

export const Works = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 6px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: center;
    color: ${palette.text};
    display: flex;
    font: 500 13px/1.3 ${fonts.ui};
    gap: 8px;
  }

  span {
    flex: 1;
    min-width: 0;
  }

  small {
    color: ${palette.muted};
    font-size: 12px;
  }
`;

export const WorkTab = styled.button`
  align-items: center;
  background: none;
  border: 1px solid transparent;
  border-radius: 999px;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: 650 13px/1 ${fonts.ui};
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  touch-action: manipulation;

  > span {
    background: ${palette.sand};
    border-radius: 999px;
    color: ${palette.text};
    font-size: 11.5px;
    padding: 3px 7px;
  }

  &:hover {
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    background: ${palette.forest};
    color: ${palette.white};
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 0 10px;
  }

  @media (pointer: coarse) {
    height: 44px;
  }
`;

// The panel's choices of what to show, on one line that scrolls sideways where a phone has no room for all of them
export const WorkTabs = styled.div`
  display: flex;
  flex: 1 0 100%;
  gap: 4px;
  margin: 0 -6px;
  max-width: calc(100% + 12px);
  overflow-x: auto;
  padding: 3px;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;
