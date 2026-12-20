import {css} from 'styled-components';

import {fonts} from 'styles';

export const chess = {
  boardDark: '#387775',
  boardLight: '#f1e2c1',
  edge: '#31565a',
  edgeBright: '#538589',
  feltDark: '#145553',
  forest: '#143d43',
  gold: '#f4cc7a',
  ink: '#081f25',
  ivory: '#fff6e4',
  mint: '#8ee4d1',
  mintLight: '#c8f6ed',
  mintSoft: '#8ee4d11f',
  mist: '#bcd2d1',
  night: '#05161c',
  panel: '#10353b',
  rose: '#ffaca0',
  text: '#f7faf6',
};

export const boardPanel = css`
  background: linear-gradient(145deg, ${chess.panel}, ${chess.ink});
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
