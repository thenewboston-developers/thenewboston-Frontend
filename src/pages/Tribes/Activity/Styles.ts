import styled from 'styled-components';

import {easing, palette, reducedMotion, shadows} from '../theme';

export * from '../Styles';

export const Day = styled.h3`
  background: ${palette.white};
  color: ${palette.faint};
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.1em;
  margin: 0;
  padding: 12px 0 6px;
  position: sticky;
  text-transform: uppercase;
  top: 0;
  z-index: 1;

  &:first-child {
    padding-top: 2px;
  }
`;

export const Entry = styled.article`
  align-items: flex-start;
  border-bottom: 1px solid ${palette.lineSoft};
  display: flex;
  font-size: 13.5px;
  gap: 11px;
  line-height: 1.5;
  padding: 10px 0;

  &:last-child {
    border-bottom: 0;
  }

  p {
    color: ${palette.muted};
    flex: 1;
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
    padding-top: 3px;
  }

  strong {
    color: ${palette.text};
  }

  time {
    color: ${palette.faint};
    flex-shrink: 0;
    font-feature-settings: 'tnum';
    font-size: 11.5px;
    padding-top: 5px;
    white-space: nowrap;
  }
`;

export const Feed = styled.div`
  display: flex;
  flex-direction: column;
  max-height: 460px;
  overflow-y: auto;
  padding-right: 6px;
`;

export const Filter = styled.button`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 999px;
  color: ${palette.muted};
  cursor: pointer;
  font: inherit;
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1;
  padding: 8px 12px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
  white-space: nowrap;

  &:hover {
    border-color: #cfc6ae;
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    background: ${palette.forest};
    border-color: ${palette.forest};
    color: ${palette.white};
  }

  ${reducedMotion}
`;

export const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 0 12px;
`;

export const Mate = styled.button`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: 10px;
  min-width: 0;
  padding: 9px 11px;
  text-align: left;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.2s ${easing.out};

  > span:last-child {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  strong {
    font-size: 13.5px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: ${palette.muted};
    font-size: 12px;
    line-height: 1.4;
  }

  &:hover {
    border-color: #cfc6ae;
    transform: translateY(-1px);
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    background: ${palette.goldWash};
    border-color: ${palette.gold};
    box-shadow: 0 0 0 1px ${palette.gold};
  }

  ${reducedMotion}
`;

export const Quiet = styled.p`
  color: ${palette.faint};
  font-size: 13px;
  margin: 0;
  padding: 18px 0 8px;
  text-align: center;
`;

export const Status = styled.i<{$busy: boolean}>`
  background: ${({$busy}) => ($busy ? palette.leaf : palette.dune)};
  border: 2px solid ${palette.paper};
  border-radius: 50%;
  bottom: -2px;
  height: 11px;
  position: absolute;
  right: -2px;
  width: 11px;
`;

export const Team = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  margin: 0 0 14px;
`;

export const TeamLabel = styled.p`
  color: ${palette.faint};
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.1em;
  margin: 0 0 8px;
  text-transform: uppercase;
`;

export const Who = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  position: relative;
`;
