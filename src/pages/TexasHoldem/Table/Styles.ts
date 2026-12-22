import styled, {css, keyframes} from 'styled-components';

import {room} from '../theme';

// The table switches from a wide oval to a tall one at this width, wherever it is placed on the page
const TALL = '@container table (max-width: 640px)';

const at = css`
  left: calc(var(--wx) * 1%);
  position: absolute;
  top: calc(var(--wy) * 1%);
  transform: translate(-50%, -50%);

  ${TALL} {
    left: calc(var(--tx) * 1%);
    top: calc(var(--ty) * 1%);
  }
`;

// The way to the pot from where an element sits
const toPot = css`
  --dx: calc(var(--wdx) * 1cqw);
  --dy: calc(var(--wdy) * 1cqh);

  ${TALL} {
    --dx: calc(var(--tdx) * 1cqw);
    --dy: calc(var(--tdy) * 1cqh);
  }
`;

const dealIn = keyframes`
  from {
    opacity: 0;
    transform: translate(var(--dx), var(--dy)) rotate(-24deg) scale(0.55);
  }

  30% {
    opacity: 1;
  }
`;

const land = keyframes`
  from {
    opacity: 0;
    transform: translateY(-38%) scale(1.08);
  }
`;

const pop = keyframes`
  from {
    opacity: 0;
    transform: translateY(35%) scale(0.86);
  }
`;

const drop = keyframes`
  from {
    opacity: 0;
    transform: translate(-50%, -50%) translate(calc(var(--dx) * -0.45), calc(var(--dy) * -0.45)) scale(0.7);
  }
`;

const gather = keyframes`
  to {
    opacity: 0;
    transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(0.6);
  }
`;

const pay = keyframes`
  from {
    opacity: 1;
    transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(0.8);
  }

  80% {
    opacity: 1;
  }

  to {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.7);
  }
`;

const pulse = keyframes`
  50% {
    box-shadow:
      0 0 0 0.22em #ffffffd9,
      0 0 1.5em 0.35em #ffffff59;
  }
`;

const glow = keyframes`
  50% {
    box-shadow:
      0 0 0 0.16em ${room.green},
      0 0 1.7em 0.3em #3ddc9780;
  }
`;

const blink = keyframes`
  0%, 80%, 100% {
    opacity: 0.25;
  }

  40% {
    opacity: 1;
  }
`;

const rise = keyframes`
  from {
    opacity: 0;
    transform: translate(-50%, -30%);
  }
`;

export const Table = styled.section`
  color: #fff;
  container: table / inline-size;
  font-variant-numeric: tabular-nums;
  margin: 0 auto;
  max-width: 1120px;
  width: 100%;

  button:enabled {
    cursor: pointer;
  }

  button:disabled {
    cursor: default;
  }

  :focus-visible {
    outline: 3px solid #fff;
    outline-offset: 2px;
  }
`;

export const Felt = styled.div`
  aspect-ratio: 2 / 1;
  container: felt / size;
  /* Room for the cards a player at the top of the table turns over */
  margin-top: 22px;
  position: relative;
  user-select: none;
  width: 100%;

  ${TALL} {
    aspect-ratio: 0.77 / 1;
    margin-top: 14px;
  }
`;

// Everything on the table is sized in ems of this box, so the whole table scales with its width
export const Stage = styled.div`
  font-size: clamp(10px, 1.46cqw, 15px);
  inset: 0;
  position: absolute;

  ${TALL} {
    font-size: clamp(10px, 3.25cqw, 13.5px);
  }
`;

export const Surface = styled.div`
  background:
    radial-gradient(ellipse at 50% 42%, #ffffff14, transparent 58%),
    repeating-linear-gradient(33deg, #ffffff05 0 1px, transparent 1px 3px),
    repeating-linear-gradient(-48deg, #00000008 0 1px, transparent 1px 3px),
    radial-gradient(ellipse at 50% 45%, ${room.feltBright}, ${room.felt} 48%, ${room.feltDeep} 100%);
  border-radius: 999px;
  box-shadow:
    inset 0 0 0 0.12em #ffffff24,
    inset 0 0 4.5em #00140e99,
    0 0 0 0.16em ${room.railTrim},
    0 0 0 1.05em ${room.rail},
    0 0 0 1.17em #55463a,
    0 0 0 1.3em ${room.railDeep},
    0 1.9em 2.6em #000a0cb3;
  inset: 12.5% 4.2% 14.5% 4.2%;
  position: absolute;

  /* The betting line */
  &::after {
    border: 0.1em solid #ffffff1c;
    border-radius: inherit;
    content: '';
    inset: 13% 6.5%;
    position: absolute;
  }

  ${TALL} {
    border-radius: 27cqw;
    inset: 6.5% 3.6% 10% 3.6%;

    &::after {
      inset: 7.5% 9%;
    }
  }
`;

export const Center = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 0.75em;
  left: 50%;
  position: absolute;
  top: 46.5%;
  transform: translate(-50%, -50%);
  width: max-content;

  ${TALL} {
    top: 47%;
  }
`;

export const Pot = styled.div`
  align-items: center;
  background: #03231bcc;
  border: 1px solid #ffffff1f;
  border-radius: 99px;
  box-shadow: inset 0 1px 0 #ffffff14;
  color: #fff;
  display: flex;
  font-size: 1.08em;
  font-weight: 750;
  gap: 0.5em;
  letter-spacing: 0.01em;
  line-height: 1;
  padding: 0.42em 0.95em 0.42em 0.6em;

  svg {
    width: 1.55em;
  }

  small {
    color: ${room.mint};
    font-size: 0.72em;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }
`;

export const Street = styled.div`
  color: #d9f3e8cc;
  font-size: 0.74em;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
`;

export const Community = styled.div`
  --card: clamp(38px, 7cqw, 84px);
  display: flex;
  gap: clamp(4px, 0.85cqw, 10px);

  ${TALL} {
    --card: min(16.4cqw, 66px);
    gap: 1.5cqw;
  }
`;

export const Slot = styled.div`
  aspect-ratio: 5 / 7;
  background: #052f2440;
  border: 1px dashed #ffffff33;
  border-radius: calc(var(--card) * 0.085);
  flex: none;
  width: var(--card);
`;

export const Card = styled.div<{$dim: boolean; $lit: boolean}>`
  aspect-ratio: 5 / 7;
  border-radius: calc(var(--card) * 0.085);
  container: playing-card / inline-size;
  filter: ${({$dim}) => ($dim ? 'brightness(0.5) saturate(0.6)' : 'none')};
  flex: none;
  perspective: 900px;
  position: relative;
  transform: ${({$lit}) => ($lit ? 'translateY(-11%)' : 'none')};
  transition:
    transform 320ms cubic-bezier(0.3, 0.8, 0.3, 1.2),
    filter 320ms;
  width: var(--card);

  /* A ring on the cards that make the winning hand */
  &::after {
    border-radius: inherit;
    box-shadow:
      0 0 0 calc(var(--card) * 0.045) ${room.green},
      0 0 calc(var(--card) * 0.4) #3ddc97b3;
    content: '';
    inset: 0;
    opacity: ${({$lit}) => ($lit ? 1 : 0)};
    pointer-events: none;
    position: absolute;
    transition: opacity 320ms;
  }

  &[data-landing] {
    animation: ${land} 300ms cubic-bezier(0.2, 0.8, 0.3, 1) backwards;
    animation-delay: var(--delay, 0ms);
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

export const Flipper = styled.div<{$faceUp: boolean}>`
  border-radius: inherit;
  box-shadow:
    0 1px 0 #cfc9b9,
    0 2px 0 #a9a392,
    0 calc(var(--card) * 0.07) calc(var(--card) * 0.16) #00140cb3;
  height: 100%;
  position: relative;
  transform: rotateY(${({$faceUp}) => ($faceUp ? 0 : 180)}deg);
  transform-style: preserve-3d;
  transition: transform 420ms cubic-bezier(0.3, 0.7, 0.25, 1);
  width: 100%;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const side = css`
  backface-visibility: hidden;
  border-radius: inherit;
  inset: 0;
  overflow: hidden;
  position: absolute;
`;

export const Front = styled.div`
  ${side};
  background: linear-gradient(150deg, #fff, ${room.cardFace} 55%, #ece7da);

  svg {
    display: block;
    height: 100%;
    width: 100%;

    @container playing-card (max-width: 58px) {
      display: none;
    }
  }
`;

export const Back = styled.div`
  ${side};
  background:
    radial-gradient(circle, ${room.cardFace} 0 7%, transparent 8%),
    radial-gradient(circle, ${room.cardBackDeep} 0 17%, transparent 18%),
    radial-gradient(circle, ${room.cardFace} 0 20%, transparent 21%),
    repeating-linear-gradient(
      45deg,
      #ffffff2e 0 calc(var(--card) * 0.025),
      transparent calc(var(--card) * 0.025) calc(var(--card) * 0.11)
    ),
    repeating-linear-gradient(
      -45deg,
      #ffffff2e 0 calc(var(--card) * 0.025),
      transparent calc(var(--card) * 0.025) calc(var(--card) * 0.11)
    ),
    linear-gradient(155deg, #3559c0, ${room.cardBack} 45%, ${room.cardBackDeep});
  border: calc(var(--card) * 0.06) solid ${room.cardFace};
  transform: rotateY(180deg);
`;

export const CompactIndex = styled.span<{$red: boolean}>`
  align-items: center;
  color: ${({$red}) => ($red ? '#c8242f' : '#141c2b')};
  display: none;
  flex-direction: column;
  font:
    bold 50cqw / 1 Georgia,
    'Times New Roman',
    serif;
  height: 100%;
  justify-content: center;

  span {
    font-size: 54cqw;
    font-weight: 400;
    line-height: 0.95;
  }

  @container playing-card (max-width: 58px) {
    display: flex;
  }
`;

/* Seats */

export const Seat = styled.div<{$acting: boolean; $faded: boolean; $hero: boolean; $winner: boolean}>`
  ${at};
  ${toPot};
  --plate: ${({$hero}) => ($hero ? '11.6em' : '10.4em')};
  width: var(--plate);
  z-index: ${({$acting, $winner}) => ($acting || $winner ? 3 : 2)};

  ${TALL} {
    --plate: ${({$hero}) => ($hero ? '9.4em' : '7.5em')};
  }

  ${({$hero}) =>
    $hero &&
    css`
      align-items: flex-end;
      display: flex;
      gap: 0.75em;
      width: max-content;
    `}
`;

export const Plate = styled.div<{$acting: boolean; $faded: boolean; $hero: boolean; $winner: boolean}>`
  align-items: center;
  background: linear-gradient(#17343c, #0c2026);
  border: 1px solid ${({$hero}) => ($hero ? '#7fb5b0' : '#3d6168')};
  border-radius: 99px;
  box-shadow: 0 0.45em 1em #00100c80;
  display: flex;
  gap: 0.55em;
  min-width: 0;
  opacity: ${({$faded}) => ($faded ? 0.62 : 1)};
  padding: 0.28em 0.95em 0.28em 0.28em;
  position: relative;
  transition:
    opacity 250ms,
    border-color 200ms;
  width: var(--plate);

  ${({$acting}) =>
    $acting &&
    css`
      animation: ${pulse} 1.5s ease-in-out infinite;
      border-color: #fff;
      box-shadow:
        0 0 0 0.14em #ffffffd9,
        0 0 1em 0.1em #ffffff33;
    `}

  ${({$winner}) =>
    $winner &&
    css`
      animation: ${glow} 1.4s ease-in-out 3;
      border-color: ${room.green};
      box-shadow:
        0 0 0 0.14em ${room.green},
        0 0 1.2em 0.15em #3ddc9766;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  ${TALL} {
    gap: 0.4em;
    padding: 0.22em 0.6em 0.22em 0.22em;
  }
`;

export const Face = styled.div`
  flex: none;
  height: 2.7em;
  position: relative;
  width: 2.7em;

  ${TALL} {
    height: 2.25em;
    width: 2.25em;
  }
`;

export const Ring = styled.svg`
  inset: -0.28em;
  pointer-events: none;
  position: absolute;
  transform: rotate(-90deg);

  circle {
    fill: none;
    stroke-linecap: round;
    stroke-width: 6;
    transition:
      stroke-dashoffset 250ms linear,
      stroke 300ms;
  }
`;

export const Clock = styled.span<{$urgent: boolean}>`
  background: ${({$urgent}) => ($urgent ? room.red : '#0c2026')};
  border: 1px solid ${({$urgent}) => ($urgent ? '#ffb3b6' : '#5b8188')};
  border-radius: 99px;
  bottom: -0.45em;
  color: #fff;
  font-size: 0.68em;
  font-weight: 800;
  left: 50%;
  line-height: 1;
  padding: 0.2em 0.42em;
  position: absolute;
  transform: translateX(-50%);
  white-space: nowrap;
`;

export const Who = styled.div`
  display: grid;
  line-height: 1.2;
  min-width: 0;

  strong {
    font-size: 0.95em;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    align-items: center;
    color: #d5ede6;
    display: flex;
    font-size: 0.93em;
    font-weight: 650;
    gap: 0.3em;
  }

  svg {
    flex: none;
    width: 1em;
  }
`;

export const Dealer = styled.span`
  background: radial-gradient(circle at 35% 30%, #fff, #d9d5c7);
  border: 1px solid #8f8a78;
  border-radius: 50%;
  box-shadow: 0 0.12em 0.3em #000a;
  color: #1b1d22;
  font:
    800 0.72em/1.55em Arial,
    sans-serif;
  height: 1.7em;
  position: absolute;
  right: -0.5em;
  text-align: center;
  top: -0.6em;
  width: 1.7em;
  z-index: 2;
`;

export const Hole = styled.div<{$folded: boolean; $hero: boolean; $shown: boolean}>`
  --card: ${({$shown}) => ($shown ? '3.5em' : '2.45em')};
  bottom: calc(100% - 0.85em);
  display: flex;
  justify-content: center;
  left: 0;
  opacity: ${({$folded}) => ($folded ? 0 : 1)};
  position: absolute;
  right: 0;
  transition: opacity 300ms;
  z-index: -1;

  > * {
    transition:
      width 300ms,
      transform 320ms cubic-bezier(0.3, 0.8, 0.3, 1.2),
      filter 320ms;
  }

  > :first-child {
    margin-right: ${({$shown}) => ($shown ? '0.2em' : '-0.75em')};
    rotate: ${({$shown}) => ($shown ? '0deg' : '-8deg')};
  }

  > :last-child {
    rotate: ${({$shown}) => ($shown ? '0deg' : '8deg')};
  }

  ${TALL} {
    --card: ${({$shown}) => ($shown ? '3em' : '2.2em')};
  }

  ${({$hero, $folded}) =>
    $hero &&
    css`
      --card: clamp(48px, 7.4cqw, 88px);
      bottom: auto;
      gap: 0.35em;
      left: auto;
      opacity: ${$folded ? 0.45 : 1};
      position: relative;
      right: auto;
      z-index: 0;

      > :first-child {
        margin-right: 0;
        rotate: -4deg;
      }

      > :last-child {
        rotate: 4deg;
      }

      ${TALL} {
        --card: min(17cqw, 68px);
      }
    `}

  &[data-dealt] > * {
    animation: ${dealIn} 420ms cubic-bezier(0.2, 0.75, 0.25, 1) backwards;
    animation-delay: var(--deal, 0ms);

    &:last-child {
      animation-delay: calc(var(--deal, 0ms) + var(--round, 300ms));
    }

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  }
`;

export const HeroCards = styled.div`
  display: grid;
  justify-items: center;
  position: relative;
`;

export const Mine = styled.div`
  display: grid;
  gap: 0.45em;
  justify-items: start;
  padding-bottom: 0.35em;
  position: relative;
`;

export const Strength = styled.div`
  background: #031d17f2;
  border: 1px solid #ffffff4d;
  border-radius: 99px;
  bottom: -0.5em;
  box-shadow: 0 0.2em 0.6em #0008;
  color: #fff;
  font-size: 0.86em;
  font-weight: 700;
  line-height: 1;
  max-width: 17em;
  overflow: hidden;
  padding: 0.38em 0.75em;
  position: absolute;
  text-overflow: ellipsis;
  white-space: nowrap;
  z-index: 2;
`;

type Tone = 'call' | 'fold' | 'muted' | 'raise' | 'risk' | 'win';

const tones: Record<Tone, ReturnType<typeof css>> = {
  call: css`
    background: #0f5a43;
    border-color: #48c193;
    color: #e9fff6;
  `,
  fold: css`
    background: #1d2a30;
    border-color: #4a5c63;
    color: #b7c6c8;
  `,
  muted: css`
    background: #0e2329e6;
    border-color: #3d5960;
    color: #d6e6e4;
  `,
  raise: css`
    background: #1c4f96;
    border-color: #79b4ff;
    color: #eef6ff;
  `,
  risk: css`
    background: ${room.redDeep};
    border-color: #ff9ea3;
    color: #fff;
  `,
  win: css`
    background: ${room.green};
    border-color: #c4ffe5;
    color: ${room.ink};
  `,
};

export const Tag = styled.div<{$hero?: boolean; $tone: Tone}>`
  ${({$tone}) => tones[$tone]};
  animation: ${pop} 220ms cubic-bezier(0.3, 0.8, 0.3, 1.3) backwards;
  border: 1px solid;
  border-radius: 99px;
  font-size: 0.84em;
  font-weight: 750;
  left: 50%;
  line-height: 1;
  max-width: 13.5em;
  overflow: hidden;
  padding: 0.36em 0.7em;
  position: absolute;
  text-overflow: ellipsis;
  top: calc(100% + 0.42em);
  translate: -50% 0;
  white-space: nowrap;

  ${({$hero}) =>
    $hero &&
    css`
      left: auto;
      position: static;
      translate: none;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Dots = styled.span`
  display: inline-flex;
  gap: 0.22em;
  padding: 0.12em 0.1em;

  i {
    animation: ${blink} 1.1s infinite;
    background: currentColor;
    border-radius: 50%;
    height: 0.36em;
    width: 0.36em;

    &:nth-child(2) {
      animation-delay: 0.16s;
    }

    &:nth-child(3) {
      animation-delay: 0.32s;
    }
  }
`;

/* Chips on the felt */

export const Bet = styled.div`
  ${at};
  ${toPot};
  align-items: center;
  animation: ${drop} 260ms cubic-bezier(0.3, 0.8, 0.3, 1.1) backwards;
  background: #03231bb8;
  border-radius: 99px;
  color: #fff;
  display: flex;
  font-size: 0.95em;
  font-weight: 750;
  gap: 0.35em;
  line-height: 1;
  padding: 0.22em 0.6em 0.22em 0.3em;
  white-space: nowrap;
  z-index: 1;

  svg {
    width: 1.45em;
  }

  &[data-leaving] {
    animation: ${gather} 460ms cubic-bezier(0.5, 0, 0.7, 0.4) forwards;
  }

  &[data-paying] {
    animation: ${pay} 900ms cubic-bezier(0.25, 0.7, 0.3, 1) forwards;
    background: none;
    padding: 0;
    z-index: 4;

    svg {
      width: 2em;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    &[data-leaving],
    &[data-paying] {
      display: none;
    }
  }
`;

export const Result = styled.div`
  animation: ${rise} 320ms cubic-bezier(0.2, 0.8, 0.3, 1) backwards;
  background: #021a14f2;
  border: 1px solid ${room.green};
  border-radius: 1em;
  box-shadow: 0 0.6em 1.6em #0009;
  display: grid;
  gap: 0.3em;
  left: 50%;
  max-width: 92%;
  padding: 0.6em 1.1em;
  position: absolute;
  text-align: center;
  top: 67.5%;
  transform: translate(-50%, -50%);
  width: max-content;
  z-index: 5;

  ${TALL} {
    top: 71%;
  }

  div {
    font-size: 0.98em;
    line-height: 1.3;
  }

  strong {
    color: ${room.green};
    font-weight: 800;
  }

  span {
    color: #d5ede6;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* The player's controls, under the table */

// The dock keeps the room its tallest contents need, so the table never moves when the buttons come and go
export const Dock = styled.div`
  align-content: start;
  display: grid;
  gap: 10px;
  margin: 6px auto 0;
  max-width: 720px;
  min-height: 156px;
  width: 100%;

  ${TALL} {
    margin-top: 10px;
    min-height: 203px;
  }
`;

export const Status = styled.div`
  align-items: center;
  color: #d6e6e4;
  display: flex;
  flex-wrap: wrap;
  font-size: 15px;
  gap: 8px 14px;
  justify-content: center;
  line-height: 1.4;
  min-height: 26px;
  overflow-wrap: anywhere;
  text-align: center;

  strong {
    color: #fff;
    font-weight: 700;
  }
`;

export const Controls = styled.fieldset`
  border: 0;
  display: grid;
  gap: 10px;
  margin: 0;
  min-width: 0;
  padding: 0;
  position: relative;

  &:disabled {
    opacity: 0.6;
  }
`;

export const Sizing = styled.div`
  align-items: center;
  background: #0c2026;
  border: 1px solid ${room.line};
  border-radius: 14px;
  display: grid;
  gap: 8px 10px;
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding: 8px 10px;

  input[type='range'] {
    accent-color: ${room.blue};
    cursor: pointer;
    height: 32px;
    margin: 0;
    min-width: 0;
    width: 100%;
  }

  ${TALL} {
    grid-template-columns: auto minmax(0, 1fr);
  }
`;

export const Amount = styled.div`
  align-items: center;
  display: flex;
  gap: 6px;

  label {
    color: ${room.mist};
    font-size: 13px;
    font-weight: 650;
    white-space: nowrap;
  }

  input {
    background: #041419;
    border: 1px solid #55767a;
    border-radius: 9px;
    color: #fff;
    font: inherit;
    font-size: 16px;
    font-weight: 700;
    height: 38px;
    padding: 0 4px;
    text-align: center;
    width: 76px;

    &[aria-invalid='true'] {
      border-color: ${room.red};
    }
  }

  button {
    background: ${room.slate};
    border: 1px solid #4f747b;
    border-radius: 9px;
    color: #fff;
    font: inherit;
    font-size: 18px;
    font-weight: 700;
    height: 38px;
    line-height: 1;
    width: 36px;

    &:enabled:hover {
      background: #2f5660;
    }
  }
`;

export const Presets = styled.div`
  display: flex;
  gap: 4px;

  button {
    background: #ffffff0d;
    border: 1px solid #44666d;
    border-radius: 9px;
    color: #e3f5f1;
    flex: 1;
    font: inherit;
    font-size: 13px;
    font-weight: 650;
    min-height: 38px;
    padding: 4px 10px;
    white-space: nowrap;

    &:enabled:not([aria-pressed='true']):hover {
      background: #ffffff1f;
    }

    &[aria-pressed='true'] {
      background: #1c4f96;
      border-color: #79b4ff;
      color: #fff;
    }
  }

  ${TALL} {
    grid-column: 1 / -1;

    button {
      padding-inline: 4px;
    }
  }
`;

// Floats over the status line, so the buttons below never move when it appears
export const Hint = styled.div`
  background: #3a2327;
  border: 1px solid #b0666e;
  border-radius: 99px;
  bottom: calc(100% + 6px);
  color: #ffe4e1;
  font-size: 13px;
  left: 50%;
  line-height: 1.3;
  max-width: 100%;
  padding: 5px 12px;
  position: absolute;
  text-align: center;
  transform: translateX(-50%);
  width: max-content;
  z-index: 2;
`;

export const Moves = styled.div`
  display: grid;
  gap: 10px;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;

  ${TALL} {
    gap: 8px;

    button {
      font-size: 15px;
      padding-inline: 4px;
    }
  }
`;

const moves = {
  call: css`
    background: linear-gradient(#45e2a0, #23b877);
    border-color: #a6f5d3;
    color: ${room.ink};
  `,
  fold: css`
    background: linear-gradient(#2d4950, #203940);
    border-color: #55767d;
    color: #e6f1f0;
  `,
  raise: css`
    background: linear-gradient(#5aa9ff, #2f77e0);
    border-color: #b5d6ff;
    color: #04162e;
  `,
  risk: css`
    background: linear-gradient(#f4717a, #d43d4a);
    border-color: #ffc2c6;
    color: #2a0408;
  `,
};

export const Move = styled.button<{$tone: keyof typeof moves}>`
  ${({$tone}) => moves[$tone]};
  border: 1px solid;
  border-radius: 14px;
  box-shadow:
    0 3px 0 #0006,
    inset 0 1px 0 #ffffff59;
  font: inherit;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.15;
  min-height: 54px;
  padding: 8px 10px;
  position: relative;
  transition:
    transform 80ms,
    filter 120ms;

  &:enabled:hover {
    filter: brightness(1.08);
  }

  &:enabled:active {
    box-shadow: 0 1px 0 #0006;
    transform: translateY(2px);
  }

  &:disabled {
    filter: saturate(0.4) brightness(0.75);
  }

  /* The key that does the same thing, for players with a keyboard */
  &[data-key]::after {
    border: 1px solid currentColor;
    border-radius: 5px;
    content: attr(data-key);
    font-size: 10.5px;
    font-weight: 700;
    line-height: 1;
    opacity: 0.55;
    padding: 2px 4px;
    position: absolute;
    right: 8px;
    top: 7px;
  }

  @media (hover: none) {
    &[data-key]::after {
      display: none;
    }
  }
`;

export const Quiet = styled.button`
  background: transparent;
  border: 1px solid #44666d;
  border-radius: 99px;
  color: #d6e6e4;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  min-height: 32px;
  padding: 4px 12px;

  &:enabled:hover {
    background: #ffffff14;
    color: #fff;
  }
`;

export const Outcome = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 18px;
  justify-content: center;

  &:empty {
    display: none;
  }

  > button {
    flex: none;
    min-width: 190px;
  }
`;

export const History = styled.details`
  border-top: 1px solid ${room.line};
  color: #c9dcda;
  font-size: 14px;
  margin: 18px auto 0;
  max-width: 720px;
  padding-top: 12px;

  summary {
    color: ${room.mint};
    cursor: pointer;
    font-weight: 650;
    width: max-content;
  }

  ol {
    display: grid;
    gap: 4px;
    line-height: 1.45;
    list-style: none;
    margin: 10px 0 0;
    max-height: 220px;
    overflow-y: auto;
    padding: 0;
  }

  li[data-street] {
    color: #fff;
    font-weight: 650;
    margin-top: 4px;
  }
`;
