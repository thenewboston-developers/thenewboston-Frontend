import styled, {css, keyframes} from 'styled-components';

import {art, easing, fadeIn, palette, pop, shadows} from '../theme';

import {Place} from './model';

export * from '../Styles';

// Each place keeps one color everywhere it appears: leather for the player's own pack, the blue of its shingles for
// the country's warehouse and wheat for the country's food store. Fills keep at least 3:1 against the meter track;
// text colors keep 4.5:1.
export const PLACE_COLORS: Record<Place, {fill: string; light: string; line: string; text: string; wash: string}> = {
  pack: {fill: '#a4673a', light: '#e2b48a', line: '#ecd6bf', text: '#7a4a26', wash: '#f8efe4'},
  food_store: {fill: '#a8761c', light: '#e9c77a', line: '#efdcae', text: '#7d5710', wash: '#fbf3df'},
  warehouse: {fill: '#4f6b7a', light: '#a9bfcb', line: '#d3e0e6', text: '#34505e', wash: '#edf3f6'},
};

// The same three places as they are drawn on the My pack page: the material that frames each one, the dark it is
// lined with inside, and the pale tones that text and meters take on those surfaces. White and the pale tone keep
// 4.5:1 on the frame.
const PLACE_FRAMES: Record<Place, {deep: string; frame: string; inside: string; pale: string; tint: string}> = {
  pack: {deep: '#5f3719', frame: '#8a5430', inside: '#2b1b10', pale: '#f6e2c9', tint: '#e2b48a'},
  food_store: {deep: '#5a3e09', frame: '#8a5f12', inside: '#30230b', pale: '#f8e7bd', tint: '#e9c77a'},
  warehouse: {deep: '#263c48', frame: '#3d5a69', inside: '#1c2a32', pale: '#dbe7ed', tint: '#a9bfcb'},
};

// How wide one board of the warehouse's walls is
const BOARD = 38;
const BURLAP = '#e6d2a2';
const CANVAS = '#f6e9d3';
const FULL = {fill: palette.ember, text: palette.emberDeep, wash: palette.emberWash};
const FULL_ON_DARK = '#f08a6d';
// What is wrong with a place, written on its frame
const ALERT_ON_DARK = '#ffd9cd';
const LABEL = '#fbf3e2';
// One shelf row: the crate or sack, then the plank it stands on
const BOX = 70;
const PLANK = 24;
const PITCH = BOX + PLANK + 8;
// The stores stand side by side once the page is this wide
const SIDE_BY_SIDE = '760px';

const flyAcross = keyframes`
  to {
    transform: translateX(var(--dx));
  }
`;

const flyArc = keyframes`
  0% {
    opacity: 0;
    transform: translateY(0) scale(0.6);
  }

  14% {
    opacity: 1;
  }

  50% {
    transform: translateY(calc(var(--dy) * 0.5 - var(--lift))) scale(1.3) rotate(-12deg);
  }

  86% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translateY(var(--dy)) scale(0.72) rotate(8deg);
  }
`;

const rise = keyframes`
  0% {
    opacity: 0;
    transform: translateY(6px) scale(0.85);
  }

  15% {
    opacity: 1;
    transform: translateY(-2px) scale(1.05);
  }

  80% {
    opacity: 1;
    transform: translateY(-10px) scale(1);
  }

  100% {
    opacity: 0;
    transform: translateY(-14px) scale(0.96);
  }
`;

const still = css`
  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

const listedPattern = (place: Place, onDark?: boolean) =>
  onDark
    ? `repeating-linear-gradient(135deg, ${PLACE_FRAMES[place].tint} 0 3px, rgba(255, 255, 255, 0.28) 3px 6px)`
    : `repeating-linear-gradient(135deg, ${PLACE_COLORS[place].fill} 0 3px, ${PLACE_COLORS[place].light} 3px 6px)`;

const reservedPattern = (place: Place, onDark?: boolean) =>
  onDark
    ? `repeating-linear-gradient(45deg, ${PLACE_FRAMES[place].tint} 0 2px, rgba(0, 0, 0, 0.2) 2px 5px)`
    : `repeating-linear-gradient(45deg, ${PLACE_COLORS[place].light} 0 2px, ${palette.white} 2px 5px)`;

const partBackground = (place: Place, part: 'available' | 'listed' | 'reserved', full?: boolean, onDark?: boolean) => {
  if (part === 'listed') return listedPattern(place, onDark);
  if (part === 'reserved') return reservedPattern(place, onDark);
  if (full) return onDark ? FULL_ON_DARK : FULL.fill;
  return onDark ? PLACE_FRAMES[place].tint : PLACE_COLORS[place].fill;
};

// A pocket sewn into the pack's lining, a crate on the warehouse's shelves and a sack in the food store
const boxSkin = (place: Place, empty?: boolean) => {
  if (place === 'pack')
    return empty
      ? css`
          background: rgba(255, 244, 222, 0.045);
          border: 1.5px dashed rgba(246, 226, 201, 0.2);
          border-radius: 10px 10px 18px 18px;
        `
      : css`
          background: linear-gradient(180deg, #ecd8b6 0%, ${CANVAS} 34%, #efdfc3 100%);
          border-radius: 10px 10px 18px 18px;
          box-shadow:
            inset 0 -3px 0 rgba(122, 74, 38, 0.16),
            0 3px 5px -1px rgba(0, 0, 0, 0.5);

          /* The seam that holds the pocket to the lining */
          &::before {
            border: 1.5px dashed rgba(138, 84, 48, 0.42);
            border-radius: 0 0 13px 13px;
            border-top: 0;
            content: '';
            inset: 15px 5px 5px;
            pointer-events: none;
            position: absolute;
          }

          /* The flap, with its snap */
          &::after {
            background:
              radial-gradient(
                circle at 50% 72%,
                ${palette.goldBright} 0 2.4px,
                rgba(107, 66, 38, 0.55) 2.6px 3.4px,
                transparent 3.6px
              ),
              linear-gradient(180deg, #c58a57 0%, #a4673a 100%);
            border-radius: 10px 10px 50% 50% / 10px 10px 100% 100%;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
            content: '';
            height: 13px;
            inset: 0 0 auto;
            pointer-events: none;
            position: absolute;
          }
        `;
  if (place === 'warehouse')
    return empty
      ? css`
          border: 1.5px dashed rgba(169, 191, 203, 0.26);
          border-radius: 5px;
        `
      : css`
          background:
            linear-gradient(
              90deg,
              ${art.woodLight} 0 6px,
              transparent 6px calc(100% - 6px),
              ${art.woodLight} calc(100% - 6px)
            ),
            repeating-linear-gradient(180deg, #e2b57f 0 21px, #c4935d 21px 23px);
          border: 2px solid ${art.wood};
          border-radius: 5px;
          box-shadow:
            inset 0 2px 0 rgba(255, 255, 255, 0.28),
            0 4px 5px -2px rgba(0, 0, 0, 0.55);
        `;
  return empty
    ? css`
        border: 1.5px dashed rgba(233, 199, 122, 0.26);
        border-radius: 44% 44% 14px 14px / 26% 26% 14px 14px;
      `
    : css`
        background:
          repeating-linear-gradient(45deg, rgba(125, 87, 16, 0.08) 0 2px, transparent 2px 6px),
          repeating-linear-gradient(-45deg, rgba(125, 87, 16, 0.08) 0 2px, transparent 2px 6px),
          linear-gradient(180deg, #f0dfb4 0%, ${BURLAP} 55%, #d6bf88 100%);
        border-radius: 44% 44% 14px 14px / 26% 26% 14px 14px;
        box-shadow:
          inset 0 -4px 0 rgba(125, 87, 16, 0.2),
          0 4px 5px -2px rgba(0, 0, 0, 0.55);

        /* The neck of the sack, tied with twine */
        &::before {
          background: linear-gradient(180deg, #e9d6a8 0 55%, ${PLACE_COLORS.food_store.fill} 55% 78%, #d6bf88 78%);
          border-radius: 5px 5px 2px 2px;
          content: '';
          height: 11px;
          left: 50%;
          pointer-events: none;
          position: absolute;
          top: -6px;
          translate: -50% 0;
          width: 26px;
        }
      `;
};

export const About = styled.div`
  color: ${palette.muted};
  display: grid;
  font-size: 13px;
  gap: 10px;
  line-height: 1.55;

  p {
    margin: 0;
  }
`;

export const Balance = styled.div<{$place: Place}>`
  background: ${({$place}) => PLACE_COLORS[$place].wash};
  border: 1px solid ${({$place}) => PLACE_COLORS[$place].line};
  border-radius: 14px;
  display: grid;
  gap: 4px;
  min-width: 0;
  padding: 12px 14px;

  > span {
    align-items: center;
    color: ${({$place}) => PLACE_COLORS[$place].text};
    display: flex;
    font-size: 12.5px;
    font-weight: 700;
    gap: 7px;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 22px;
    font-weight: 750;
    letter-spacing: -0.03em;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  strong small {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 650;
    letter-spacing: 0;
    margin-left: 4px;
  }

  > small {
    color: ${palette.muted};
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
  }
`;

export const Balances = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
`;

// The strap and buckle that hold the pack's flap shut
export const Buckle = styled.span`
  background: linear-gradient(180deg, #7a4a26 0%, #5f3719 100%);
  border-radius: 0 0 6px 6px;
  bottom: -15px;
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.35);
  height: 30px;
  left: 50%;
  pointer-events: none;
  position: absolute;
  translate: -50% 0;
  width: 22px;
  z-index: 2;

  &::after {
    background: ${palette.goldBright};
    border: 3px solid ${palette.gold};
    border-radius: 5px;
    bottom: 5px;
    box-shadow:
      inset 0 0 0 2px #7a4a26,
      0 1px 2px rgba(0, 0, 0, 0.4);
    content: '';
    height: 16px;
    left: 50%;
    position: absolute;
    translate: -50% 0;
    width: 28px;
  }
`;

export const Closed = styled.p`
  align-items: center;
  background: #f6f1e4;
  border: 1px solid ${palette.line};
  border-radius: 12px;
  color: ${palette.muted};
  display: flex;
  font-size: 13px;
  font-weight: 600;
  gap: 9px;
  line-height: 1.5;
  margin: 14px 0 0;
  padding: 10px 12px;

  svg {
    color: ${palette.goldDeep};
    flex-shrink: 0;
  }
`;

// One column that never grows past the card: the amount field would otherwise push it wider than a phone
export const Coins = styled.form`
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
`;

// The button that collects from the buildings that feed a store, with what waits there beside it
export const Collect = styled.div`
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding-top: 10px;
`;

// Room for two lines is kept whatever the line says, so a number that grows or a reason that comes and goes never
// moves what is under the store
export const CollectNote = styled.p`
  flex: 1 1 190px;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.45;
  margin: 0;
  min-height: 2.9em;
  min-width: 0;

  strong {
    color: ${ALERT_ON_DARK};
    font-weight: 650;
  }
`;

export const Composer = styled.form`
  container-type: inline-size;
  display: grid;
  gap: 14px;
`;

// One column that never grows past the form: the amount field would otherwise push it wider than a phone
export const ComposerColumn = styled.div`
  align-content: start;
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
`;

export const ComposerGrid = styled.div`
  display: grid;
  gap: 14px 22px;

  @container (min-width: 600px) {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  }
`;

// Country stores stack on smaller screens and sit beside the pack when all three fit.
export const Country = styled.div<{$all?: boolean}>`
  display: grid;
  gap: 46px;
  min-width: 0;

  ${({$all}) =>
    $all &&
    css`
      @container inventory (min-width: 1080px) {
        display: contents;
      }
    `}
`;

export const Delta = styled.span<{$gain: boolean}>`
  animation: ${rise} 1.6s ${easing.out} both;
  background: ${({$gain}) => ($gain ? '#2a6248' : palette.emberDeep)};
  border-radius: 999px;
  box-shadow: 0 4px 10px -4px rgba(13, 31, 26, 0.6);
  color: ${palette.white};
  font-feature-settings: 'tnum';
  font-size: 11px;
  font-weight: 750;
  line-height: 1;
  padding: 4px 7px;
  pointer-events: none;
  position: absolute;
  right: -4px;
  top: -12px;
  white-space: nowrap;
  z-index: 3;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    opacity: 0;
  }
`;

// The stack under the pointer while it is carried from one side to the other
export const DragGhost = styled.span`
  align-items: center;
  background: #fffaf0;
  border: 1px solid ${palette.gold};
  border-radius: 16px;
  box-shadow:
    ${shadows.glow},
    0 18px 30px -12px rgba(13, 31, 26, 0.5);
  color: ${palette.text};
  display: flex;
  flex-direction: column;
  font-feature-settings: 'tnum';
  font-size: 13px;
  font-weight: 750;
  gap: 1px;
  left: 0;
  padding: 8px 12px 6px;
  pointer-events: none;
  position: absolute;
  rotate: -5deg;
  top: 0;
  will-change: transform;
  z-index: 40;
`;

// Shown over the side a carried stack can be dropped on
export const DropHint = styled.span`
  animation: ${pop} 0.25s ${easing.spring} both;
  background: ${palette.goldBright};
  border-radius: 999px;
  box-shadow: 0 8px 18px -8px rgba(0, 0, 0, 0.7);
  color: #2b1e05;
  font-size: 12.5px;
  font-weight: 700;
  left: 50%;
  line-height: 1.2;
  max-width: calc(100% - 24px);
  padding: 7px 14px;
  pointer-events: none;
  position: absolute;
  text-align: center;
  top: 14px;
  translate: -50% 0;
  z-index: 4;

  ${still};
`;

export const EmptyNote = styled.p<{$place: Place}>`
  color: ${({$place}) => PLACE_FRAMES[$place].pale};
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.5;
  margin: 12px 2px 0;
  opacity: 0.86;
  text-align: center;
`;

export const Fact = styled.span`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.lineSoft};
  border-radius: 999px;
  color: ${palette.text};
  display: inline-flex;
  font-size: 12px;
  font-weight: 600;
  gap: 5px;
  line-height: 1.2;
  padding: 3px 9px 3px 4px;
`;

export const Facts = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 6px;

  > b {
    color: ${palette.muted};
    font-size: 11px;
    font-weight: 750;
    letter-spacing: 0.06em;
    margin-right: 2px;
    text-transform: uppercase;
  }
`;

// A good on its way across after a move
export const Flight = styled.span`
  animation: ${flyAcross} 0.78s cubic-bezier(0.45, 0, 0.55, 1) both;
  left: 0;
  pointer-events: none;
  position: absolute;
  top: 0;
  z-index: 39;

  > span {
    animation: ${flyArc} 0.78s ${easing.out} both;
    animation-delay: inherit;
    display: block;
    filter: drop-shadow(0 8px 6px rgba(13, 31, 26, 0.3));
  }
`;

export const GroupLabel = styled.span`
  color: ${palette.muted};
  display: block;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.01em;
  margin-bottom: 6px;
`;

export const Inventory = styled.div`
  container: inventory / inline-size;
  display: flex;
  flex-direction: column;
  gap: 22px;
  min-width: 0;
`;

export const Legend = styled.ul`
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 600;
  gap: 4px 12px;
  line-height: 1.4;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: center;
    display: inline-flex;
    gap: 6px;
  }

  b {
    color: ${palette.white};
    font-feature-settings: 'tnum';
    font-weight: 700;
  }
`;

export const Level = styled.span<{$level: 'full' | 'high'}>`
  background: ${({$level}) => ($level === 'full' ? FULL.wash : palette.goldWash)};
  border: 1px solid ${({$level}) => ($level === 'full' ? '#f0cabf' : '#efdcae')};
  border-radius: 999px;
  color: ${({$level}) => ($level === 'full' ? FULL.text : palette.goldDeep)};
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.02em;
  line-height: 1;
  padding: 4px 8px;
  white-space: nowrap;
`;

// What stands in for the warehouse and food store of a player without a country
export const Meter = styled.div<{$onDark?: boolean}>`
  background: ${({$onDark}) => ($onDark ? 'rgba(0, 0, 0, 0.32)' : '#ece6d6')};
  border-radius: 999px;
  box-shadow: ${({$onDark}) => ($onDark ? 'inset 0 1px 2px rgba(0, 0, 0, 0.4)' : 'none')};
  display: flex;
  gap: 2px;
  height: 10px;
  overflow: hidden;
  width: 100%;
`;

export const MeterPart = styled.span<{
  $full?: boolean;
  $onDark?: boolean;
  $part: 'available' | 'listed' | 'reserved';
  $place: Place;
}>`
  background: ${({$full, $onDark, $part, $place}) => partBackground($place, $part, $full, $onDark)};
  display: block;
  flex-shrink: 0;
  height: 100%;
  transition: width 0.6s ${easing.out};

  &:last-child {
    border-radius: 0 999px 999px 0;
  }

  ${still};
`;

// Words that only make sense with a mouse: a finger taps a stack instead of dragging it
export const MouseOnly = styled.span`
  @media (hover: none) {
    display: none;
  }
`;

// Opens under the stack the player picked, over whatever is below it, so nothing on the page moves
export const Mover = styled.div`
  animation: ${pop} 0.28s ${easing.spring} both;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 18px;
  box-shadow:
    0 2px 6px rgba(13, 31, 26, 0.12),
    0 26px 60px -18px rgba(13, 31, 26, 0.55);
  color: ${palette.text};
  display: grid;
  gap: 12px;
  left: 0;
  max-width: 100%;
  padding: 14px 16px 16px;
  position: absolute;
  /* Clear of the bars fixed to the top and the bottom of the window when the page scrolls the panel into view */
  scroll-margin: 96px 0 88px;
  top: 0;
  transform-origin: var(--arrow, 50%) 0;
  width: 372px;
  z-index: 30;

  &:focus {
    outline: none;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: ${fadeIn} 0.15s ease both;
  }
`;

export const MoverArrow = styled.span`
  background: ${palette.white};
  border-left: 1px solid ${palette.line};
  border-top: 1px solid ${palette.line};
  height: 14px;
  left: var(--arrow, 50%);
  pointer-events: none;
  position: absolute;
  rotate: 45deg;
  top: -8px;
  translate: -50% 0;
  width: 14px;
`;

export const MoverClose = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 8px;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  height: 32px;
  justify-content: center;
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 32px;

  &:hover {
    background: #f4efe2;
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const MoverForm = styled.form`
  display: grid;
  gap: 10px;
`;

export const MoverHead = styled.div`
  align-items: center;
  display: grid;
  gap: 11px;
  grid-template-columns: auto minmax(0, 1fr) auto;
`;

export const MoverLinks = styled.div`
  border-top: 1px solid ${palette.lineSoft};
  display: grid;
  gap: 8px;
  justify-items: start;
  padding-top: 12px;
`;

export const MoverTitle = styled.div`
  display: grid;
  min-width: 0;

  strong {
    color: ${palette.text};
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
  }

  small {
    color: ${palette.muted};
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.4;
  }
`;

export const Option = styled.label<{$place?: Place}>`
  cursor: pointer;
  display: block;
  min-width: 0;
  position: relative;

  input {
    cursor: pointer;
    height: 100%;
    inset: 0;
    margin: 0;
    opacity: 0;
    position: absolute;
    width: 100%;
    z-index: 1;
  }

  input:disabled {
    cursor: not-allowed;
  }

  > span {
    align-items: center;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 11px;
    color: ${palette.text};
    display: flex;
    font-size: 13px;
    font-weight: 650;
    gap: 8px;
    height: 100%;
    line-height: 1.25;
    min-height: 44px;
    padding: 7px 10px;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  > span > span {
    min-width: 0;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 11.5px;
    font-weight: 600;
  }

  &:hover input:enabled:not(:checked) + span {
    border-color: #cfc6ae;
  }

  input:checked + span {
    background: ${({$place}) => ($place ? PLACE_COLORS[$place].wash : '#eef5ef')};
    border-color: ${({$place}) => ($place ? PLACE_COLORS[$place].fill : palette.moss)};
    box-shadow: inset 0 0 0 1px ${({$place}) => ($place ? PLACE_COLORS[$place].fill : palette.moss)};
  }

  input:focus-visible + span {
    box-shadow:
      inset 0 0 0 1px ${({$place}) => ($place ? PLACE_COLORS[$place].fill : palette.moss)},
      ${shadows.focus};
  }

  input:disabled + span {
    background: #f6f3ea;
    color: ${palette.faint};
  }
`;

export const Options = styled.div<{$min?: number}>`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(min(${({$min = 128}) => $min}px, 100%), 1fr));
`;

export const Owner = styled.span<{$place: Place}>`
  align-items: center;
  color: ${({$place}) => PLACE_COLORS[$place].text};
  display: inline-flex;
  font-size: 12px;
  font-weight: 650;
  gap: 5px;
  line-height: 1.3;
  min-width: 0;
`;

export const Pick = styled.button<{$active?: boolean}>`
  background: ${({$active}) => ($active ? '#eef5ef' : palette.white)};
  border: 1px solid ${({$active}) => ($active ? palette.moss : palette.line)};
  border-radius: 999px;
  color: ${({$active}) => ($active ? palette.forest : palette.text)};
  cursor: pointer;
  font: inherit;
  font-feature-settings: 'tnum';
  font-size: 12.5px;
  font-weight: 650;
  min-height: 32px;
  padding: 5px 12px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:hover:enabled {
    border-color: #cfc6ae;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
`;

export const Picks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const PlaceBadge = styled.span`
  align-items: center;
  background: rgba(255, 255, 255, 0.13);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 13px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
  display: inline-flex;
  flex-shrink: 0;
  height: 46px;
  justify-content: center;
  width: 46px;
`;

export const PlaceFoot = styled.div<{$place: Place}>`
  color: ${({$place}) => PLACE_FRAMES[$place].pale};
  display: grid;
  gap: 7px;
  padding: 0 6px 2px;
`;

// One storage place, framed in what it is made of: a leather pack with a carrying handle, a warehouse of blue-painted
// boards under its blue shingles, a food store under its thatch. While a stack is carried toward it, the place it can
// go lights up.
export const PlaceFrame = styled.section<{$over?: boolean; $place: Place; $target?: boolean}>`
  background: linear-gradient(
    172deg,
    ${({$place}) => PLACE_FRAMES[$place].frame} 0%,
    ${({$place}) => PLACE_FRAMES[$place].deep} 100%
  );
  border-radius: ${({$place}) => ($place === 'pack' ? '30px' : '6px 6px 20px 20px')};
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    inset 0 -3px 0 rgba(0, 0, 0, 0.2),
    0 2px 4px rgba(28, 43, 37, 0.1),
    0 22px 44px -22px rgba(28, 43, 37, 0.55);
  color: ${({$place}) => PLACE_FRAMES[$place].pale};
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  outline: 3px dashed transparent;
  outline-offset: 5px;
  padding: 12px;
  position: relative;
  transition:
    outline-color 0.15s ease,
    transform 0.2s ${easing.out};

  ${({$place}) =>
    $place === 'pack' &&
    css`
      /* The seam around the pack, and the handle it is carried by */
      &::before {
        border: 1.5px dashed rgba(255, 238, 208, 0.36);
        border-radius: 24px;
        content: '';
        inset: 6px;
        pointer-events: none;
        position: absolute;
      }

      &::after {
        border: 9px solid ${PLACE_FRAMES.pack.deep};
        border-bottom: 0;
        border-radius: 40px 40px 0 0;
        box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.14);
        content: '';
        height: 28px;
        left: 50%;
        pointer-events: none;
        position: absolute;
        top: -27px;
        translate: -50% 0;
        width: 104px;
      }

      /* Beside a tall warehouse the pack stays in reach while the page scrolls */
      @container inventory (min-width: ${SIDE_BY_SIDE}) {
        @media (min-height: 760px) {
          position: sticky;
          top: 104px;
        }
      }
    `}

  ${({$place}) =>
    $place === 'warehouse' &&
    css`
      /* Upright boards painted blue, like the doors of the warehouse on the map: a seam between each pair, and every
         third board a touch lighter or darker than the one beside it */
      background:
        repeating-linear-gradient(
          90deg,
          rgba(0, 0, 0, 0.2) 0 1px,
          rgba(255, 255, 255, 0.07) 1px 2px,
          transparent 2px ${BOARD}px
        ),
        repeating-linear-gradient(
          90deg,
          transparent 0 ${BOARD}px,
          rgba(255, 255, 255, 0.035) ${BOARD}px ${BOARD * 2}px,
          rgba(0, 0, 0, 0.05) ${BOARD * 2}px ${BOARD * 3}px
        ),
        linear-gradient(172deg, ${PLACE_FRAMES.warehouse.frame} 0%, ${PLACE_FRAMES.warehouse.deep} 100%);
    `}

  ${({$target}) =>
    $target &&
    css`
      outline-color: rgba(246, 200, 101, 0.95);
    `}

  ${({$over}) =>
    $over &&
    css`
      outline-style: solid;
      transform: scale(1.012);
    `}

  ${still};
`;

// A place's name, who owns it and how much room it has left. On the pack this is the flap that closes it.
export const PlaceHead = styled.header<{$flap?: boolean}>`
  align-items: center;
  display: grid;
  gap: 11px 12px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding: 4px 6px 0;
  position: relative;

  h3 {
    color: ${palette.white};
    font-size: 17px;
    font-weight: 750;
    letter-spacing: -0.015em;
    line-height: 1.2;
    margin: 0 0 2px;
  }

  ${Meter} {
    grid-column: 1 / -1;
  }

  ${({$flap}) =>
    $flap &&
    css`
      background: linear-gradient(180deg, rgba(0, 0, 0, 0.1) 0%, rgba(0, 0, 0, 0.26) 100%);
      border-radius: 20px 20px 50% 50% / 20px 20px 22px 22px;
      box-shadow:
        inset 0 -1.5px 0 rgba(255, 238, 208, 0.22),
        0 8px 12px -6px rgba(0, 0, 0, 0.55);
      margin: -2px -2px -22px;
      padding: 14px 16px 30px;
      z-index: 1;
    `}
`;

// The inside of a place, where its goods are. The warehouse and the food store show their back wall between two
// posts.
export const PlaceInside = styled.div<{$place: Place}>`
  background: ${({$place}) => PLACE_FRAMES[$place].inside};
  border-radius: ${({$place}) => ($place === 'pack' ? '20px' : '12px')};
  box-shadow:
    inset 0 10px 18px -8px rgba(0, 0, 0, 0.7),
    inset 0 0 0 1px rgba(0, 0, 0, 0.3);
  container-type: inline-size;
  padding: ${({$place}) => ($place === 'pack' ? '36px 14px 16px' : '14px 22px 16px')};
  position: relative;

  ${({$place}) =>
    $place !== 'pack' &&
    css`
      background:
        linear-gradient(
          90deg,
          ${art.woodDark} 0 9px,
          transparent 9px calc(100% - 9px),
          ${art.woodDark} calc(100% - 9px)
        ),
        repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.035) 0 1px, transparent 1px 46px),
        ${PLACE_FRAMES[$place].inside};
    `}
`;

export const PlaceLegend = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  justify-content: space-between;
`;

// The level of a country store and what its levels hold
export const PlaceLevel = styled.p`
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  font-weight: 500;
  gap: 2px 7px;
  line-height: 1.45;
  margin: 0;

  > svg {
    flex-shrink: 0;
    margin-top: 2px;
  }

  > span {
    flex: 1 1 200px;
    min-width: 0;
    opacity: 0.9;
  }
`;

// One line is always shown, and room for two is kept, so the place keeps its size as the line changes
export const PlaceNote = styled.p<{$tone?: 'alert' | 'plain'}>`
  align-items: flex-start;
  color: ${({$tone}) => ($tone === 'alert' ? ALERT_ON_DARK : 'inherit')};
  display: flex;
  font-size: 12.5px;
  font-weight: ${({$tone}) => ($tone === 'alert' ? 650 : 500)};
  gap: 7px;
  line-height: 1.45;
  margin: 0;
  min-height: 2.9em;
  opacity: ${({$tone}) => ($tone === 'alert' ? 1 : 0.9)};

  svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

export const PlaceOwner = styled.span`
  align-items: center;
  display: inline-flex;
  font-size: 12px;
  font-weight: 600;
  gap: 5px;
  line-height: 1.3;
  min-width: 0;
`;

export const PlaceRoom = styled.p`
  font-feature-settings: 'tnum';
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.25;
  margin: 0;
  text-align: right;

  strong {
    color: ${palette.white};
    font-size: 23px;
    font-weight: 750;
    letter-spacing: -0.02em;
  }

  small {
    display: block;
    font-size: 11.5px;
    font-weight: 600;
    opacity: 0.88;
  }
`;

// One column on a phone, with the player's pack first. Once there is room the pack stands on the left, as the
// player's own place does everywhere in the game, and the country's warehouse and food store on the right.
// The pack beside a country store, or beside the way to the country's buildings when it stands on its own. On its
// own the pack keeps the width it has beside a store, and the rest of the row is for the card next to it.
export const Places = styled.div<{$all?: boolean; $alone?: boolean}>`
  align-items: start;
  display: grid;
  gap: ${({$alone}) => ($alone ? '26px 22px' : '50px 22px')};
  grid-template-columns: minmax(0, 1fr);
  padding-top: 30px;

  @container (min-width: ${SIDE_BY_SIDE}) {
    grid-template-columns: ${({$alone}) =>
      $alone ? 'minmax(0, 480px) minmax(0, 1fr)' : 'minmax(0, 5fr) minmax(0, 7fr)'};
  }

  ${({$all}) =>
    $all &&
    css`
      @container inventory (min-width: 1080px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    `}
`;

// Sends the whole stack across in one click. It shows when the pointer is on the stack, so a finger never meets it.
export const Quick = styled.button`
  align-items: center;
  background: linear-gradient(180deg, ${palette.goldBright} 0%, ${palette.gold} 100%);
  border: 1.5px solid #c98f25;
  border-radius: 50%;
  box-shadow: 0 4px 10px -3px rgba(0, 0, 0, 0.6);
  color: #2b1e05;
  cursor: pointer;
  display: inline-flex;
  height: 28px;
  justify-content: center;
  opacity: 0;
  padding: 0;
  position: absolute;
  right: -7px;
  scale: 0.6;
  top: -3px;
  transition:
    opacity 0.15s ease,
    scale 0.2s ${easing.spring};
  width: 28px;
  z-index: 2;

  &:hover {
    filter: brightness(1.06);
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    opacity: 1;
    outline: none;
    scale: 1;
  }

  /* Stacked on a narrow page, the other side is below or above */
  @container inventory (max-width: ${SIDE_BY_SIDE}) {
    svg {
      rotate: 90deg;
    }
  }

  @media (hover: none) {
    display: none;
  }

  ${still};
`;

export const Reason = styled.p`
  align-items: flex-start;
  color: ${palette.muted};
  display: flex;
  font-size: 12.5px;
  font-weight: 600;
  gap: 6px;
  line-height: 1.45;
  margin: 0;

  svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

// What stands on top of the country's places: the warehouse's blue shingles and the food store's thatch. Both
// overhang their walls by the same amount, into the gap the places leave above them.
export const Roof = styled.div`
  height: 46px;
  left: -10px;
  pointer-events: none;
  position: absolute;
  right: -10px;
  top: -36px;

  svg {
    display: block;
    height: 100%;
    width: 100%;
  }
`;

// The country's flag in the warehouse's gable
export const RoofCrest = styled.span`
  align-items: center;
  background: ${LABEL};
  border-radius: 50%;
  box-shadow:
    0 0 0 2px ${PLACE_FRAMES.warehouse.deep},
    0 2px 4px rgba(0, 0, 0, 0.35);
  display: flex;
  height: 26px;
  justify-content: center;
  left: 50%;
  overflow: hidden;
  position: absolute;
  top: 13px;
  translate: -50% 0;
  width: 26px;
`;

// The board that hangs in the food store's gable, painted with a loaf so the place reads as where the food is kept
export const RoofSign = styled.span`
  align-items: center;
  background: ${LABEL};
  border-radius: 6px;
  box-shadow:
    0 0 0 2px ${art.woodDark},
    0 2px 4px rgba(0, 0, 0, 0.35);
  display: flex;
  height: 22px;
  justify-content: center;
  left: 50%;
  position: absolute;
  top: 19px;
  translate: -50% 0;
  width: 34px;

  /* The two cords it hangs by */
  &::after,
  &::before {
    background: ${art.woodDark};
    bottom: 100%;
    content: '';
    height: 8px;
    position: absolute;
    width: 2px;
  }

  &::after {
    right: 6px;
  }

  &::before {
    left: 6px;
  }
`;

export const Route = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  font-weight: 600;
  gap: 6px 8px;
  line-height: 1.4;
  margin: 0;

  > svg {
    color: ${palette.faint};
    flex-shrink: 0;
  }
`;

export const RouteEnd = styled.span<{$place?: Place}>`
  align-items: center;
  background: ${({$place}) => ($place ? PLACE_COLORS[$place].wash : palette.white)};
  border: 1px solid ${({$place}) => ($place ? PLACE_COLORS[$place].line : palette.line)};
  border-radius: 999px;
  color: ${({$place}) => ($place ? PLACE_COLORS[$place].text : palette.text)};
  display: inline-flex;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  padding: 3px 10px 3px 4px;

  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const Shelf = styled.section`
  & + & {
    margin-top: 14px;
  }
`;

export const ShelfTitle = styled.h4<{$place: Place}>`
  align-items: baseline;
  color: ${({$place}) => PLACE_FRAMES[$place].tint};
  display: flex;
  flex-wrap: wrap;
  font-size: 10.5px;
  font-weight: 750;
  gap: 1px 8px;
  letter-spacing: 0.09em;
  line-height: 1.3;
  margin: 0 0 4px;
  text-transform: uppercase;
  white-space: nowrap;

  small {
    color: ${({$place}) => PLACE_FRAMES[$place].pale};
    font-size: 11.5px;
    font-weight: 500;
    letter-spacing: 0;
    opacity: 0.72;
    text-transform: none;
    white-space: normal;
  }
`;

// One pocket of the pack, or one place on a shelf. A pocket that an upgrade just added pops in. Where the pack is
// three pockets wide, the pockets that would start a row of their own are left out.
export const Spot = styled.li<{$fresh?: boolean; $loose?: boolean}>`
  min-width: 0;
  position: relative;

  &:hover ${Quick} {
    opacity: 1;
    scale: 1;
  }

  ${({$fresh}) =>
    $fresh &&
    css`
      animation: ${pop} 0.5s ${easing.spring} both;

      ${still};
    `}

  ${({$loose}) =>
    $loose &&
    css`
      @container (max-width: 300px) {
        display: none;
      }
    `}
`;

// The pack is a grid of pockets. The warehouse and the food store are shelves: every row of crates or sacks stands on a
// plank that runs the width of the place, with each good's name on the plank's edge.
export const Spots = styled.ul<{$place: Place}>`
  display: grid;
  list-style: none;
  margin: 0;
  padding: 0;

  ${({$place}) =>
    $place === 'pack'
      ? css`
          gap: 12px 8px;
          grid-template-columns: repeat(4, minmax(0, 1fr));

          @container (max-width: 300px) {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        `
      : css`
          background: linear-gradient(
              180deg,
              rgba(0, 0, 0, 0.34) 0,
              transparent 9px,
              transparent ${BOX + 8}px,
              ${art.woodCut} ${BOX + 8}px,
              ${art.woodCut} ${BOX + 10}px,
              #b98755 ${BOX + 10}px,
              #a97847 ${PITCH - 2}px,
              ${art.woodDark} ${PITCH - 2}px,
              ${art.woodDark} ${PITCH}px
            )
            0 0 / 100% ${PITCH}px repeat-y;
          column-gap: 8px;
          grid-auto-rows: ${PITCH}px;
          grid-template-columns: repeat(auto-fill, minmax(74px, 1fr));
          margin: 0 -13px;
          padding: 0 13px;
        `}
`;

// The pack and the country's storage, with everything that floats over them while goods move
export const Stage = styled.div<{$carrying?: boolean}>`
  display: grid;
  gap: 14px;
  min-width: 0;
  position: relative;

  ${({$carrying}) =>
    $carrying &&
    css`
      cursor: grabbing;
      user-select: none;

      * {
        cursor: grabbing !important;
      }
    `}
`;

export const StageHead = styled.div`
  padding: 0 4px;

  h2 {
    color: ${palette.text};
    font-size: 20px;
    font-weight: 750;
    letter-spacing: -0.02em;
    line-height: 1.25;
    margin: 0 0 4px;
  }

  p {
    margin: 0;
    max-width: 720px;
  }
`;

export const Status = styled.p<{$tone: 'error' | 'info' | 'success' | 'warning'}>`
  align-items: flex-start;
  color: ${({$tone}) => {
    if ($tone === 'error') return palette.emberDeep;
    if ($tone === 'success') return '#2a6248';
    if ($tone === 'warning') return palette.goldDeep;
    return palette.muted;
  }};
  display: flex;
  font-size: 12.5px;
  font-weight: ${({$tone}) => ($tone === 'info' ? 500 : 650)};
  gap: 7px;
  line-height: 1.5;
  margin: 0;
  min-height: 38px;

  > svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

export const Stepper = styled.div<{$invalid?: boolean}>`
  align-items: stretch;
  background: ${palette.white};
  border: 1px solid ${({$invalid}) => ($invalid ? '#e8b4a6' : palette.line)};
  border-radius: 11px;
  display: flex;
  overflow: hidden;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;

  &:focus-within {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }

  button {
    align-items: center;
    background: #f8f5ec;
    border: 0;
    color: ${palette.text};
    cursor: pointer;
    display: inline-flex;
    flex-shrink: 0;
    justify-content: center;
    width: 44px;
  }

  button:hover:enabled {
    background: #efe9d9;
  }

  button:focus-visible {
    box-shadow: inset ${shadows.focus};
    outline: none;
  }

  button:disabled {
    color: ${palette.faint};
    cursor: not-allowed;
  }

  input {
    appearance: textfield;
    background: none;
    border: 0;
    border-left: 1px solid ${palette.lineSoft};
    border-right: 1px solid ${palette.lineSoft};
    color: ${palette.text};
    flex: 1;
    font: inherit;
    font-feature-settings: 'tnum';
    font-size: 16px;
    font-weight: 700;
    min-height: 44px;
    min-width: 0;
    outline: none;
    padding: 0 10px;
    text-align: center;
  }

  input::placeholder {
    color: ${palette.faint};
    font-size: 13px;
    font-weight: 500;
  }

  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    appearance: none;
    margin: 0;
  }
`;

export const Store = styled.section<{$place: Place}>`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  box-shadow: inset 0 3px 0 ${({$place}) => PLACE_COLORS[$place].fill};
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 15px 16px 14px;
`;

export const StoreCount = styled.p`
  align-items: baseline;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-feature-settings: 'tnum';
  font-size: 12.5px;
  font-weight: 600;
  gap: 2px 10px;
  justify-content: space-between;
  margin: 2px 0 -4px;

  strong {
    color: ${palette.text};
    font-size: 22px;
    font-weight: 750;
    letter-spacing: -0.02em;
  }
`;

export const StoreHead = styled.div`
  align-items: center;
  display: grid;
  gap: 11px;
  grid-template-columns: auto minmax(0, 1fr);

  h3 {
    color: ${palette.text};
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
    margin: 0 0 2px;
  }
`;

export const StoreIcon = styled.span<{$place: Place}>`
  align-items: center;
  background: ${({$place}) => PLACE_COLORS[$place].wash};
  border: 1px solid ${({$place}) => PLACE_COLORS[$place].line};
  border-radius: 12px;
  display: inline-flex;
  flex-shrink: 0;
  height: 46px;
  justify-content: center;
  width: 46px;
`;

export const Swatch = styled.i<{
  $full?: boolean;
  $onDark?: boolean;
  $part: 'available' | 'free' | 'listed' | 'reserved';
  $place: Place;
}>`
  background: ${({$full, $onDark, $part, $place}) => {
    if ($part === 'free') return $onDark ? 'rgba(255, 255, 255, 0.24)' : '#ece6d6';
    return partBackground($place, $part, $full, $onDark);
  }};
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgba(28, 43, 37, 0.08);
  display: inline-block;
  flex-shrink: 0;
  height: 10px;
  width: 10px;
`;

export const TextButton = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 6px;
  color: ${palette.moss};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  gap: 5px;
  padding: 2px 0;

  &:hover {
    color: ${palette.forest};
    text-decoration: underline;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// One good in one place. The whole stack is a button: picking it opens its move panel, and a mouse can carry it.
export const Tile = styled.button<{$carried?: boolean; $place: Place}>`
  background: none;
  border: 0;
  border-radius: 12px;
  color: inherit;
  cursor: pointer;
  display: grid;
  font: inherit;
  grid-template-rows: ${({$place}) => ($place === 'pack' ? `${BOX}px auto` : `${BOX}px ${PLANK}px`)};
  justify-items: center;
  opacity: ${({$carried}) => ($carried ? 0.35 : 1)};
  padding: ${({$place}) => ($place === 'pack' ? '0' : '8px 0 0')};
  touch-action: manipulation;
  transition: opacity 0.15s ease;
  user-select: none;
  width: 100%;

  &:focus-visible {
    outline: none;
  }
`;

// The good's picture. On a crate or a sack it is printed on a paper label.
export const TileArt = styled.span<{$empty?: boolean; $place: Place}>`
  align-items: center;
  display: inline-flex;
  justify-content: center;
  position: relative;

  ${({$empty, $place}) =>
    $place !== 'pack' &&
    !$empty &&
    css`
      background: ${LABEL};
      border-radius: 7px;
      box-shadow: 0 1px 0 rgba(0, 0, 0, 0.22);
      padding: 2px;
    `}

  ${({$place}) =>
    $place === 'pack' &&
    css`
      margin-top: 10px;
    `}

  ${({$empty}) =>
    $empty &&
    css`
      filter: grayscale(0.7);
      opacity: 0.34;
    `}
`;

export const TileBox = styled.span<{$empty?: boolean; $picked?: boolean; $place: Place}>`
  align-items: center;
  display: flex;
  height: ${BOX}px;
  justify-content: center;
  max-width: 96px;
  position: relative;
  transition:
    box-shadow 0.18s ease,
    filter 0.18s ease,
    transform 0.2s ${easing.out};
  width: 100%;

  ${({$empty, $place}) => boxSkin($place, $empty)};

  ${Tile}:hover & {
    filter: brightness(1.05);
    transform: translateY(-2px);
  }

  ${Tile}:focus-visible & {
    box-shadow:
      0 0 0 3px ${palette.goldBright},
      0 10px 18px -8px rgba(0, 0, 0, 0.7);
  }

  ${({$picked}) =>
    $picked &&
    css`
      && {
        box-shadow:
          0 0 0 3px ${palette.goldBright},
          0 12px 20px -8px rgba(0, 0, 0, 0.75);
        transform: translateY(-3px);
      }
    `}

  ${still};
`;

export const TileCount = styled.span<{$none?: boolean}>`
  background: ${({$none}) => ($none ? '#5d6661' : palette.ink)};
  border-radius: 999px;
  bottom: 4px;
  box-shadow:
    0 0 0 1.5px rgba(255, 255, 255, 0.9),
    0 2px 4px rgba(0, 0, 0, 0.4);
  color: ${palette.white};
  font-feature-settings: 'tnum';
  font-size: 12px;
  font-weight: 750;
  letter-spacing: -0.01em;
  line-height: 1;
  padding: 3.5px 6.5px;
  position: absolute;
  right: 4px;
  z-index: 1;
`;

// In the pack the name sits under its pocket. On a shelf it is a label on the edge of the plank.
export const TileName = styled.span<{$empty?: boolean; $place: Place}>`
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  ${({$empty, $place}) =>
    $place === 'pack'
      ? css`
          color: ${PLACE_FRAMES.pack.pale};
          font-size: 11.5px;
          font-weight: 600;
          line-height: 1.3;
          margin-top: 6px;
        `
      : css`
          align-self: center;
          background: ${$empty ? 'rgba(251, 243, 226, 0.6)' : LABEL};
          border-radius: 3px;
          box-shadow: 0 1px 0 rgba(0, 0, 0, 0.28);
          color: #3f2a17;
          font-size: 10.5px;
          font-weight: 700;
          line-height: 1.35;
          margin-top: 10px;
          padding: 0 6px;
        `}
`;

// Goods of this stack that cannot move: in sell listings, or set aside for work
export const TileTags = styled.span<{$place: Place}>`
  display: grid;
  gap: 2px;
  justify-items: start;
  left: 3px;
  position: absolute;
  top: ${({$place}) => ($place === 'pack' ? '16px' : '3px')};
  z-index: 1;

  > span {
    align-items: center;
    background: ${palette.goldWash};
    border-radius: 999px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
    color: ${palette.goldDeep};
    display: inline-flex;
    font-feature-settings: 'tnum';
    font-size: 9.5px;
    font-weight: 750;
    gap: 2px;
    line-height: 1;
    padding: 2.5px 5px 2.5px 4px;
  }

  > span[data-kind='reserved'] {
    background: ${PLACE_COLORS.warehouse.wash};
    color: ${PLACE_COLORS.warehouse.text};
  }
`;

// The way to the country's buildings on the map, beside the pack
export const Town = styled.section`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 18px;
  box-shadow: ${shadows.card};
  color: ${palette.text};
  min-width: 0;
  padding: 20px 22px;

  h3 {
    font-size: 17px;
    margin: 0 0 4px;
  }
`;

// One building to a row: its picture, what it is and how it stands, and the button that opens it. The button drops
// under the words where the row is too narrow for both.
export const TownList = styled.ul`
  container-type: inline-size;
  display: grid;
  list-style: none;
  margin: 14px 0 0;
  padding: 0;

  li {
    align-items: center;
    border-top: 1px solid ${palette.line};
    display: grid;
    gap: 8px 12px;
    grid-template-columns: auto minmax(0, 1fr) auto;
    padding: 12px 0;
  }

  li:last-child {
    padding-bottom: 0;
  }

  @container (max-width: 430px) {
    li {
      grid-template-columns: auto minmax(0, 1fr);
    }

    li > button {
      grid-column: 2;
      justify-self: start;
    }
  }
`;

// What stands in for the country's buildings while the player has no country
export const TownLocked = styled.div`
  align-items: center;
  color: ${palette.muted};
  display: grid;
  font-size: 13px;
  gap: 8px;
  justify-items: center;
  line-height: 1.55;
  padding: 18px 8px;
  text-align: center;

  > svg {
    color: ${palette.faint};
  }

  h3 {
    color: ${palette.text};
    font-size: 15px;
    margin: 0;
  }

  p {
    margin: 0;
    max-width: 340px;
  }
`;

export const TownText = styled.div`
  display: grid;
  gap: 2px;
  min-width: 0;

  strong {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    font-size: 14.5px;
    font-weight: 700;
    gap: 4px 8px;
    line-height: 1.3;
  }

  span {
    color: ${palette.muted};
    font-size: 12.5px;
    line-height: 1.45;
  }
`;
