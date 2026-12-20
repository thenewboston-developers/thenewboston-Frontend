import {css, keyframes} from 'styled-components';

import {fonts} from 'styles';

// The hero's ivory knight on an emerald board sets the palette for every Chess page
export const chess = {
  boardDark: '#3a7b73',
  boardLight: '#efe4c8',
  // The page itself, a study at night
  canvas: '#06181b',
  // Check and a clock that is about to run out
  danger: '#e5564b',
  dangerSoft: '#e5564b26',
  edge: '#1f4449',
  edgeBright: '#3f7377',
  // Primary actions, the brass ring on the hero's knight
  gold: '#f4cc7a',
  goldBright: '#ffdc96',
  ink: '#081f25',
  ivory: '#fff6e4',
  mint: '#8ee4d1',
  mintLight: '#c8f6ed',
  mintSoft: '#8ee4d11f',
  mist: '#b7cecc',
  night: '#05161c',
  panel: '#0d282d',
  quiet: '#86a5a3',
  raised: '#15373d',
  rose: '#ffaca0',
  sunken: '#071c20',
  text: '#f5f9f6',
};

export const serif = `Georgia, 'Times New Roman', serif`;

export const boardPanel = css`
  background: linear-gradient(160deg, ${chess.panel}, ${chess.sunken});
  border: 1px solid ${chess.edge};
  border-radius: 18px;
  color: ${chess.text};
  color-scheme: dark;
`;

export const caption = css`
  font-size: 11px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: 0.12em;
  line-height: 1.5;
  text-transform: uppercase;
`;

export const focusRing = css`
  &:focus-visible {
    outline: 2px solid ${chess.gold};
    outline-offset: 3px;
  }
`;

export const goldButton = css`
  align-items: center;
  background: linear-gradient(180deg, ${chess.goldBright}, ${chess.gold});
  border: 0;
  border-radius: 12px;
  box-shadow:
    0 1px 0 #fff6 inset,
    0 -2px 0 #a8792e66 inset,
    0 6px 18px #0006;
  color: ${chess.ink};
  cursor: pointer;
  display: inline-flex;
  font-family: inherit;
  font-size: 15px;
  font-weight: ${fonts.weight.bold};
  gap: 8px;
  justify-content: center;
  min-height: 46px;
  padding: 11px 20px;
  text-decoration: none;
  transition:
    filter 150ms,
    transform 150ms;

  &:hover:not(:disabled) {
    filter: brightness(1.06);
    text-decoration: none;
  }

  &:active:not(:disabled) {
    transform: translateY(1px);
  }

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  ${focusRing};
`;

export const ghostButton = css`
  align-items: center;
  background: ${chess.raised};
  border: 1px solid ${chess.edgeBright};
  border-radius: 12px;
  color: ${chess.text};
  cursor: pointer;
  display: inline-flex;
  font-family: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  justify-content: center;
  min-height: 44px;
  padding: 10px 16px;
  text-decoration: none;
  transition:
    background 150ms,
    border-color 150ms;

  &:hover:not(:disabled) {
    background: #1b454b;
    border-color: ${chess.mint};
    text-decoration: none;
  }

  &:disabled {
    cursor: default;
    opacity: 0.45;
  }

  ${focusRing};
`;

export const rise = keyframes`
  from {
    opacity: 0;
    transform: translateY(8px);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

const shimmer = keyframes`
  from {
    background-position: 200% 0;
  }

  to {
    background-position: -200% 0;
  }
`;

// A gentle shimmer for a card that is still on its way
export const placeholder = css`
  animation: ${shimmer} 1.6s linear infinite;
  background: linear-gradient(90deg, #ffffff0a 0%, #ffffff17 50%, #ffffff0a 100%);
  background-size: 200% 100%;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
