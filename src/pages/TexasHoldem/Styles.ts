import {Link} from 'react-router-dom';
import styled, {css, keyframes} from 'styled-components';

import artwork from 'assets/texas-holdem-thumbnail.webp';
import AuthButtonsBase from 'components/AuthButtons';
import Modal from 'components/Modal';
import {pagePadding} from 'styles';

import {room} from './theme';

const control = css`
  background: #061b20;
  border: 1px solid #527479;
  border-radius: 10px;
  color: white;
  font: inherit;
  font-size: 16px;
  min-height: 44px;
  padding: 8px 12px;
`;

const beat = keyframes`
  50% {
    box-shadow: 0 0 0 6px #3ddc9700;
  }
`;

const slideUp = keyframes`
  from {
    opacity: 0;
    transform: translate(-50%, 12px);
  }
`;

/* The page */

export const Page = styled.div`
  ${pagePadding};
  background:
    radial-gradient(ellipse at 28% -10%, #17454a, transparent 620px),
    radial-gradient(ellipse at 100% 0%, #0f2d3a, transparent 520px), ${room.night};
  color: #f6fbfa;
  color-scheme: dark;
  min-height: 100%;

  button:enabled,
  select,
  summary {
    cursor: pointer;
  }

  :focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }

  @media (max-width: 600px) {
    padding: 10px 12px 48px;
  }
`;

export const Content = styled.div<{$table?: boolean}>`
  container: poker / inline-size;
  display: flex;
  flex-direction: column;
  gap: ${({$table}) => ($table ? '10px' : '22px')};
  margin: 0 auto;
  max-width: ${({$table}) => ($table ? '1120px' : '1040px')};

  h1,
  h2,
  h3 {
    color: #fff;
    font-weight: 720;
    letter-spacing: -0.02em;
    line-height: 1.2;
    margin: 0;
  }

  h2 {
    font-size: 21px;
  }

  p {
    color: #bdd0d1;
    font-size: 15px;
    line-height: 1.55;
    margin: 0;
  }
`;

export const Back = styled(Link)`
  align-items: center;
  align-self: flex-start;
  color: #c4d9d9;
  display: inline-flex;
  flex: none;
  font-size: 14px;
  font-weight: 600;
  gap: 4px;
  min-height: 32px;
  text-decoration: none;

  &:hover {
    color: #fff;
  }
`;

export const Kicker = styled.div`
  color: ${room.mint};
  font-size: 12px;
  font-weight: 750;
  letter-spacing: 0.14em;
  text-transform: uppercase;
`;

export const Heading = styled.h2`
  && {
    align-items: center;
    display: flex;
    font-size: 19px;
    gap: 10px;
    margin: 6px 0 12px;
  }

  span {
    background: #ffffff14;
    border-radius: 99px;
    color: #d6e6e4;
    font-size: 13px;
    font-weight: 650;
    letter-spacing: 0;
    padding: 2px 9px;
  }
`;

export const Button = styled.button<{$primary?: boolean}>`
  align-items: center;
  background: ${({$primary}) => ($primary ? 'linear-gradient(#45e2a0, #23b877)' : room.slate)};
  border: 1px solid ${({$primary}) => ($primary ? '#a6f5d3' : '#4f747b')};
  border-radius: 12px;
  box-shadow: ${({$primary}) => ($primary ? '0 3px 0 #0006, inset 0 1px 0 #ffffff59' : 'none')};
  color: ${({$primary}) => ($primary ? room.ink : '#fff')};
  display: inline-flex;
  font: inherit;
  font-weight: 750;
  gap: 8px;
  justify-content: center;
  min-height: 46px;
  padding: 10px 18px;

  &:enabled:hover {
    filter: brightness(1.1);
  }

  &:disabled {
    opacity: 0.5;
  }
`;

export const TextButton = styled.button`
  background: transparent;
  border: none;
  color: #c5d7da;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  min-height: 40px;
  padding: 4px 8px;

  &:enabled:hover {
    color: #fff;
    text-decoration: underline;
  }

  &:disabled {
    opacity: 0.5;
  }
`;

// The site's sign-in button is drawn for light pages, so it is recolored for this dark one
export const AuthButtons = styled(AuthButtonsBase)`
  flex-wrap: wrap;

  > button:first-child {
    background: transparent;
    border-color: #7fa3a8;
    color: #fff;

    &:hover {
      background: #ffffff14;
    }
  }
`;

export const Alert = styled.div`
  background: #422d30;
  border: 1px solid #7c4a50;
  border-radius: 10px;
  color: #ffddd9;
  line-height: 1.5;
  padding: 12px 16px;

  button {
    background: transparent;
    border: none;
    color: inherit;
    font: inherit;
    font-weight: 700;
    text-decoration: underline;
  }
`;

// A message that floats over the table, so nothing the player is using moves when it appears
export const Toast = styled.div<{$fixed?: boolean}>`
  animation: ${slideUp} 220ms ease-out backwards;
  background: #3a2327f7;
  border: 1px solid #b0666e;
  border-radius: 12px;
  box-shadow: 0 10px 30px #000a;
  color: #ffe4e1;
  font-size: 14px;
  left: 50%;
  line-height: 1.45;
  max-width: min(92%, 520px);
  padding: 10px 14px;
  position: absolute;
  text-align: center;
  top: 10px;
  transform: translateX(-50%);
  width: max-content;
  z-index: 20;

  ${({$fixed}) =>
    $fixed &&
    css`
      bottom: 24px;
      position: fixed;
      top: auto;
    `}

  button {
    background: transparent;
    border: none;
    color: inherit;
    font: inherit;
    font-weight: 700;
    padding: 0 0 0 6px;
    text-decoration: underline;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* The lobby */

export const Hero = styled.header`
  align-items: center;
  background:
    linear-gradient(90deg, #062a24 0%, #062a24f2 46%, #062a2400 70%),
    url(${artwork}) right center / auto 100% no-repeat,
    #062a24;
  border: 1px solid #2c6352;
  border-radius: 22px;
  box-shadow: inset 0 1px 1px #ffffff14;
  display: flex;
  min-height: min(31cqw, 330px);
  overflow: hidden;
  padding: clamp(20px, 4cqw, 40px);

  > div {
    display: grid;
    gap: 14px;
    max-width: min(56%, 520px);
  }

  h1 {
    color: #fff;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(34px, 6cqw, 62px);
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1;
  }

  p {
    color: #daebe2;
    font-size: clamp(15px, 1.7cqw, 17px);
  }

  @container poker (max-width: 620px) {
    background:
      linear-gradient(to bottom, #062a2400 30cqw, #062a24 58cqw),
      url(${artwork}) center top / 100% auto no-repeat,
      #062a24;
    padding: 52cqw 18px 20px;

    > div {
      max-width: 100%;
    }

    h1 {
      font-size: 11cqw;
    }
  }
`;

export const Facts = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    background: #ffffff12;
    border: 1px solid #ffffff1f;
    border-radius: 99px;
    color: #e5f3ee;
    font-size: 13px;
    font-weight: 650;
    padding: 5px 11px;
  }
`;

export const QuickPlay = styled.div`
  align-items: flex-end;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  margin-top: 4px;

  > button {
    min-width: 170px;
  }
`;

export const Choice = styled.fieldset`
  border: 0;
  display: grid;
  gap: 6px;
  margin: 0;
  min-width: 0;
  padding: 0;

  legend {
    color: #cfe2dc;
    float: left;
    font-size: 13px;
    font-weight: 650;
    padding: 0;
    width: 100%;
  }

  div {
    background: #03191599;
    border: 1px solid #ffffff26;
    border-radius: 12px;
    display: flex;
    gap: 3px;
    padding: 3px;
  }

  label {
    cursor: pointer;
    position: relative;
  }

  input {
    inset: 0;
    opacity: 0;
    position: absolute;
  }

  span {
    align-items: center;
    border-radius: 9px;
    color: #d6e6e4;
    display: flex;
    font-size: 15px;
    font-weight: 700;
    height: 38px;
    justify-content: center;
    min-width: 38px;
  }

  input:checked + span {
    background: #fff;
    color: ${room.ink};
  }

  input:focus-visible + span {
    outline: 3px solid #fff;
    outline-offset: 2px;
  }

  label:hover input:not(:checked) + span {
    background: #ffffff1f;
  }
`;

export const Columns = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
`;

export const Panel = styled.section`
  background: linear-gradient(135deg, #123238, #0e252b);
  border: 1px solid #2d4c50;
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: clamp(18px, 2.5cqw, 24px);

  > svg {
    color: ${room.mint};
  }

  > button,
  > a {
    margin-top: auto;
  }
`;

export const PanelHead = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;

  > span {
    align-items: center;
    background: #3ddc971f;
    border-radius: 12px;
    color: ${room.mint};
    display: flex;
    flex: none;
    height: 42px;
    justify-content: center;
    width: 42px;
  }
`;

export const Tables = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
`;

export const Listing = styled(Link)<{$alert?: boolean}>`
  align-items: center;
  background: linear-gradient(135deg, #123238, #0e252b);
  border: 1px solid ${({$alert}) => ($alert ? room.green : '#2d4c50')};
  border-radius: 16px;
  color: #f6fbfa;
  display: grid;
  gap: 4px 12px;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  overflow-wrap: anywhere;
  padding: 14px;
  text-decoration: none;
  transition:
    border-color 150ms,
    transform 150ms;

  &:hover {
    border-color: #7fb5b0;
    transform: translateY(-1px);
  }

  > span:first-child {
    height: 44px;
    width: 44px;
  }

  strong {
    display: block;
    font-size: 15px;
    line-height: 1.3;
  }

  small {
    color: #b7ceca;
    display: block;
    font-size: 13px;
    margin-top: 2px;
  }

  > b {
    align-items: center;
    color: ${room.mint};
    display: flex;
    flex-shrink: 0;
    font-size: 14px;
    gap: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const ListingFoot = styled.span`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  grid-column: 1 / -1;
  margin-top: 6px;
`;

export const Dots = styled.span`
  display: inline-flex;
  gap: 4px;

  i {
    background: #ffffff26;
    border-radius: 50%;
    height: 9px;
    width: 9px;

    &[data-taken] {
      background: ${room.mint};
    }
  }
`;

export const Pill = styled.span<{$tone?: 'go' | 'quiet'}>`
  background: ${({$tone}) => ($tone === 'go' ? room.green : '#ffffff14')};
  border-radius: 99px;
  color: ${({$tone}) => ($tone === 'go' ? room.ink : '#d6e6e4')};
  font-size: 12px;
  font-weight: 750;
  line-height: 1;
  padding: 5px 9px;

  ${({$tone}) =>
    $tone === 'go' &&
    css`
      animation: ${beat} 1.6s ease-out infinite;
      box-shadow: 0 0 0 0 #3ddc97b3;

      @media (prefers-reduced-motion: reduce) {
        animation: none;
      }
    `}
`;

export const Empty = styled.p`
  && {
    background: #ffffff08;
    border: 1px dashed #2d4c50;
    border-radius: 16px;
    padding: 18px;
  }
`;

/* The table page */

export const Game = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr);
`;

export const Bar = styled.div`
  align-items: center;
  display: flex;
  gap: 6px 16px;
  justify-content: space-between;
  min-height: 36px;
  position: relative;

  /* A phone keeps the bar to one line: the way back becomes an arrow and the blinds are left to the table */
  @container poker (max-width: 520px) {
    gap: 8px;

    > a {
      min-width: 32px;

      span {
        display: none;
      }
    }
  }
`;

export const Title = styled.div`
  align-items: baseline;
  display: flex;
  flex: 1;
  gap: 2px 12px;
  min-width: 0;

  h1 {
    font-size: clamp(17px, 2.4cqw, 22px);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    color: ${room.mist};
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
  }

  @container poker (max-width: 700px) {
    span {
      display: none;
    }
  }
`;

export const Tools = styled.div`
  display: flex;
  gap: 6px;
`;

export const Tool = styled.button`
  align-items: center;
  background: #ffffff0f;
  border: 1px solid #ffffff24;
  border-radius: 10px;
  color: #d6e6e4;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  gap: 6px;
  height: 36px;
  justify-content: center;
  min-width: 36px;
  padding: 0 10px;

  &:enabled:not([aria-pressed='true']):hover {
    background: #ffffff1f;
    color: #fff;
  }

  &[aria-pressed='true'] {
    background: #3ddc9726;
    border-color: #3ddc9780;
    color: ${room.mint};
  }

  @container poker (max-width: 520px) {
    span {
      display: none;
    }
  }
`;

export const Confirm = styled.div`
  background: #0c2026;
  border: 1px solid #55767d;
  border-radius: 14px;
  box-shadow: 0 14px 40px #000b;
  display: grid;
  gap: 12px;
  padding: 14px;
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: min(100%, 300px);
  z-index: 30;

  p {
    color: #e6f1f0;
  }

  div {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }

  button {
    min-height: 38px;
    padding: 6px 14px;
  }
`;

export const Danger = styled(Button)`
  background: ${room.redDeep};
  border-color: #ff9ea3;
`;

export const TableWrap = styled.div`
  position: relative;
`;

/* Waiting for a hand */

export const Wait = styled.div`
  align-items: center;
  background: #021a14e6;
  border: 1px solid #ffffff2e;
  border-radius: 1.2em;
  box-shadow: 0 0.8em 2em #0008;
  display: grid;
  gap: 0.7em;
  justify-items: center;
  max-width: 27em;
  padding: 1.1em 1.4em;
  text-align: center;
  width: max-content;

  h2 {
    font-size: 1.3em;
  }

  p {
    color: #d5ede6;
    font-size: 1em;
    line-height: 1.4;
  }

  > div {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4em 0.8em;
    justify-content: center;
  }

  button {
    font-size: max(1em, 14px);
  }
`;

export const OpenSeat = styled.button`
  align-items: center;
  background: #03231b80;
  border: 1px dashed #ffffff59;
  border-radius: 99px;
  color: #d5ede6;
  display: flex;
  font: inherit;
  font-size: 0.92em;
  font-weight: 650;
  gap: 0.4em;
  height: 3.3em;
  justify-content: center;
  width: 100%;

  svg {
    height: 1.2em;
    width: 1.2em;
  }

  &:enabled:hover {
    background: #03231bcc;
    border-color: #fff;
    color: #fff;
  }

  &:disabled {
    cursor: default;
  }
`;

export const Search = styled.label`
  color: #d5e6e3;
  display: grid;
  font-size: 14px;
  gap: 8px;

  input {
    ${control};
    min-width: 0;
    width: 100%;

    &::placeholder {
      color: #96adb2;
    }
  }
`;

export const Row = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  min-height: 44px;

  > span:first-child {
    flex: none;
    height: 34px;
    width: 34px;
  }

  strong {
    color: #fff;
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  button {
    min-height: 36px;
    padding: 4px 14px;
  }
`;

export const Results = styled.div`
  color: #bdd0d1;
  display: grid;
  font-size: 14px;
  gap: 4px;
`;

/* Rules and hand rankings */

export const Rules = styled.details`
  border-top: 1px solid #2d4c50;
  padding: 18px 0 30px;

  > summary {
    color: ${room.mint};
    font-weight: 650;
    width: max-content;
  }
`;

export const RuleGrid = styled.div`
  display: grid;
  gap: 24px 32px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  margin-top: 16px;

  h3 {
    font-size: 16px;
    margin-bottom: 10px;
  }

  ol {
    color: #bdd0d1;
    display: grid;
    font-size: 15px;
    gap: 10px;
    line-height: 1.5;
    margin: 0;
    padding-left: 20px;
  }

  li::marker {
    color: ${room.mint};
    font-weight: 700;
  }

  b {
    color: #fff;
  }
`;

export const Ranks = styled.ol`
  && {
    display: grid;
    gap: 6px;
    list-style: none;
    margin: 0;
    padding: 0;
  }
`;

export const Rank = styled.li<{$current?: boolean}>`
  align-items: center;
  background: ${({$current}) => ($current ? '#3ddc9726' : '#ffffff08')};
  border: 1px solid ${({$current}) => ($current ? room.green : 'transparent')};
  border-radius: 12px;
  display: grid;
  gap: 2px 12px;
  grid-template-columns: auto minmax(0, 1fr);
  padding: 7px 10px;

  strong {
    color: #fff;
    font-size: 14px;
  }

  small {
    color: #a9c1bd;
    font-size: 12.5px;
    line-height: 1.35;
  }

  em {
    color: ${room.mint};
    font-size: 12px;
    font-style: normal;
    font-weight: 750;
    margin-left: 8px;
  }
`;

export const Minis = styled.span`
  display: flex;
  gap: 3px;
  grid-row: span 2;
`;

export const Mini = styled.span<{$kicker: boolean; $red: boolean}>`
  align-items: center;
  background: #fdfcf7;
  border-radius: 4px;
  box-shadow: 0 1px 2px #0006;
  color: ${({$red}) => ($red ? '#c8242f' : '#141c2b')};
  display: flex;
  flex-direction: column;
  font:
    700 12px/1 Georgia,
    serif;
  height: 36px;
  justify-content: center;
  opacity: ${({$kicker}) => ($kicker ? 0.38 : 1)};
  width: 26px;

  i {
    font-size: 13px;
    font-style: normal;
    line-height: 1;
  }
`;

// The site's dialog is drawn for light pages, so this one is recolored to match the card room
export const Dialog = styled(Modal)`
  background: ${room.nightSoft};
  border: 1px solid #2d4c50;
  color: #f6fbfa;
  color-scheme: dark;
  overflow: hidden;

  > div:first-child {
    border-bottom-color: #ffffff1f;
  }

  button[aria-label='Close'] {
    color: #d6e6e4;

    &:hover {
      background: #ffffff1f;
    }
  }
`;

export const Sheet = styled.div`
  max-height: min(76vh, 640px);
  overflow-y: auto;
  padding: 14px;
  width: min(92vw, 420px);
`;
