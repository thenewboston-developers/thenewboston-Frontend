import {css} from 'styled-components';

export const table = {
  felt: '#174596',
  feltBright: '#2964be',
  feltDeep: '#071d49',
  gold: '#efc36f',
  goldLight: '#ffe3a1',
  goldSoft: '#efc36f1a',
  ink: '#251909',
  ivory: '#f9f9fc',
  line: '#ffffff1a',
  lineStrong: '#ffffff44',
  loss: '#ffa193',
  mist: '#acb9cf',
  night: '#0b101c',
  nightSoft: '#131d30',
  red: '#c6323f',
  rim: '#29354a',
  spade: '#15171c',
  win: '#6ce4ae',
};

export const tableMono = `'SFMono-Regular', ui-monospace, Menlo, Consolas, 'Liberation Mono', monospace`;

export const plate = css`
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
`;

export const tablePanel = css`
  background: ${table.nightSoft};
  border: 1px solid ${table.rim};
  border-radius: 18px;
  color: ${table.ivory};
  color-scheme: dark;
  min-width: 0;
`;

export const focusRing = css`
  &:focus-visible {
    outline: 2px solid ${table.goldLight};
    outline-offset: 3px;
  }
`;

export const toolButton = css`
  ${focusRing};
  align-items: center;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 9px;
  color: #d4dded;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: 550;
  gap: 8px;
  justify-content: center;
  min-height: 40px;
  min-width: 40px;
  padding: 0 12px;
  transition: background 0.15s ease;

  &:hover {
    background: #ffffff10;
    color: ${table.ivory};
  }

  &[aria-pressed='true'] {
    background: ${table.goldSoft};
    color: ${table.goldLight};
  }

  @media (max-width: 650px) {
    padding: 0 8px;
  }
`;
