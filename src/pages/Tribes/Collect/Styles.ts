import styled from 'styled-components';

import {breakpoints} from 'styles';

import {easing, fadeUp, palette, pulse, shadows} from '../theme';

export * from '../Styles';

export const Amount = styled.input`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 10px;
  color: ${palette.text};
  font: inherit;
  font-size: 16px;
  min-height: 40px;
  min-width: 0;
  padding: 8px;

  &:focus {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-invalid='true'] {
    border-color: ${palette.ember};
  }
`;

export const Close = styled.button`
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 8px;
  color: ${palette.faint};
  cursor: pointer;
  display: inline-flex;
  height: 28px;
  justify-content: center;
  width: 28px;

  &:hover {
    background: ${palette.sand};
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// On a narrow screen the panel spans the whole navigation bar instead of hanging from the button
export const Collect = styled.div`
  display: flex;
  flex-shrink: 0;
  position: relative;

  @media (max-width: ${breakpoints.mobile}) {
    position: static;
  }
`;

export const CollectPanel = styled.div`
  animation: ${fadeUp} 0.25s ${easing.out} both;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  box-shadow: 0 24px 60px -18px rgba(13, 31, 26, 0.45);
  max-height: min(640px, calc(100dvh - 84px));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 14px 16px 16px;
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  width: min(380px, calc(100vw - 32px));
  z-index: 30;

  @media (max-width: ${breakpoints.mobile}) {
    left: 0;
    width: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Count = styled.span`
  background: ${palette.forest};
  border-radius: 999px;
  color: ${palette.white};
  font-feature-settings: 'tnum';
  font-size: 11.5px;
  font-weight: 750;
  line-height: 1;
  padding: 4px 7px;
`;

export const Explain = styled.p`
  color: ${palette.muted};
  font-size: 13px;
  line-height: 1.55;
  margin: 0 0 12px;
`;

export const Goods = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 6px;
  list-style: none;
  margin: 10px 0;
  padding: 0;

  li {
    align-items: center;
    background: ${palette.paper};
    border: 1px solid ${palette.lineSoft};
    border-radius: 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 8px 10px;
  }

  li > div {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    font-size: 14px;
    font-weight: 750;
  }

  small {
    align-items: center;
    color: ${palette.muted};
    display: flex;
    flex-wrap: wrap;
    font-size: 12px;
    gap: 4px;
  }
`;

export const PanelHead = styled.div`
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;

  h3 {
    color: ${palette.text};
    font-size: 16px;
    font-weight: 750;
    margin: 0;
  }
`;

export const Quantity = styled.form`
  align-items: center;
  display: grid;
  flex-basis: 100%;
  gap: 4px;
  grid-template-columns: minmax(0, 1fr) auto auto;

  @media (max-width: ${breakpoints.mini}) {
    button[type='button'] {
      padding-inline: 2px;
    }

    button[type='submit'] {
      padding-inline: 9px;
    }
  }
`;

export const Room = styled.p`
  background: ${palette.goldWash};
  border-radius: 10px;
  color: ${palette.goldDeep};
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
  margin: 6px 0 0;
  padding: 8px 10px;
`;

export const Stopped = styled.span`
  align-items: center;
  background: ${palette.emberWash};
  border-radius: 999px;
  color: ${palette.emberDeep};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 750;
  gap: 4px;
  padding: 4px 8px;
`;

export const Trigger = styled.button<{$stopped: boolean}>`
  align-items: center;
  background: ${palette.goldWash};
  border: 0;
  border-left: 1px solid ${palette.line};
  color: ${palette.goldDeep};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: 750;
  gap: 7px;
  padding: 10px 14px;
  position: relative;
  transition:
    background 0.2s ease,
    color 0.2s ease;
  white-space: nowrap;

  > svg {
    color: ${palette.goldDeep};
  }

  /* A dot that pulses while a full building has stopped */
  &::after {
    animation: ${pulse} 1.6s ease-in-out infinite;
    background: ${palette.ember};
    border: 2px solid ${palette.white};
    border-radius: 50%;
    content: '';
    display: ${({$stopped}) => ($stopped ? 'block' : 'none')};
    height: 10px;
    left: 24px;
    position: absolute;
    top: 6px;
    width: 10px;
  }

  &:hover,
  &[aria-expanded='true'] {
    background: #f8e6bd;
    color: ${palette.ink};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  @media (max-width: ${breakpoints.mobile}) {
    padding: 10px;

    > span:not(:last-child) {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      animation: none;
    }
  }
`;
