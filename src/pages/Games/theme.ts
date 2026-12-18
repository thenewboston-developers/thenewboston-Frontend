import {css, keyframes} from 'styled-components';

import {fonts} from 'styles';

// The arcade keeps its own night palette, so every game's cover and color stands out against it
export const hub = {
  canvas: '#0a0f1e',
  glass: '#0a0f1eb8',
  green: '#3ddc97',
  greenInk: '#04281a',
  ink: '#f4f6fb',
  line: '#ffffff14',
  lineStrong: '#ffffff29',
  muted: '#a6b1c7',
  quiet: '#8590a8',
  surface: '#121a2f',
  surfaceRaised: '#1a2440',
};

// Under this width the panel beside the billboard moves below it
export const STACKED = '1280px';

export const caption = css`
  font-size: 11px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: 0.12em;
  line-height: 1.5;
  text-transform: uppercase;
`;

export const panel = css`
  background: ${hub.surface};
  border: 1px solid ${hub.line};
  border-radius: 28px;
  color: ${hub.ink};
`;

const shimmer = keyframes`
  from {
    background-position: 200% 0;
  }

  to {
    background-position: -200% 0;
  }
`;

// A gentle shimmer for a line of text or a picture that is still on its way
export const placeholder = css`
  background: linear-gradient(90deg, #ffffff0d 0%, #ffffff1c 50%, #ffffff0d 100%);
  background-size: 200% 100%;
  border-radius: 8px;

  @media (prefers-reduced-motion: no-preference) {
    animation: ${shimmer} 1.6s linear infinite;
  }
`;
