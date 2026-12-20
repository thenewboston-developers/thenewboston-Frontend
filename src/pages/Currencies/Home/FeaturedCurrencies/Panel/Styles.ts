import styled, {css, keyframes} from 'styled-components';

import {fonts, radii} from 'styles';

import {NARROW, ROTATION_SECONDS} from '../utils';

export type CoinPlacement = 'badge' | 'medallion';

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const MOVE = `0.7s ${EASE}`;
const MUTED = 'rgb(255 255 255 / 76%)';
const QUIET = 'rgb(255 255 255 / 62%)';

const countdown = keyframes`
  from {
    stroke-dashoffset: 100;
  }

  to {
    stroke-dashoffset: 0;
  }
`;

const float = keyframes`
  50% {
    transform: translateY(-8px);
  }
`;

const spin = keyframes`
  to {
    transform: rotate(360deg);
  }
`;

const actionMixin = css`
  align-items: center;
  border: 1px solid rgb(255 255 255 / 32%);
  border-radius: ${radii.medium};
  color: #ffffff;
  display: inline-flex;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  justify-content: center;
  min-height: 46px;
  padding: 12px 20px;
  text-decoration: none;
  transition:
    background 0.15s ease,
    filter 0.15s ease;

  &:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 4px;
  }

  &:hover {
    background: rgb(255 255 255 / 10%);
    text-decoration: none;
  }
`;

export const Action = styled.span<{$isPrimary: boolean}>`
  ${actionMixin};

  ${({$isPrimary}) =>
    $isPrimary &&
    css`
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-ink);

      &:hover {
        background: var(--accent);
        filter: brightness(1.08);
      }
    `}
`;

export const Actions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 24px;

  ${NARROW} {
    gap: 10px;
    margin-top: 20px;

    > * {
      flex: 1 1 auto;
      padding: 12px 14px;
    }

    /* The words alone fit side by side on a phone */
    svg {
      display: none;
    }
  }
`;

// The artwork of a currency that has some. The subject of the panorama stands on the right, where it stays in view
// while the panel is a strip
export const Art = styled.div<{$narrow: string; $wide: string}>`
  background: url(${({$wide}) => $wide}) 80% center / cover no-repeat;
  inset: 0;
  position: absolute;

  /* The square artwork fills the top of a phone. On a wider panel it keeps to the right, where its edge fades out */
  ${NARROW} {
    background: url(${({$narrow}) => $narrow}) right top / var(--art) auto no-repeat;
    mask-image: linear-gradient(90deg, transparent calc(100% - var(--art)), #000000 calc((100% - var(--art)) * 1.3));
  }
`;

/*
 * The logo of the currency. It marks the strip while the panel waits and moves to its place when the panel opens:
 * next to the first line of a panel with artwork, or to the middle of the scene as the medallion of a panel without.
 */
export const Coin = styled.div<{$isActive: boolean; $placement: CoinPlacement}>`
  height: 46px;
  left: 50%;
  pointer-events: none;
  position: absolute;
  top: 26px;
  transform: translateX(-50%);
  transition:
    height ${MOVE},
    left ${MOVE},
    top ${MOVE},
    transform ${MOVE},
    width ${MOVE};
  width: 46px;
  z-index: 2;

  ${({$isActive, $placement}) =>
    $isActive &&
    ($placement === 'medallion'
      ? css`
          height: clamp(140px, 18cqw, 200px);
          left: calc(var(--open) * 0.75);
          top: 50%;
          transform: translate(-50%, -50%);
          width: clamp(140px, 18cqw, 200px);
        `
      : css`
          height: 36px;
          left: 40px;
          top: 36px;
          transform: none;
          width: 36px;
        `)}

  ${NARROW} {
    transition: none;

    ${({$placement}) =>
      $placement === 'medallion'
        ? css`
            height: 132px;
            left: 50%;
            top: 82px;
            transform: translateX(-50%);
            width: 132px;
          `
        : css`
            height: 36px;
            left: 24px;
            top: 24px;
            transform: none;
            width: 36px;
          `}
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const CoinFace = styled.div<{$isMedallion: boolean}>`
  border-radius: 50%;
  box-shadow:
    0 0 0 1px rgb(255 255 255 / 24%),
    0 6px 18px rgb(0 0 0 / 40%);
  height: 100%;
  transition: box-shadow ${MOVE};
  width: 100%;

  img {
    background: #ffffff;
    border-radius: 50%;
    display: block;
    height: 100%;
    object-fit: cover;
    width: 100%;
  }

  ${({$isMedallion}) =>
    $isMedallion &&
    css`
      animation: ${float} 7s ease-in-out infinite;
      box-shadow:
        0 0 0 1px rgb(255 255 255 / 30%),
        0 0 0 9px rgb(255 255 255 / 7%),
        0 32px 70px rgb(0 0 0 / 55%),
        0 0 110px color-mix(in srgb, var(--accent) 42%, transparent);
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

/*
 * Everything a panel says. It is as wide as an open panel from the start, so nothing in it moves or wraps while the
 * panel opens and closes around it. The first line of a panel with artwork has the logo next to it, which is why it
 * starts at the top.
 */
export const Content = styled.div<{$isActive: boolean; $placement: CoinPlacement}>`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  justify-content: ${({$placement}) => ($placement === 'badge' ? 'flex-start' : 'center')};
  opacity: 0;
  outline: none;
  padding: 36px 40px;
  position: relative;
  transition:
    opacity 0.2s ease,
    visibility 0s linear 0.2s;
  visibility: hidden;
  width: var(--open);
  z-index: 1;

  ${({$isActive}) =>
    $isActive &&
    css`
      opacity: 1;
      transition:
        opacity 0.45s ease 0.18s,
        visibility 0s;
      visibility: visible;
    `}

  ${NARROW} {
    justify-content: flex-start;
    padding: 24px;
    transition: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Copy = styled.div<{$isActive: boolean}>`
  max-width: min(max(56%, 380px), 500px);
  min-width: 0;

  /* The lines arrive one after the other once the panel has made room for them */
  > * {
    opacity: 0;
    transform: translateY(12px);
    transition:
      opacity 0.15s ease,
      transform 0.15s ease;
  }

  ${({$isActive}) =>
    $isActive &&
    css`
      > * {
        opacity: 1;
        transform: none;
        transition:
          opacity 0.5s ease,
          transform 0.7s ${EASE};
      }

      > :nth-child(1) {
        transition-delay: 0.16s;
      }

      > :nth-child(2) {
        transition-delay: 0.22s;
      }

      > :nth-child(3) {
        transition-delay: 0.28s;
      }

      > :nth-child(4) {
        transition-delay: 0.34s;
      }

      > :nth-child(5) {
        transition-delay: 0.4s;
      }

      > :nth-child(6) {
        transition-delay: 0.46s;
      }
    `}

  /* The first line stays at the top and the rest at the bottom, whatever the tallest panel makes of the height */
  ${NARROW} {
    display: flex;
    flex: 1;
    flex-direction: column;
    max-width: none;
  }

  @media (prefers-reduced-motion: reduce) {
    > * {
      transition: none;
    }
  }
`;

export const Count = styled.span`
  color: ${MUTED};
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: 0.06em;
`;

// Three lines are the most a panel has room for, whatever the owner of the currency wrote
export const Description = styled.p`
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  color: ${MUTED};
  display: -webkit-box;
  font-size: 16px;
  line-height: 1.6;
  margin: 16px 0 0;
  max-width: 420px;
  overflow: hidden;
  overflow-wrap: anywhere;

  ${NARROW} {
    font-size: 15px;
    margin-top: 12px;
    max-width: none;
  }
`;

// The first line. A panel with artwork keeps room in front of it for the logo
export const Eyebrow = styled.p<{$hasBadge: boolean}>`
  align-items: center;
  color: ${MUTED};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  gap: 0 12px;
  letter-spacing: 0.08em;
  line-height: 1.5;
  margin: 0 0 22px;
  min-height: 36px;
  padding-left: ${({$hasBadge}) => ($hasBadge ? '48px' : 0)};
  text-transform: uppercase;

  i {
    font-style: normal;
  }

  strong {
    color: var(--accent);
    font-weight: inherit;
  }

  ${NARROW} {
    /* Stays clear of the button in the corner, with the owner on a line of their own */
    align-items: flex-start;
    flex-direction: column;
    flex-shrink: 0;
    justify-content: center;
    margin-bottom: 0;
    padding-right: 84px;
    text-shadow: 0 1px 10px var(--base);

    /* "Featured currency" is one word shorter where every bit of room counts */
    i {
      display: none;
    }
  }
`;

// The panel while it waits as a strip: all of it is a button that opens it
export const Face = styled.button<{$isActive: boolean}>`
  align-items: center;
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--accent) 30%, transparent), transparent 62%), rgb(0 0 0 / 22%);
  border: none;
  border-radius: inherit;
  color: #ffffff;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  font-family: ${fonts.family.default};
  gap: 14px;
  inset: 0;
  outline: none;
  padding: 92px 0 20px;
  position: absolute;
  transition:
    background 0.2s ease,
    opacity 0.35s ease 0.2s,
    visibility 0s;
  width: 100%;
  z-index: 1;

  &:focus-visible {
    box-shadow: inset 0 0 0 2px var(--accent);
  }

  &:hover {
    background:
      linear-gradient(180deg, color-mix(in srgb, var(--accent) 42%, transparent), transparent 70%), rgb(0 0 0 / 10%);
  }

  ${({$isActive}) =>
    $isActive &&
    css`
      opacity: 0;
      pointer-events: none;
      transition:
        opacity 0.2s ease,
        visibility 0s linear 0.2s;
      visibility: hidden;
    `}

  ${NARROW} {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const FaceIcon = styled.span`
  align-items: center;
  border: 1px solid rgb(255 255 255 / 34%);
  border-radius: 50%;
  display: flex;
  flex-shrink: 0;
  height: 36px;
  justify-content: center;
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease;
  width: 36px;

  ${Face}:hover & {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }
`;

export const FacePrice = styled.span`
  color: #ffffff;
  text-shadow: 0 1px 8px rgb(0 0 0 / 80%);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  white-space: nowrap;
`;

export const FaceTicker = styled.span`
  flex: 1;
  text-shadow: 0 1px 12px rgb(0 0 0 / 70%);
  font-size: 22px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: 0.14em;
  min-height: 0;
  writing-mode: vertical-rl;
`;

// The glow behind the medallion, and a shade on the side of the words that keeps them readable on any logo
export const Halo = styled.div`
  background:
    radial-gradient(circle at 75% 50%, color-mix(in srgb, var(--accent) 36%, transparent), transparent 44%),
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--base) 94%, transparent),
      color-mix(in srgb, var(--base) 62%, transparent) 46%,
      transparent 78%
    );
  height: 100%;
  left: 0;
  position: absolute;
  top: 0;
  width: var(--open);

  ${NARROW} {
    background:
      radial-gradient(circle at 50% 148px, color-mix(in srgb, var(--accent) 36%, transparent), transparent 230px),
      linear-gradient(180deg, transparent 170px, color-mix(in srgb, var(--base) 92%, transparent) 310px);
  }
`;

export const Note = styled.p`
  color: ${MUTED};
  font-size: 13px;
  line-height: 1.6;
  margin: 16px 0 0;
`;

export const Owner = styled.span`
  align-items: center;
  display: inline-flex;
  gap: 6px;
  letter-spacing: 0;
  text-transform: none;

  a {
    border-radius: 4px;
    color: #ffffff;
    font-weight: ${fonts.weight.semiBold};

    &:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
  }
`;

/*
 * One featured currency. --accent, --accent-ink and --base are set on it, --play tells its animations whether they
 * are in view.
 */
export const Panel = styled.article<{$isActive: boolean}>`
  --play: ${({$isActive}) => ($isActive ? 'running' : 'paused')};
  background: #06090c;
  background: var(--base);
  border-radius: 24px;
  display: flex;
  flex: 0 0 var(--strip);
  isolation: isolate;
  min-width: 0;
  overflow: hidden;
  position: relative;
  transition:
    flex-basis 0.3s ease,
    flex-grow ${MOVE};

  ${({$isActive}) =>
    $isActive
      ? css`
          flex-grow: 1;
        `
      : css`
          @media (hover: hover) {
            &:hover {
              flex-basis: calc(var(--strip) + 14px);
            }
          }
        `}

  ${NARROW} {
    --art: min(100cqw, 440px);
    border-radius: 20px;
    grid-area: 1 / 1;
    opacity: ${({$isActive}) => ($isActive ? 1 : 0)};
    transition:
      opacity 0.5s ease,
      visibility 0s linear ${({$isActive}) => ($isActive ? '0s' : '0.5s')};
    visibility: ${({$isActive}) => ($isActive ? 'visible' : 'hidden')};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// The rings around the medallion. They are as large as the scene is tall and centered on the medallion
export const Rings = styled.div`
  aspect-ratio: 1;
  height: 140%;
  left: calc(var(--open) * 0.75);
  mask-image: radial-gradient(circle closest-side, #000000 42%, transparent 100%);
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);

  ${NARROW} {
    height: 470px;
    left: 50%;
    top: 148px;
  }
`;

export const Ring = styled.div<{$duration?: number}>`
  border: 1px solid rgb(255 255 255 / 13%);
  border-radius: 50%;
  position: absolute;

  ${({$duration}) =>
    $duration &&
    css`
      animation: ${spin} ${Math.abs($duration)}s linear infinite ${$duration < 0 ? 'reverse' : 'normal'};
      animation-play-state: var(--play);

      &::after {
        background: var(--accent);
        border-radius: 50%;
        box-shadow: 0 0 14px 2px var(--accent);
        content: '';
        height: 7px;
        left: 50%;
        margin: -4px 0 0 -4px;
        position: absolute;
        top: 0;
        width: 7px;
      }
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Where the slideshow is paused and started, in the corner of the panel on show
export const Rotation = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  position: absolute;
  right: 22px;
  top: 22px;

  ${NARROW} {
    right: 16px;
    top: 16px;
  }
`;

export const RotationButton = styled.button`
  align-items: center;
  backdrop-filter: blur(8px);
  background: rgb(0 0 0 / 34%);
  border: none;
  border-radius: 50%;
  color: #ffffff;
  cursor: pointer;
  display: flex;
  height: 40px;
  justify-content: center;
  outline: none;
  padding: 0;
  position: relative;
  transition: background 0.15s ease;
  width: 40px;

  &:focus-visible {
    box-shadow: 0 0 0 2px var(--accent);
  }

  &:hover {
    background: rgb(0 0 0 / 55%);
  }
`;

// The ring around the button fills up until the next currency takes over. When it is full, it says so (see Panel)
export const RotationProgress = styled.circle<{$isOnHold: boolean}>`
  animation: ${countdown} ${ROTATION_SECONDS}s linear forwards;
  animation-play-state: ${({$isOnHold}) => ($isOnHold ? 'paused' : 'running')};
  fill: none;
  stroke: var(--accent);
  stroke-dasharray: 100;
  stroke-linecap: round;
  stroke-width: 2.5;
`;

export const RotationRing = styled.svg`
  inset: 0;
  pointer-events: none;
  position: absolute;
  transform: rotate(-90deg);

  circle:first-child {
    fill: none;
    stroke: rgb(255 255 255 / 24%);
    stroke-width: 2.5;
  }
`;

export const Scene = styled.div`
  inset: 0;
  pointer-events: none;
  position: absolute;
  z-index: -1;
`;

// Keeps the words readable in front of the artwork. It leaves with the words, so the strip shows the artwork as it is
export const Shade = styled.div<{$isActive: boolean}>`
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--base) 80%, transparent),
    color-mix(in srgb, var(--base) 26%, transparent) 48%,
    transparent 70%
  );
  height: 100%;
  left: 0;
  opacity: ${({$isActive}) => ($isActive ? 1 : 0)};
  position: absolute;
  top: 0;
  transition: opacity 0.5s ease;
  width: var(--open);

  ${NARROW} {
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--base) 82%, transparent),
      transparent 110px,
      transparent calc(var(--art) * 0.44),
      var(--base) calc(var(--art) * 0.93)
    );
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Stat = styled.div`
  border-left: 1px solid rgb(255 255 255 / 16%);
  min-width: 0;
  padding: 0 20px;

  &:first-child {
    border-left: none;
    padding-left: 0;
  }

  dd {
    color: #ffffff;
    font-size: 18px;
    font-variant-numeric: tabular-nums;
    font-weight: ${fonts.weight.bold};
    letter-spacing: -0.02em;
    line-height: 1.3;
    margin: 2px 0 0;
    white-space: nowrap;
  }

  dt {
    color: ${QUIET};
    font-size: 11px;
    font-weight: ${fonts.weight.semiBold};
    letter-spacing: 0.08em;
    line-height: 1.4;
    text-transform: uppercase;
  }

  small {
    color: ${QUIET};
    font-size: 12px;
    font-weight: ${fonts.weight.semiBold};
    letter-spacing: 0;
  }

  ${NARROW} {
    padding: 0 16px;
  }
`;

export const Stats = styled.dl`
  display: flex;
  margin: 22px 0 0;

  ${NARROW} {
    margin-top: 18px;
  }
`;

// Short headlines are set large, longer ones a size smaller so they stay on their line
export const Title = styled.h2<{$isLong: boolean}>`
  color: #ffffff;
  font-size: ${({$isLong}) => ($isLong ? 'clamp(28px, 3.5cqw, 40px)' : 'clamp(32px, 4.4cqw, 50px)')};
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.05em;
  line-height: 1.12;
  overflow-wrap: anywhere;

  span {
    color: var(--accent);
    display: block;
  }

  ${NARROW} {
    font-size: ${({$isLong}) => ($isLong ? '28px' : '34px')};
    margin-top: 0;
  }
`;

/*
 * The colors of the logo, spread over the scene: the logo is drawn small, blurred and then enlarged, which costs a
 * fraction of blurring it at full size.
 */
export const Wash = styled.div`
  background-position: center;
  background-size: cover;
  filter: blur(9px) saturate(1.7);
  height: 12.5%;
  left: 0;
  opacity: 0.5;
  position: absolute;
  top: 0;
  transform: scale(8);
  transform-origin: 0 0;
  width: calc(var(--open) / 8);
`;

// Makes room above the words of the narrow panel for the artwork or the medallion
export const Zone = styled.div<{$placement: CoinPlacement}>`
  display: none;

  ${NARROW} {
    display: block;
    flex: 1 0 ${({$placement}) => ($placement === 'medallion' ? '178px' : 'calc(var(--art) * 0.62 - 60px)')};
  }
`;
