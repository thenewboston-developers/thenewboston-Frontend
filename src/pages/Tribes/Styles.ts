import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints, pagePadding} from 'styles';

import {
  easing,
  fadeIn,
  fadeUp,
  flicker,
  fonts,
  land,
  palette,
  pop,
  pulse,
  shadows,
  shimmer,
  spin,
  stagger,
  stripes,
  sway,
  twinkle,
} from './theme';

export type Tone = 'dark' | 'ember' | 'gold' | 'green' | 'neutral' | 'sky';

const TONES: Record<Tone, {background: string; border: string; color: string}> = {
  dark: {background: palette.pine, border: 'rgba(255, 255, 255, 0.12)', color: palette.goldBright},
  ember: {background: palette.emberWash, border: '#f3cdc2', color: palette.emberDeep},
  gold: {background: palette.goldWash, border: '#efdcae', color: palette.goldDeep},
  green: {background: '#e8f2e6', border: '#cfe2cb', color: '#2a6248'},
  neutral: {background: '#f1ede2', border: palette.line, color: palette.muted},
  sky: {background: palette.skyWash, border: '#c7e0ee', color: '#24678c'},
};

const CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23647069' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";

const controlStyle = css`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 10px;
  color: ${palette.text};
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  min-height: 42px;
  min-width: 0;
  outline: none;
  padding: 9px 12px;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
  width: 100%;

  &::placeholder {
    color: ${palette.faint};
    font-weight: 400;
  }

  &:hover:enabled {
    border-color: #cfc6ae;
  }

  &:focus-visible {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }

  &:disabled {
    background: #f6f3ea;
    color: ${palette.faint};
    cursor: not-allowed;
  }
`;

export const Actions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

export const Avatar = styled.span<{$color?: string; $size?: number}>`
  align-items: center;
  background: ${({$color}) => $color || palette.moss};
  border: 2px solid ${palette.white};
  border-radius: 50%;
  box-shadow: 0 1px 2px rgba(28, 43, 37, 0.18);
  color: ${palette.white};
  display: inline-flex;
  flex-shrink: 0;
  font-size: ${({$size = 30}) => Math.round($size * 0.42)}px;
  font-weight: 700;
  height: ${({$size = 30}) => $size}px;
  justify-content: center;
  overflow: hidden;
  text-transform: uppercase;
  width: ${({$size = 30}) => $size}px;

  img {
    display: block;
    height: 100%;
    object-fit: cover;
    width: 100%;
  }
`;

export const AvatarLink = styled(Link)`
  border-radius: 50%;
  display: inline-flex;
  flex-shrink: 0;

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Badge = styled.span<{$tone?: Tone}>`
  align-items: center;
  background: ${({$tone = 'green'}) => TONES[$tone].background};
  border: 1px solid ${({$tone = 'green'}) => TONES[$tone].border};
  border-radius: 999px;
  color: ${({$tone = 'green'}) => TONES[$tone].color};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 700;
  gap: 5px;
  letter-spacing: 0.04em;
  line-height: 1;
  padding: 6px 10px;
  white-space: nowrap;
`;

export const Banner = styled.div<{$tone?: Tone}>`
  align-items: flex-start;
  animation: ${fadeUp} 0.4s ${easing.out} both;
  background: ${({$tone = 'gold'}) => TONES[$tone].background};
  border: 1px solid ${({$tone = 'gold'}) => TONES[$tone].border};
  border-radius: 14px;
  color: ${({$tone = 'gold'}) => ($tone === 'dark' ? '#d7e6dc' : palette.text)};
  display: flex;
  font-size: 13.5px;
  gap: 12px;
  line-height: 1.6;
  padding: 14px 16px;

  > svg {
    color: ${({$tone = 'gold'}) => TONES[$tone].color};
    flex-shrink: 0;
    margin-top: 2px;
  }

  > div {
    flex: 1;
    min-width: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Button = styled.button<{
  $block?: boolean;
  $secondary?: boolean;
  $size?: 'large' | 'small';
  $variant?: 'accent' | 'danger' | 'ghost';
}>`
  align-items: center;
  background: linear-gradient(180deg, #1f5446 0%, ${palette.forest} 100%);
  border: 1px solid ${palette.forest};
  border-radius: 10px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 1px 2px rgba(13, 31, 26, 0.25);
  color: ${palette.white};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13.5px;
  font-weight: 650;
  gap: 8px;
  justify-content: center;
  letter-spacing: 0.005em;
  line-height: 1.2;
  min-height: 40px;
  padding: 9px 16px;
  position: relative;
  text-decoration: none;
  transition:
    background 0.15s ease,
    box-shadow 0.15s ease,
    filter 0.15s ease,
    transform 0.12s ease;
  width: ${({$block}) => ($block ? '100%' : 'auto')};

  ${({$secondary}) =>
    $secondary &&
    css`
      background: ${palette.white};
      border-color: ${palette.line};
      box-shadow: 0 1px 2px rgba(28, 43, 37, 0.06);
      color: ${palette.text};
    `}

  ${({$variant}) =>
    $variant === 'accent' &&
    css`
      background: linear-gradient(180deg, ${palette.goldBright} 0%, ${palette.gold} 100%);
      border-color: #c98f25;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.5),
        0 6px 18px -6px rgba(230, 170, 60, 0.7);
      color: #2b1e05;
    `}

  ${({$variant}) =>
    $variant === 'danger' &&
    css`
      background: ${palette.white};
      border-color: #f0cabf;
      box-shadow: 0 1px 2px rgba(28, 43, 37, 0.06);
      color: ${palette.emberDeep};
    `}

  ${({$variant}) =>
    $variant === 'ghost' &&
    css`
      background: transparent;
      border-color: transparent;
      box-shadow: none;
      color: ${palette.moss};
    `}

  ${({$size}) =>
    $size === 'small' &&
    css`
      border-radius: 8px;
      font-size: 12.5px;
      min-height: 32px;
      padding: 6px 11px;
    `}

  ${({$size}) =>
    $size === 'large' &&
    css`
      border-radius: 12px;
      font-size: 15px;
      min-height: 48px;
      padding: 12px 22px;
    `}

  &:hover:enabled,
  a&:hover {
    filter: brightness(1.06);
    transform: translateY(-1px);
  }

  &:active:enabled {
    transform: translateY(0) scale(0.985);
  }

  &:disabled {
    cursor: not-allowed;
    filter: grayscale(0.4);
    opacity: 0.5;
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Card = styled.section<{$accent?: string; $dark?: boolean; $flush?: boolean}>`
  ${stagger};
  background: ${({$dark}) =>
    $dark ? `linear-gradient(160deg, ${palette.forest} 0%, ${palette.ink} 100%)` : palette.white};
  border: 1px solid ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.08)' : palette.line)};
  border-radius: 18px;
  box-shadow: ${shadows.card};
  color: ${({$dark}) => ($dark ? '#dbe8df' : palette.text)};
  min-width: 0;
  overflow: hidden;
  padding: ${({$flush}) => ($flush ? 0 : '22px')};
  position: relative;

  ${({$accent}) =>
    $accent &&
    css`
      &::before {
        background: ${$accent};
        content: '';
        height: 4px;
        inset: 0 0 auto;
        position: absolute;
      }
    `}

  h2 {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.25;
    margin: 0 0 6px;
  }

  h3 {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font-size: 14px;
    font-weight: 650;
    letter-spacing: -0.005em;
    margin: 0 0 8px;
  }

  @media (max-width: ${breakpoints.mini}) {
    border-radius: 16px;
    padding: ${({$flush}) => ($flush ? 0 : '18px 16px')};
  }
`;

export const Cards = styled.div<{$min?: number}>`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(min(${({$min = 290}) => $min}px, 100%), 1fr));
`;

export const Choice = styled.label<{$block?: boolean}>`
  cursor: pointer;
  display: ${({$block}) => ($block ? 'block' : 'inline-block')};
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

  input:checked + span {
    background: #f2f8ef;
    border-color: ${palette.moss};
    box-shadow: 0 0 0 1px ${palette.moss};
    color: ${palette.text};
  }

  input:focus-visible + span {
    box-shadow: ${shadows.focus};
  }

  input:disabled + span {
    opacity: 0.5;
  }

  &:hover input:enabled:not(:checked) + span {
    border-color: #cfc6ae;
    transform: translateY(-1px);
  }
`;

export const ChoiceBody = styled.span<{$column?: boolean}>`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  color: ${palette.muted};
  display: flex;
  flex-direction: ${({$column}) => ($column ? 'column' : 'row')};
  font-size: 13px;
  font-weight: 600;
  gap: ${({$column}) => ($column ? '6px' : '8px')};
  height: 100%;
  line-height: 1.25;
  min-height: 42px;
  padding: ${({$column}) => ($column ? '10px 8px' : '8px 12px')};
  text-align: ${({$column}) => ($column ? 'center' : 'left')};
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.15s ease;

  small {
    color: ${palette.faint};
    display: block;
    font-size: 11px;
    font-weight: 500;
    margin-top: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Choices = styled.div<{$min?: number}>`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(min(${({$min = 120}) => $min}px, 100%), 1fr));
`;

export const Compass = styled.span`
  animation: ${pulse} 1.8s ease-in-out infinite;
  display: inline-flex;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Container = styled.div`
  ${pagePadding};
  background:
    radial-gradient(1200px 500px at 85% -5%, rgba(230, 170, 60, 0.1), transparent 60%),
    radial-gradient(900px 500px at -5% 20%, rgba(79, 154, 109, 0.1), transparent 60%), ${palette.sand};
  color: ${palette.text};
  font-family: ${fonts.ui};
  min-height: 100%;
  padding-top: 20px;

  .sr-only {
    border: 0;
    clip: rect(0 0 0 0);
    height: 1px;
    margin: -1px;
    overflow: hidden;
    padding: 0;
    position: absolute;
    white-space: nowrap;
    width: 1px;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding-left: 12px;
    padding-right: 12px;
    padding-top: 12px;
  }
`;

export const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin: 0 auto;
  max-width: 1320px;
`;

export const Countdown = styled.div`
  display: flex;
  gap: 8px;
`;

export const CountdownLabel = styled.span`
  color: rgba(255, 255, 255, 0.84);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
`;

export const CountdownUnit = styled.div`
  align-items: center;
  backdrop-filter: blur(8px);
  background: rgba(13, 31, 26, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 68px;
  padding: 10px 10px 8px;

  @media (max-width: ${breakpoints.mini}) {
    min-width: 58px;
    padding: 8px 6px 7px;
  }
`;

export const CountdownValue = styled.span`
  color: ${palette.white};
  display: block;
  font-family: ${fonts.ui};
  font-feature-settings: 'tnum';
  font-size: 30px;
  font-weight: 700;
  height: 34px;
  letter-spacing: -0.03em;
  line-height: 34px;
  overflow: hidden;

  > span {
    animation: ${fadeUp} 0.35s ${easing.out} both;
    display: block;
  }

  @media (max-width: ${breakpoints.mini}) {
    font-size: 25px;
  }

  @media (prefers-reduced-motion: reduce) {
    > span {
      animation: none;
    }
  }
`;

export const EmblemImage = styled.span<{$color: string; $size: number}>`
  align-items: center;
  display: inline-flex;
  filter: drop-shadow(0 2px 3px rgba(13, 31, 26, 0.28));
  flex-shrink: 0;
  height: ${({$size}) => ($size * 54) / 48}px;
  justify-content: center;
  width: ${({$size}) => $size}px;

  img {
    background: ${palette.white};
    border: ${({$size}) => Math.max(2, Math.round($size / 16))}px solid ${({$color}) => $color};
    border-radius: 22%;
    box-sizing: border-box;
    display: block;
    height: ${({$size}) => $size}px;
    object-fit: cover;
    width: ${({$size}) => $size}px;
  }
`;

export const EmblemPicker = styled.div`
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

// An empty panel drawn as a small scene with a headline. The scene is alive in small ways: a pennant moves in the
// wind, a fire flickers, a star twinkles. None of it moves for a player who asked for less motion.
export const EmptyScene = styled.div<{$dark?: boolean}>`
  align-items: center;
  background: ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.04)' : '#faf7ee')};
  border: 1px dashed ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.18)' : '#dcd3bb')};
  border-radius: 14px;
  color: ${({$dark}) => ($dark ? '#b8cbbf' : palette.muted)};
  display: flex;
  flex-direction: column;
  font-size: 13.5px;
  gap: 2px;
  line-height: 1.6;
  margin: 10px 0;
  padding: 22px 20px 20px;
  text-align: center;

  > svg {
    animation: ${pop} 0.5s ${easing.spring} both;
    margin-bottom: 8px;
  }

  strong {
    color: ${({$dark}) => ($dark ? palette.white : palette.text)};
    font-size: 14.5px;
    font-weight: 700;
    letter-spacing: -0.005em;
  }

  p {
    margin: 0;
    max-width: 44ch;
  }

  .flame,
  .glow,
  .sway,
  .twinkle {
    transform-box: fill-box;
  }

  .flame {
    animation: ${flicker} 1.5s ease-in-out infinite;
    transform-origin: 50% 100%;
  }

  .glow {
    animation: ${pulse} 4s ease-in-out infinite;
  }

  .sway {
    animation: ${sway} 3.6s ease-in-out infinite;
    transform-origin: 0 50%;
  }

  .twinkle {
    animation: ${twinkle} 3.2s ease-in-out infinite;
    transform-origin: 50% 50%;
  }

  .twinkle:nth-of-type(2n) {
    animation-delay: -1.3s;
  }

  .twinkle:nth-of-type(3n) {
    animation-delay: -2.2s;
  }

  @media (prefers-reduced-motion: reduce) {
    > svg,
    .flame,
    .glow,
    .sway,
    .twinkle {
      animation: none;
    }
  }
`;

export const Error = styled.div`
  align-items: center;
  animation: ${fadeUp} 0.3s ${easing.out} both;
  background: ${palette.emberWash};
  border: 1px solid #f0cabf;
  border-radius: 14px;
  color: ${palette.emberDeep};
  display: flex;
  flex-wrap: wrap;
  font-size: 13.5px;
  font-weight: 500;
  gap: 10px;
  line-height: 1.6;
  padding: 12px 16px;

  > span {
    flex: 1;
    min-width: 200px;
  }
`;

export const Eyebrow = styled.p<{$light?: boolean}>`
  align-items: center;
  color: ${({$light}) => ($light ? palette.goldBright : palette.goldDeep)};
  display: flex;
  font-size: 11px;
  font-weight: 750;
  gap: 6px;
  letter-spacing: 0.12em;
  margin: 0 0 8px;
  text-transform: uppercase;
`;

export const Field = styled.label`
  color: ${palette.muted};
  display: flex;
  flex-direction: column;
  font-size: 12px;
  font-weight: 650;
  gap: 6px;
  letter-spacing: 0.01em;
  min-width: 0;

  input:not([type='color']):not([type='radio']):not([type='checkbox']),
  select,
  textarea {
    ${controlStyle};
  }

  select {
    appearance: none;
    background-image: ${CHEVRON};
    background-position: right 12px center;
    background-repeat: no-repeat;
    cursor: pointer;
    padding-right: 36px;
    text-overflow: ellipsis;
  }

  textarea {
    line-height: 1.5;
    min-height: 88px;
    resize: vertical;
  }

  input[type='color'] {
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 10px;
    cursor: pointer;
    height: 42px;
    padding: 4px;
    width: 100%;
  }
`;

export const FieldGroup = styled.div`
  color: ${palette.muted};
  display: flex;
  flex-direction: column;
  font-size: 12px;
  font-weight: 650;
  gap: 6px;
  letter-spacing: 0.01em;
  min-width: 0;
`;

export const Fieldset = styled.fieldset<{$inline?: boolean}>`
  align-items: end;
  border: 0;
  display: grid;
  gap: ${({$inline}) => ($inline ? '10px' : '14px')};
  grid-template-columns: ${({$inline}) => ($inline ? 'minmax(0, 1fr) auto' : 'minmax(0, 1fr)')};
  margin: 0;
  min-width: 0;
  padding: 0;

  > button {
    min-height: 42px;
  }

  @media (max-width: 480px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// A country's flag at a fixed 3:2 ratio. The inset line keeps mostly white flags visible on white cards.
export const Flag = styled.span<{$size: number}>`
  border-radius: ${({$size}) => Math.max(2, Math.round($size / 14))}px;
  box-shadow: 0 1px 2px rgba(13, 31, 26, 0.2);
  display: inline-flex;
  flex-shrink: 0;
  height: ${({$size}) => Math.round(($size * 2) / 3)}px;
  overflow: hidden;
  position: relative;
  vertical-align: middle;
  width: ${({$size}) => $size}px;

  svg {
    display: block;
    height: 100%;
    width: 100%;
  }

  &::after {
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px rgba(13, 31, 26, 0.16);
    content: '';
    inset: 0;
    pointer-events: none;
    position: absolute;
  }
`;

export const Form = styled.form`
  display: grid;
  gap: 14px;
  margin-top: 16px;
`;

export const Grid = styled.div<{$even?: boolean; $wide?: boolean}>`
  align-items: start;
  display: grid;
  gap: 18px;
  grid-template-columns: ${({$even, $wide}) => {
    if ($even) return 'repeat(2, minmax(0, 1fr))';
    return $wide ? 'minmax(0, 2.1fr) minmax(300px, 1fr)' : 'minmax(0, 1.6fr) minmax(300px, 1fr)';
  }};

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Hero = styled.header`
  background: ${palette.ink};
  border-radius: 24px;
  box-shadow: 0 30px 60px -30px rgba(13, 31, 26, 0.6);
  color: ${palette.white};
  isolation: isolate;
  min-height: 400px;
  overflow: hidden;
  position: relative;

  @media (max-width: ${breakpoints.mobile}) {
    border-radius: 20px;
    min-height: 600px;
  }
`;

export const HeroBadge = styled.span`
  align-items: center;
  backdrop-filter: blur(8px);
  background: rgba(13, 31, 26, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.9);
  display: inline-flex;
  font-size: 11px;
  font-weight: 700;
  gap: 7px;
  letter-spacing: 0.1em;
  padding: 7px 12px;
  text-transform: uppercase;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mobile}) {
    display: none;
  }
`;

export const HeroBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: inherit;
  padding: 26px 34px 30px;
  position: relative;
  z-index: 2;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 18px 18px 22px;
  }
`;

export const HeroCopy = styled.div`
  animation: ${fadeUp} 0.7s ${easing.out} both;
  margin-top: auto;
  max-width: 560px;

  @media (max-width: ${breakpoints.mobile}) {
    margin-top: 8px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const HeroDate = styled.strong`
  color: ${palette.white};
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
`;

export const HeroFooter = styled.div`
  align-items: flex-end;
  animation: ${fadeUp} 0.7s 0.12s ${easing.out} both;
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  justify-content: space-between;

  @media (max-width: ${breakpoints.mobile}) {
    margin-top: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const HeroGhost = styled.button`
  align-items: center;
  background: rgba(13, 31, 26, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 12px;
  color: ${palette.white};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 14px;
  font-weight: 650;
  gap: 7px;
  min-height: 48px;
  padding: 10px 18px;
  transition:
    background 0.15s ease,
    transform 0.12s ease;

  &:hover {
    background: rgba(13, 31, 26, 0.9);
    transform: translateY(-1px);
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const HeroLink = styled(Link)`
  align-items: center;
  background: rgba(13, 31, 26, 0.7);
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.94);
  display: inline-flex;
  font-size: 13px;
  font-weight: 600;
  gap: 6px;
  padding: 6px 10px 6px 6px;
  text-decoration: none;
  transition:
    background 0.15s ease,
    color 0.15s ease;

  &:hover {
    background: rgba(13, 31, 26, 0.9);
    color: ${palette.white};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const HeroScrim = styled.div<{$landscape?: boolean}>`
  background:
    linear-gradient(90deg, rgba(13, 31, 26, 0.9) 0%, rgba(13, 31, 26, 0.8) 32%, rgba(13, 31, 26, 0) 72%),
    linear-gradient(0deg, rgba(13, 31, 26, 0.8) 0%, rgba(13, 31, 26, 0) 42%);
  inset: 0;
  pointer-events: none;
  position: absolute;
  z-index: 1;

  @media (max-width: ${breakpoints.tablet}) {
    background:
      linear-gradient(90deg, rgba(13, 31, 26, 0.9) 0%, rgba(13, 31, 26, 0.7) 70%, rgba(13, 31, 26, 0.2) 100%),
      linear-gradient(0deg, rgba(13, 31, 26, 0.8) 0%, rgba(13, 31, 26, 0) 42%);
  }

  @media (max-width: ${breakpoints.mobile}) {
    background: ${({$landscape}) =>
      $landscape
        ? 'linear-gradient(180deg, #0d1f1a 20%, #0d1f1ae6 40%, #0d1f1a33 64%, #0d1f1a00 80%)'
        : `linear-gradient(180deg, rgba(13, 31, 26, 0.94) 0%, rgba(13, 31, 26, 0.78) 36%, rgba(13, 31, 26, 0.08) 65%),
           linear-gradient(0deg, rgba(13, 31, 26, 0.94) 0%, rgba(13, 31, 26, 0.65) 22%, rgba(13, 31, 26, 0) 45%)`};
  }
`;

export const HeroStat = styled.div`
  backdrop-filter: blur(8px);
  background: rgba(13, 31, 26, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  min-width: 128px;
  padding: 10px 14px;

  span {
    color: rgba(255, 255, 255, 0.84);
    display: block;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    margin-bottom: 3px;
    text-transform: uppercase;
    white-space: nowrap;
  }

  strong {
    color: ${palette.white};
    font-feature-settings: 'tnum';
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.03em;
  }

  small {
    color: rgba(255, 255, 255, 0.84);
    font-size: 11.5px;
    font-weight: 600;
    margin-left: 6px;
  }

  @media (max-width: ${breakpoints.mini}) {
    min-width: 0;
    padding: 8px 10px;

    span {
      font-size: 9px;
      letter-spacing: 0.06em;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    strong {
      font-size: 18px;
    }

    small {
      display: block;
      margin-left: 0;
    }
  }
`;

export const HeroStats = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  @media (max-width: ${breakpoints.mini}) {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    width: 100%;
  }
`;

// Set as running text, so a long tournament name wraps like a sentence instead of taking a line to itself
export const HeroStatus = styled.p`
  color: ${palette.goldBright};
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  line-height: 1.6;
  margin: 0 0 10px;
  text-transform: uppercase;

  > span[aria-hidden] {
    margin: 0 8px;
  }

  > span:not([aria-hidden]) {
    margin-right: 9px;
    vertical-align: 0.12em;
  }
`;

export const HeroTagline = styled.p`
  color: rgba(255, 255, 255, 0.84);
  font-size: 16px;
  line-height: 1.6;
  margin: 12px 0 0;
  max-width: 470px;
  text-shadow: 0 1px 12px rgba(13, 31, 26, 0.6);

  @media (max-width: ${breakpoints.mobile}) {
    font-size: 14.5px;
  }
`;

export const HeroTimer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;

  > span {
    color: rgba(255, 255, 255, 0.9);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
`;

// The name of the player's country, or of the tournament for someone without one. Names differ a lot in length, so
// the longer ones are set smaller. The flag is sized by the text beside it.
export const HeroTitle = styled.h1<{$size?: 'large' | 'medium' | 'small'}>`
  align-items: center;
  color: ${palette.white};
  display: flex;
  font-family: ${fonts.display};
  font-size: ${({$size = 'large'}) => {
    if ($size === 'small') return 'clamp(24px, 2.8vw, 34px)';
    return $size === 'medium' ? 'clamp(30px, 3.6vw, 46px)' : 'clamp(40px, 5vw, 64px)';
  }};
  font-weight: 600;
  gap: 0.28em;
  letter-spacing: -0.03em;
  line-height: 1.04;
  margin: 0;
  min-height: 1.04em;
  overflow-wrap: anywhere;
  text-shadow: 0 2px 30px rgba(13, 31, 26, 0.55);
  text-wrap: balance;

  ${Flag} {
    border-radius: 0.07em;
    height: 0.64em;
    width: 0.96em;
  }
`;

export const HeroTop = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: space-between;
`;

export const Hint = styled.p<{$dark?: boolean}>`
  color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.faint)};
  font-size: 12px;
  line-height: 1.55;
  margin: 0;
`;

export const IconControl = styled.span`
  display: block;
  position: relative;

  > svg,
  > span {
    left: 10px;
    pointer-events: none;
    position: absolute;
    top: 50%;
    translate: 0 -50%;
  }

  select,
  input {
    padding-left: 42px !important;
  }
`;

export const InlineFields = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
`;

export const LinkButton = styled(Link)`
  align-items: center;
  color: ${palette.moss};
  display: inline-flex;
  font-size: 13px;
  font-weight: 650;
  gap: 5px;
  text-decoration: none;

  &:hover {
    color: ${palette.forest};
    text-decoration: underline;
  }

  &:focus-visible {
    border-radius: 6px;
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const Live = styled.span<{$color?: string}>`
  animation: ${pulse} 1.6s ease-in-out infinite;
  background: ${({$color}) => $color || palette.gold};
  border-radius: 50%;
  box-shadow: 0 0 0 3px ${({$color}) => ($color ? `${$color}33` : 'rgba(230, 170, 60, 0.25)')};
  display: inline-block;
  flex-shrink: 0;
  height: 7px;
  width: 7px;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Loading = styled.div`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-direction: column;
  font-size: 14px;
  font-weight: 600;
  gap: 12px;
  padding: 56px 20px;
`;

// Every section but the overview opens with this one line instead of the tall landscape, so the section's own work
// starts near the top of the screen
export const Masthead = styled.header`
  align-items: center;
  animation: ${fadeIn} 0.3s ease both;
  background: linear-gradient(100deg, ${palette.forest} 0%, ${palette.pine} 46%, ${palette.ink} 100%);
  border-radius: 16px;
  box-shadow: 0 14px 30px -18px rgba(13, 31, 26, 0.7);
  color: ${palette.white};
  display: flex;
  flex-wrap: wrap;
  gap: 10px 28px;
  justify-content: space-between;
  min-height: 64px;
  padding: 10px 22px 10px 10px;

  @media (max-width: 900px) {
    gap: 10px;
    /* Tall enough for both rows from the start, so the numbers arriving do not push the page down */
    min-height: 120px;
    padding: 10px 14px 12px 8px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const MastheadBack = styled(Link)`
  align-items: center;
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.72);
  display: inline-flex;
  flex-shrink: 0;
  height: 40px;
  justify-content: center;
  margin-right: -4px;
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 36px;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: ${palette.white};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

export const MastheadIdentity = styled.div`
  align-items: center;
  display: flex;
  flex: 1 1 0;
  gap: 12px;
  min-width: 190px;

  > div {
    min-width: 0;
  }

  @media (max-width: 900px) {
    flex-basis: 100%;
  }
`;

export const MastheadNote = styled.p`
  color: rgba(255, 255, 255, 0.68);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.35;
  margin: 2px 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const MastheadStat = styled.div`
  min-width: 0;
  text-align: right;

  span {
    color: rgba(255, 255, 255, 0.6);
    display: block;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    overflow: hidden;
    text-overflow: ellipsis;
    text-transform: uppercase;
    white-space: nowrap;
  }

  strong {
    color: ${palette.white};
    display: block;
    font-feature-settings: 'tnum';
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.35;
    white-space: nowrap;
  }

  small {
    color: rgba(255, 255, 255, 0.7);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0;
  }

  @media (max-width: 900px) {
    text-align: left;

    strong {
      font-size: 15px;
    }
  }
`;

export const MastheadStats = styled.div`
  align-items: center;
  display: flex;
  gap: 8px 28px;
  margin-left: auto;

  @media (max-width: 900px) {
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    display: grid;
    flex: 1 1 100%;
    gap: 10px;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    margin-left: 0;
    padding: 10px 0 0 6px;
  }
`;

export const MastheadTitle = styled.h1`
  color: ${palette.white};
  font-family: ${fonts.display};
  font-size: 21px;
  font-weight: 600;
  letter-spacing: -0.015em;
  line-height: 1.2;
  margin: 0;
  min-height: 1.2em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Meta = styled.div`
  align-items: center;
  color: ${palette.faint};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 4px 10px;
  justify-content: space-between;
  padding: 6px 4px 0;
`;

export const Muted = styled.p<{$dark?: boolean}>`
  color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.muted)};
  font-size: 13.5px;
  line-height: 1.65;
  margin: 0 0 14px;
`;

export const Nav = styled.nav`
  align-items: stretch;
  backdrop-filter: blur(14px);
  background: rgba(251, 249, 243, 0.86);
  border: 1px solid ${palette.line};
  border-radius: 16px;
  box-shadow: ${shadows.card};
  display: flex;
  position: sticky;
  top: 8px;
  z-index: 20;
`;

export const NavIndicator = styled.span`
  background: linear-gradient(180deg, #1f5446 0%, ${palette.forest} 100%);
  border-radius: 11px;
  bottom: 6px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 6px 14px -6px rgba(13, 31, 26, 0.6);
  left: 0;
  pointer-events: none;
  position: absolute;
  top: 6px;
  transition:
    transform 0.4s ${easing.out},
    width 0.4s ${easing.out};
  will-change: transform, width;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  @media (hover: none), (pointer: coarse) {
    display: none;
  }
`;

export const NavItem = styled.button<{$active: boolean; $plain?: boolean}>`
  align-items: center;
  background: ${({$active, $plain}) => ($active && $plain ? palette.forest : 'transparent')};
  border: 0;
  border-radius: 11px;
  color: ${({$active}) => ($active ? palette.white : palette.muted)};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  gap: 7px;
  padding: 10px 12px;
  position: relative;
  transition: color 0.2s ease;
  white-space: nowrap;
  z-index: 1;

  svg {
    opacity: ${({$active}) => ($active ? 1 : 0.75)};
  }

  &[data-count]::after {
    background: ${palette.ember};
    border-radius: 999px;
    color: ${palette.white};
    content: attr(data-count);
    font-size: 10px;
    font-weight: 700;
    line-height: 1;
    margin-left: -2px;
    padding: 3px 6px;
  }

  &:hover {
    color: ${({$active}) => ($active ? palette.white : palette.text)};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  /* Keep the selected background in the button's own layer on touch screens. */
  @media (hover: none), (pointer: coarse) {
    background: ${({$active}) =>
      $active ? `linear-gradient(180deg, #1f5446 0%, ${palette.forest} 100%)` : 'transparent'};
    box-shadow: ${({$active}) =>
      $active ? 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 6px 14px -6px rgba(13, 31, 26, 0.6)' : 'none'};

    &:focus-visible {
      box-shadow: ${shadows.focus};
    }
  }
`;

export const NavScroller = styled.div<{$fadeLeft: boolean; $fadeRight: boolean}>`
  border-radius: 15px;
  display: flex;
  flex: 1 1 auto;
  gap: 2px;
  mask-image: linear-gradient(
    90deg,
    ${({$fadeLeft}) => ($fadeLeft ? 'transparent' : '#000')} 0,
    #000 44px,
    #000 calc(100% - 44px),
    ${({$fadeRight}) => ($fadeRight ? 'transparent' : '#000')} 100%
  );
  min-width: 0;
  overflow-x: auto;
  padding: 6px;
  position: relative;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

export const Notice = styled.div`
  align-items: center;
  animation: ${land} 0.35s ${easing.spring} both;
  background: ${palette.emberWash};
  border: 1px solid #f0cabf;
  border-radius: 14px;
  box-shadow:
    0 2px 6px rgba(13, 31, 26, 0.12),
    0 20px 50px -12px rgba(13, 31, 26, 0.45);
  color: ${palette.text};
  display: flex;
  flex-wrap: wrap;
  font-size: 13.5px;
  font-weight: 500;
  gap: 8px 12px;
  line-height: 1.55;
  max-width: 560px;
  padding: 12px 12px 12px 14px;

  > svg {
    color: ${palette.emberDeep};
    flex-shrink: 0;
  }

  > div {
    flex: 1 1 200px;
    min-width: 0;
  }

  strong {
    color: ${palette.emberDeep};
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const NoticeClose = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 8px;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  height: 30px;
  justify-content: center;
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 30px;

  &:hover {
    background: rgba(165, 58, 36, 0.1);
    color: ${palette.emberDeep};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// Everything the game says about what just happened is shown here, floating above the bottom of the screen. Nothing
// in this stack takes up room in the page, so the page never moves when a message comes or goes.
export const Notices = styled.div`
  align-items: center;
  bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  left: 50%;
  max-width: calc(100vw - 32px);
  pointer-events: none;
  position: fixed;
  translate: -50% 0;
  width: max-content;
  z-index: 60;

  > * {
    pointer-events: auto;
  }

  @media (max-width: ${breakpoints.mobile}) {
    bottom: 84px;
  }

  /* A task that has taken over the screen keeps its own summary and buttons along the bottom, so messages move up */
  body:has([data-tribes-dialog]) & {
    bottom: auto;
    top: calc(12px + env(safe-area-inset-top));
  }
`;

export const Pair = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: 80px minmax(0, 1fr);
`;

export const Panel = styled.div`
  animation: ${fadeUp} 0.45s ${easing.out} both;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Holds the section still while the section itself slides in, so a section opened with the navigation pinned lines up
// right below it: the navigation's offset, its height and the gap between the two
export const PanelFrame = styled.div`
  min-width: 0;
  scroll-margin-top: 76px;
`;

export const PanelTitle = styled.div`
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 12px;
  justify-content: space-between;
  margin-bottom: 10px;

  h2,
  h3 {
    margin: 0;
  }
`;

export const Phase = styled.li<{$state: 'done' | 'now' | 'next'}>`
  align-items: center;
  color: ${({$state}) => ($state === 'next' ? palette.faint : palette.text)};
  display: flex;
  flex: 1;
  font-size: 12.5px;
  font-weight: 650;
  gap: 9px;
  min-width: 0;
  position: relative;

  > span:first-child {
    align-items: center;
    background: ${({$state}) => {
      if ($state === 'done') return palette.moss;
      return $state === 'now' ? palette.gold : palette.white;
    }};
    border: 2px solid
      ${({$state}) => {
        if ($state === 'done') return palette.moss;
        return $state === 'now' ? palette.gold : palette.line;
      }};
    border-radius: 50%;
    box-shadow: ${({$state}) => ($state === 'now' ? '0 0 0 4px rgba(230, 170, 60, 0.22)' : 'none')};
    color: ${({$state}) => ($state === 'next' ? palette.faint : palette.white)};
    display: inline-flex;
    flex-shrink: 0;
    height: 26px;
    justify-content: center;
    width: 26px;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 11px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:not(:last-child)::after {
    background: ${({$state}) => ($state === 'done' ? palette.moss : palette.line)};
    border-radius: 2px;
    content: '';
    flex: 1;
    height: 2px;
    margin-right: 10px;
    min-width: 12px;
  }

  @media (max-width: 900px) {
    flex: ${({$state}) => ($state === 'now' ? '1 1 auto' : '0 1 auto')};

    > div {
      display: ${({$state}) => ($state === 'now' ? 'block' : 'none')};
    }

    &:not(:last-child)::after {
      margin-right: 0;
      min-width: 10px;
    }
  }
`;

export const Phases = styled.ol`
  align-items: center;
  display: flex;
  flex: 1 1 320px;
  gap: 10px;
  list-style: none;
  margin: 0;
  min-width: 0;
  padding: 0;
`;

export const ProfileLink = styled(Link)`
  border-radius: 4px;
  color: inherit;
  text-decoration: none;

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &:hover {
    text-decoration: underline;
  }
`;

export const ProgressFill = styled.span<{$active?: boolean; $color?: string}>`
  background-color: ${({$color}) => $color || palette.leaf};
  background-image: ${({$active}) =>
    $active
      ? 'linear-gradient(45deg, rgba(255,255,255,0.22) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0.22) 75%, transparent 75%)'
      : 'none'};
  background-size: 28px 28px;
  border-radius: inherit;
  display: block;
  height: 100%;
  transition: width 0.8s ${easing.out};

  ${({$active}) =>
    $active &&
    css`
      animation: ${stripes} 1s linear infinite;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

export const ProgressTrack = styled.div<{$dark?: boolean; $thick?: boolean}>`
  background: ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.12)' : '#ece6d6')};
  border-radius: 999px;
  height: ${({$thick}) => ($thick ? '10px' : '7px')};
  margin: 10px 0 4px;
  overflow: hidden;
  width: 100%;
`;

export const Row = styled.div<{$dark?: boolean}>`
  align-items: center;
  border-bottom: 1px solid ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.09)' : palette.lineSoft)};
  display: flex;
  flex-wrap: wrap;
  font-size: 13.5px;
  gap: 8px 12px;
  justify-content: space-between;
  padding: 12px 0;

  &:last-child {
    border-bottom: 0;
    padding-bottom: 2px;
  }

  > span:first-child {
    color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.muted)};
  }

  small {
    color: ${({$dark}) => ($dark ? '#a9bfb1' : palette.faint)};
    display: block;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.5;
    margin-top: 2px;
  }
`;

export const RowMain = styled.div`
  align-items: center;
  display: flex;
  flex: 1 1 150px;
  gap: 11px;
  min-width: 0;

  > div {
    min-width: 0;
  }

  strong {
    display: block;
    overflow-wrap: anywhere;
  }
`;

export const TournamentBar = styled.div`
  ${stagger};
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  box-shadow: ${shadows.card};
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  padding: 12px 16px;
`;

export const Segment = styled.label`
  cursor: pointer;
  flex: 1;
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

  /* Only the option's own face: an avatar or flag inside it keeps its shape */
  > span {
    align-items: center;
    border-radius: 8px;
    color: ${palette.muted};
    display: flex;
    font-size: 12.5px;
    font-weight: 650;
    gap: 6px;
    height: 100%;
    justify-content: center;
    line-height: 1.2;
    min-height: 34px;
    padding: 6px 10px;
    text-align: center;
    transition:
      background 0.18s ease,
      box-shadow 0.18s ease,
      color 0.18s ease;
  }

  input:checked + span {
    background: ${palette.white};
    box-shadow:
      0 1px 2px rgba(28, 43, 37, 0.12),
      0 0 0 1px ${palette.line};
    color: ${palette.text};
  }

  input:focus-visible + span {
    box-shadow: ${shadows.focus};
  }

  &:hover input:enabled:not(:checked) + span {
    color: ${palette.text};
  }
`;

export const Segmented = styled.div<{$adaptive?: boolean; $dark?: boolean}>`
  background: ${({$dark}) => ($dark ? 'rgba(255, 255, 255, 0.1)' : '#efe9d9')};
  border-radius: 11px;
  display: flex;
  gap: 3px;
  padding: 3px;

  ${({$adaptive}) =>
    $adaptive &&
    css`
      container-type: inline-size;

      /* The icon sets its own display inline, so hiding it needs the override */
      @container (max-width: 214px) {
        svg {
          display: none !important;
        }

        label > span {
          padding-left: 4px;
          padding-right: 4px;
        }
      }
    `}

  ${({$dark}) =>
    $dark &&
    css`
      label > span {
        color: rgba(255, 255, 255, 0.72);
      }

      label:hover input:enabled:not(:checked) + span {
        color: ${palette.white};
      }
    `}
`;

// The switch for the game's sounds. It stands at the end of the section navigation, so it is in reach from every
// section, and on a narrow screen it is the speaker alone.
export const SoundToggle = styled.button`
  align-items: center;
  background: transparent;
  border: 0;
  border-left: 1px solid ${palette.line};
  border-radius: 0 15px 15px 0;
  color: ${palette.muted};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  gap: 7px;
  justify-content: center;
  min-width: 44px;
  padding: 10px 14px;
  transition: color 0.2s ease;
  white-space: nowrap;

  &[aria-pressed='true'] {
    color: ${palette.forest};
  }

  &:hover {
    color: ${palette.ink};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (max-width: ${breakpoints.mobile}) {
    padding: 10px;

    span {
      display: none;
    }
  }
`;

export const Spinner = styled.span`
  animation: ${spin} 0.9s linear infinite;
  color: ${palette.moss};
  display: inline-flex;
  flex-shrink: 0;

  @media (prefers-reduced-motion: reduce) {
    animation-duration: 2.4s;
  }
`;

// Said while a move is on its way and its answer is slow to come: one line, the spinner beside the words, in the same
// dark slip as the answer that replaces it. A light runs along its foot until the answer comes.
export const Pending = styled.div`
  align-items: center;
  animation: ${land} 0.35s ${easing.spring} both;
  background: ${palette.ink};
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  box-shadow: 0 20px 50px -12px rgba(13, 31, 26, 0.6);
  color: ${palette.white};
  display: inline-flex;
  font-size: 13.5px;
  font-weight: 600;
  gap: 10px;
  line-height: 1.3;
  overflow: hidden;
  padding: 12px 18px 12px 14px;
  position: relative;
  white-space: nowrap;

  > ${Spinner} {
    color: ${palette.goldBright};
  }

  &::after {
    animation: ${shimmer} 1.6s linear infinite;
    background: linear-gradient(90deg, transparent 0%, rgba(244, 196, 84, 0.85) 50%, transparent 100%) 0 0 / 200% 100%;
    bottom: 0;
    content: '';
    height: 2px;
    left: 0;
    position: absolute;
    right: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    &::after {
      animation: none;
      opacity: 0.5;
    }
  }
`;

export const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
`;

export const Stat = styled.div`
  ${stagger};
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  box-shadow: ${shadows.card};
  display: flex;
  gap: 13px;
  min-width: 0;
  padding: 14px 16px;

  > div {
    min-width: 0;
  }

  span {
    color: ${palette.muted};
    display: block;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 1.3;
    margin-bottom: 3px;
    text-transform: uppercase;
  }

  strong {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }

  small {
    color: ${palette.faint};
    font-size: 12px;
    font-weight: 600;
    margin-left: 5px;
  }
`;

export const StatIcon = styled.span<{$tone?: Tone}>`
  align-items: center;
  background: ${({$tone = 'green'}) => TONES[$tone].background};
  border: 1px solid ${({$tone = 'green'}) => TONES[$tone].border};
  border-radius: 12px;
  color: ${({$tone = 'green'}) => TONES[$tone].color};
  display: inline-flex;
  flex-shrink: 0;
  height: 44px;
  justify-content: center;
  margin: 0 !important;
  width: 44px;
`;

export const Stats = styled.div`
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(4, minmax(0, 1fr));

  @media (max-width: 1000px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 420px) {
    gap: 10px;
  }
`;

export const Table = styled.table`
  border-collapse: collapse;
  font-size: 13.5px;
  text-align: left;
  width: 100%;

  th {
    color: ${palette.faint};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    padding: 10px 12px;
    text-transform: uppercase;
    white-space: nowrap;
  }

  td {
    border-top: 1px solid ${palette.lineSoft};
    font-feature-settings: 'tnum';
    padding: 12px;
    vertical-align: middle;
  }

  tbody tr {
    transition: background 0.15s ease;
  }

  tbody tr:hover {
    background: #faf7ee;
  }
`;

export const TableScroll = styled.div`
  margin: 0 -8px;
  overflow-x: auto;
`;

export const Teaser = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  margin: 0 auto;
  max-width: 560px;
  padding: 26px 8px 18px;
  text-align: center;

  h2 {
    font-family: ${fonts.display};
    font-size: 30px;
    font-weight: 600;
    letter-spacing: -0.02em;
    margin-bottom: 10px;
  }

  ul {
    display: grid;
    gap: 8px;
    list-style: none;
    margin: 4px 0 24px;
    padding: 0;
    text-align: left;
  }

  li {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    color: #dbe8df;
    font-size: 13.5px;
    line-height: 1.5;
    padding: 10px 14px 10px 38px;
    position: relative;
  }

  li::before {
    background: ${palette.gold};
    border-radius: 50%;
    content: '';
    height: 8px;
    left: 16px;
    position: absolute;
    top: 16px;
    width: 8px;
  }
`;

export const TeaserArt = styled.div`
  display: flex;
  gap: 14px;
  margin-bottom: 22px;

  span {
    align-items: center;
    animation: ${pop} 0.6s ${easing.spring} both;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 22px;
    display: inline-flex;
    height: 88px;
    justify-content: center;
    width: 88px;
  }

  span:nth-child(2) {
    animation-delay: 0.08s;
    translate: 0 -10px;
  }

  span:nth-child(3) {
    animation-delay: 0.16s;
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      animation: none;
    }
  }
`;

// What the part of a bar under the pointer stands for (see useBarTip). It is placed against the window from the code,
// so the card that holds the bar cannot cut it off.
export const Tip = styled.div`
  animation: ${fadeIn} 0.12s ease-out;
  background: rgba(13, 31, 26, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  box-shadow: 0 10px 24px -12px rgba(0, 0, 0, 0.6);
  color: ${palette.sand};
  font: 500 12px/1.45 ${fonts.ui};
  left: 0;
  max-width: min(300px, calc(100vw - 16px));
  padding: 9px 12px 10px;
  pointer-events: none;
  position: fixed;
  top: 0;
  width: max-content;
  z-index: 1000;

  &::after {
    background: inherit;
    border: inherit;
    border-left: 0;
    border-top: 0;
    bottom: -5px;
    content: '';
    height: 8px;
    left: var(--arrow, 50%);
    margin-left: -4px;
    position: absolute;
    transform: rotate(45deg);
    width: 8px;
  }

  &[data-side='below']::after {
    bottom: auto;
    top: -5px;
    transform: rotate(225deg);
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const TipLabel = styled.p<{$color?: string}>`
  align-items: center;
  color: ${({$color}) => $color ?? palette.mint};
  display: flex;
  font-size: 10.5px;
  font-weight: 750;
  gap: 6px;
  letter-spacing: 0.08em;
  margin: 0 0 4px;
  text-transform: uppercase;
`;

export const TipLine = styled.p`
  font-feature-settings: 'tnum';
  margin: 0;
`;

// A short list in a tip, each row a name on the left and its count on the right
export const TipList = styled.ul`
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  display: grid;
  font-feature-settings: 'tnum';
  gap: 3px;
  list-style: none;
  margin: 7px 0 0;
  padding: 7px 0 0;

  li {
    align-items: center;
    display: flex;
    gap: 7px;
  }

  b {
    color: ${palette.white};
    font-weight: 650;
    margin-left: auto;
    padding-left: 18px;
  }
`;

export const TipTitle = styled.p`
  align-items: center;
  color: ${palette.white};
  display: flex;
  font-size: 13.5px;
  font-weight: 650;
  gap: 7px;
  margin: 0 0 2px;
`;

export const Toast = styled.div`
  align-items: center;
  animation: ${land} 0.35s ${easing.spring} both;
  background: ${palette.ink};
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  box-shadow: 0 20px 50px -12px rgba(13, 31, 26, 0.6);
  color: ${palette.white};
  display: flex;
  font-size: 13.5px;
  font-weight: 600;
  gap: 10px;
  padding: 12px 18px 12px 14px;

  svg {
    color: ${palette.goldBright};
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
