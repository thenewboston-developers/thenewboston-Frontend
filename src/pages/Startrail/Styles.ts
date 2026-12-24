import {Link} from 'react-router-dom';
import styled, {css, keyframes} from 'styled-components';

const arrive = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
`;

const focus = css`
  &:focus-visible {
    outline: 3px solid #f7d888;
    outline-offset: 4px;
  }
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
`;

export const Back = styled(Link)`
  ${focus};
  align-items: center;
  color: #a8bec6;
  display: inline-flex;
  font-size: 13px;
  gap: 7px;
  min-height: 44px;
  text-decoration: none;

  &:hover {
    color: #fff6df;
  }
`;

export const Badge = styled.span`
  align-items: center;
  background: #173135;
  border: 1px solid #375451;
  border-radius: 100px;
  color: #c3f5d8;
  display: inline-flex;
  font-size: 12px;
  font-weight: 650;
  gap: 7px;
  padding: 8px 12px;
`;

export const Board = styled.div<{$size: number}>`
  aspect-ratio: 1;
  background: #081c26;
  border: 1px solid #29434a;
  border-radius: 16px;
  display: grid;
  grid-template-columns: repeat(${({$size}) => $size}, minmax(0, 1fr));
  overflow: hidden;
  padding: 5px;
  position: relative;
  touch-action: manipulation;

  > svg {
    height: calc(100% - 10px);
    inset: 5px;
    overflow: visible;
    pointer-events: none;
    position: absolute;
    width: calc(100% - 10px);
    z-index: 2;
  }
`;

export const BoardPanel = styled.section`
  background: linear-gradient(150deg, #102b35, #0b1b26 64%);
  border: 1px solid #29424a;
  border-radius: 24px;
  box-shadow: 0 24px 70px #00000040;
  min-width: 0;
  padding: clamp(9px, 2cqw, 20px);
`;

export const Button = styled.button<{$primary?: boolean}>`
  ${focus};
  align-items: center;
  background: ${({$primary}) => ($primary ? '#f4d585' : '#17333d')};
  border: 1px solid ${({$primary}) => ($primary ? '#f4d585' : '#3a565e')};
  border-radius: 11px;
  color: ${({$primary}) => ($primary ? '#14252b' : '#edf5f4')};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  gap: 8px;
  justify-content: center;
  line-height: 1.35;
  min-height: 44px;
  padding: 10px 15px;
  transition:
    background 140ms,
    transform 140ms;

  &:hover:not(:disabled) {
    background: ${({$primary}) => ($primary ? '#ffe6a8' : '#21444e')};
    transform: translateY(-1px);
  }

  &:disabled {
    cursor: default;
    opacity: 0.45;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Cell = styled.button<{$current: boolean; $legal: boolean; $rock: boolean; $visited: boolean}>`
  ${focus};
  align-items: center;
  aspect-ratio: 1;
  background: ${({$current, $legal, $rock, $visited}) => {
    if ($current) return '#235c60';
    if ($rock) return '#14222b';
    if ($visited) return '#173b43';
    if ($legal) return '#17404b';
    return '#102b36';
  }};
  background-clip: padding-box;
  border: 3px solid #081c26;
  border-radius: 12px;
  color: ${({$rock}) => ($rock ? '#79919e' : '#f4d585')};
  cursor: ${({$legal}) => ($legal ? 'pointer' : 'default')};
  display: flex;
  font: inherit;
  justify-content: center;
  min-width: 0;
  padding: 0;
  position: relative;
  transition: background 140ms;

  &::after {
    border: 1px solid ${({$current, $legal}) => ($current || $legal ? '#81d6cc' : 'transparent')};
    border-radius: 7px;
    content: '';
    inset: 3px;
    pointer-events: none;
    position: absolute;
  }

  &:hover {
    background-color: ${({$legal}) => ($legal ? '#275a62' : undefined)};
  }

  &:focus-visible {
    outline-offset: -3px;
    z-index: 4;
  }

  > span {
    align-items: center;
    display: flex;
    justify-content: center;
    position: relative;
    z-index: 3;
  }

  svg {
    height: clamp(18px, 4cqw, 30px);
    width: clamp(18px, 4cqw, 30px);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Container = styled.div`
  background:
    radial-gradient(ellipse at 15% 0%, #19404475, transparent 55%),
    radial-gradient(ellipse at 90% 30%, #15294180, transparent 45%), #07151f;
  color: #edf5f4;
  container: startrail / inline-size;
  min-height: 100%;
  padding: 16px clamp(12px, 3vw, 48px) 48px;

  * {
    box-sizing: border-box;
  }
`;

export const Content = styled.div`
  margin: 0 auto;
  max-width: 1050px;
`;

export const Controls = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: space-between;
  padding: 14px 0 0;

  > div {
    display: flex;
    gap: 8px;
  }
`;

export const Dot = styled.span`
  background: #92ded1;
  border-radius: 50%;
  height: 8px;
  width: 8px;
`;

export const Eyebrow = styled.p`
  color: #91cac5;
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.17em;
  margin: 0 0 10px;
  text-transform: uppercase;
`;

export const Header = styled.header`
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  justify-content: space-between;
  padding: 16px 0 28px;

  h1 {
    color: #fff2d5;
    font-size: clamp(42px, 7cqw, 64px);
    font-weight: 750;
    letter-spacing: -0.065em;
    line-height: 1.04;
    margin: 0;
  }

  p:last-child {
    color: #a8bec6;
    font-size: clamp(14px, 2cqw, 16px);
    line-height: 1.65;
    margin: 14px 0 0;
    max-width: 540px;
  }

  @container startrail (max-width: 650px) {
    padding: 6px 0 20px;
  }
`;

export const Hidden = styled.span`
  clip-path: inset(50%);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;

export const Hint = styled.p`
  color: #a8bec6;
  font-size: 12px;
  line-height: 1.65;
  margin: 12px 2px 0;
`;

export const Layout = styled.div`
  align-items: start;
  animation: ${arrive} 250ms ease-out;
  display: grid;
  gap: 24px;
  grid-template-columns: minmax(0, 620px) minmax(260px, 320px);
  justify-content: center;

  @container startrail (max-width: 780px) {
    gap: 20px;
    grid-template-columns: minmax(0, 580px);
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Leaderboard = styled.ol`
  list-style: none;
  margin: 16px 0 0;
  padding: 0;

  li {
    align-items: center;
    border-top: 1px solid #29414b;
    display: grid;
    font-size: 13px;
    gap: 9px;
    grid-template-columns: 22px minmax(0, 1fr) auto;
    padding: 11px 0;
  }

  a {
    ${focus};
    color: #ecf4f3;
    overflow: hidden;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: #a8bec6;
    display: block;
    font-size: 10px;
    margin-top: 3px;
    text-align: right;
  }
`;

export const Legend = styled.div`
  color: #afc6cd;
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 12px 20px;
  justify-content: center;
  margin-top: 16px;

  > span {
    align-items: center;
    display: inline-flex;
    gap: 6px;
  }
`;

export const Loading = styled.div`
  align-items: center;
  background: #10252f;
  border: 1px solid #29424a;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  justify-content: center;
  min-height: 420px;
  padding: 30px;
  text-align: center;
`;

export const Mode = styled.button`
  ${focus};
  align-items: center;
  background: none;
  border: 0;
  border-radius: 9px;
  color: #a8bec6;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  gap: 7px;
  justify-content: center;
  min-height: 44px;
  padding: 10px 14px;

  &[aria-pressed='true'] {
    background: #244550;
    color: #f2f7f5;
  }

  &:hover {
    color: #fff2d5;
  }
`;

export const Modes = styled.div`
  background: #10242e;
  border: 1px solid #2b414a;
  border-radius: 13px;
  display: inline-flex;
  gap: 3px;
  padding: 4px;
`;

export const Note = styled.p<{$error?: boolean}>`
  color: ${({$error}) => ($error ? '#ffc1b5' : '#aed9d1')};
  font-size: 13px;
  line-height: 1.65;
  margin: 12px 0 0;
`;

export const Panel = styled.section`
  background: #10232e;
  border: 1px solid #2b414a;
  border-radius: 18px;
  padding: 22px;

  h2 {
    color: #fff2d5;
    font-size: 19px;
    letter-spacing: -0.025em;
    line-height: 1.35;
    margin: 0 0 10px;
  }

  p {
    font-size: 13px;
    line-height: 1.7;
  }
`;

export const Portal = styled.span`
  color: #b5b0ff;
  filter: drop-shadow(0 0 6px #b5b0ff65);
`;

export const Result = styled.div`
  align-items: baseline;
  color: #f4d585;
  display: flex;
  gap: 8px;
  margin: 14px 0;

  strong {
    font-size: 54px;
    letter-spacing: -0.06em;
    line-height: 1;
  }

  span {
    color: #a8bec6;
    font-size: 16px;
  }
`;

export const RewardAmount = styled.div`
  background: #28382d;
  border: 1px solid #526044;
  border-radius: 12px;
  color: #f4d585;
  display: grid;
  gap: 8px;
  margin: 16px 0;
  padding: 16px;

  span {
    color: #e3dbb5;
    font-size: 11px;
    font-weight: 600;
  }

  strong {
    font-size: 32px;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.04em;
  }

  small {
    font-size: 14px;
    letter-spacing: 0;
  }
`;

export const Rules = styled.ol`
  color: #b0c6ce;
  counter-reset: rules;
  display: grid;
  gap: 14px;
  list-style: none;
  margin: 18px 0;
  padding: 0;

  li {
    counter-increment: rules;
    font-size: 13px;
    line-height: 1.6;
    padding-left: 33px;
    position: relative;
  }

  li::before {
    align-items: center;
    background: #21404a;
    border-radius: 50%;
    color: #bce8dd;
    content: counter(rules);
    display: flex;
    font-size: 11px;
    font-weight: 750;
    height: 23px;
    justify-content: center;
    left: 0;
    position: absolute;
    top: 0;
    width: 23px;
  }
`;

export const Side = styled.aside`
  display: grid;
  gap: 18px;
  min-width: 0;
`;

export const Stars = styled.div`
  color: #f4d585;
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 18px 0;
`;

export const Stats = styled.div`
  align-items: center;
  display: flex;
  gap: 20px;
  justify-content: space-between;
  padding: 0 6px 16px;

  > div {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 6px 9px;
  }

  span {
    color: #a8bec6;
    font-size: 12px;
  }

  strong {
    color: #fff2d5;
    font-size: 22px;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.045em;
  }
`;

export const Status = styled.p`
  color: #d5e8e5;
  font-size: 13px;
  line-height: 1.6;
  margin: 14px 2px 0;
  min-height: 42px;
`;

export const TextButton = styled.button`
  ${focus};
  align-items: center;
  background: transparent;
  border: 0;
  color: #adddd2;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  gap: 7px;
  min-height: 44px;
  padding: 8px 0;
  text-align: left;
  text-decoration: underline;
  text-underline-offset: 4px;
`;

export const TopLine = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: space-between;
`;
