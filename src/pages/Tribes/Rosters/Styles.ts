import {Link} from 'react-router-dom';
import {ChevronRight} from 'lucide-react';
import styled, {css} from 'styled-components';

import UModal from 'components/Modal';
import {breakpoints} from 'styles';

import {Banner as UBanner, Button as UButton, Card as UCard, Spinner as USpinner} from '../Styles';
import {easing, fadeUp, fonts, palette, pop, pulse, shadows} from '../theme';

export * from '../Styles';

export type StatusTone = 'counting' | 'open' | 'quiet' | 'upcoming';

const STATUS: Record<StatusTone, {background: string; border: string; color: string}> = {
  counting: {background: palette.goldWash, border: '#efdcae', color: palette.goldDeep},
  open: {background: '#e8f2e6', border: '#cfe2cb', color: '#2a6248'},
  quiet: {background: '#f1ede2', border: palette.line, color: palette.muted},
  upcoming: {background: palette.skyWash, border: '#c7e0ee', color: '#24678c'},
};

export type ReceiptTone = 'done' | 'error' | 'quiet' | 'warning';

const RECEIPT: Record<ReceiptTone, {color: string; icon: string}> = {
  done: {color: '#2a6248', icon: palette.leaf},
  error: {color: palette.emberDeep, icon: palette.ember},
  quiet: {color: palette.muted, icon: palette.faint},
  warning: {color: palette.goldDeep, icon: palette.gold},
};

// Standings: the country that leads a measure is green and carries a trophy, every other country is plain gray.
// Gold stays out of the table because it reads as a warning next to green.
const STANDING = {
  lead: palette.leaf,
  leadInk: '#2a6248',
  leadLine: palette.mint,
  leadWash: '#e8f2e6',
  rest: '#a8a293',
};

// A country card's apply button and the form it opens
export const Apply = styled.div`
  display: grid;
  gap: 8px;
  margin-top: 16px;

  > button svg {
    transition: transform 0.2s ${easing.out};
  }

  > button[aria-expanded='true'] svg {
    transform: rotate(180deg);
  }

  @media (prefers-reduced-motion: reduce) {
    > button svg {
      transition: none;
    }
  }
`;

export const ApplyForm = styled.div`
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  padding: 0 14px 14px;

  > form {
    margin-top: 14px;
  }
`;

// What joining costs, said on one line above what the player agrees to
export const ApplyFee = styled.p`
  align-items: baseline;
  color: ${palette.muted};
  display: flex;
  font-size: 13px;
  gap: 12px;
  justify-content: space-between;
  margin: 0;

  > strong {
    color: ${palette.text};
    font-size: 15px;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
`;

// What applying leads to, said inside the form the player is about to send
export const ApplyNote = styled.p`
  align-items: flex-start;
  color: ${palette.muted};
  display: flex;
  font-size: 12.5px;
  gap: 7px;
  line-height: 1.5;
  margin: 0;

  > svg {
    color: ${palette.faint};
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

export const Ballot = styled.fieldset`
  border: 0;
  margin: 0;
  min-width: 0;
  padding: 0;
`;

export const BallotActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;

  @media (max-width: ${breakpoints.mini}) {
    flex-direction: column-reverse;

    > button {
      width: 100%;
    }
  }
`;

// Everything under the ballot's dark heading
export const BallotBody = styled.div`
  padding: 22px 24px 20px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 18px 16px 16px;
  }
`;

export const BallotEyebrow = styled.p<{$voted?: boolean}>`
  align-items: center;
  color: ${({$voted}) => ($voted ? palette.mint : palette.goldBright)};
  display: flex;
  flex-wrap: wrap;
  font-size: 11px;
  font-weight: 750;
  gap: 8px 12px;
  letter-spacing: 0.12em;
  margin: 0 0 12px;
  text-transform: uppercase;

  > span:first-child {
    align-items: center;
    display: inline-flex;
    gap: 6px;
  }
`;

// The bar the vote is cast from. It takes the color of what the ballot needs next: gold while a choice waits to be
// cast, green once the vote is recorded.
export const BallotFooter = styled.div<{$tone?: 'done' | 'ready'}>`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  justify-content: space-between;
  margin-top: 16px;
  min-height: 78px;
  padding: 14px 16px;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;

  ${({$tone}) =>
    $tone === 'ready' &&
    css`
      background: ${palette.goldWash};
      border-color: #e9cd8b;
    `}

  ${({$tone}) =>
    $tone === 'done' &&
    css`
      background: #f2f8ef;
      border-color: #cfe2cb;
    `}

  @media (max-width: ${breakpoints.mini}) {
    align-items: stretch;
    flex-direction: column;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// The dark heading of a ballot: the question, and how long is left to answer it. It is the one dark panel on the
// page while a vote is open, so it is what the eye lands on.
export const BallotHero = styled.div<{$voted?: boolean}>`
  align-items: center;
  background:
    radial-gradient(
      ellipse at 100% 0%,
      ${({$voted}) => ($voted ? 'rgba(167, 214, 180, 0.2)' : 'rgba(246, 200, 101, 0.26)')},
      transparent 58%
    ),
    linear-gradient(150deg, ${palette.forest} 0%, ${palette.ink} 100%);
  box-shadow: inset 0 3px 0 ${({$voted}) => ($voted ? palette.leaf : palette.gold)};
  color: #d7e6dc;
  display: grid;
  gap: 18px 28px;
  grid-template-columns: minmax(0, 1fr) auto;
  padding: 26px 26px 24px;

  h2 {
    color: ${palette.white};
    font-family: ${fonts.display};
    font-size: clamp(24px, 2.6vw, 32px);
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.15;
    margin: 0;
    overflow-wrap: anywhere;
  }

  p:not(:first-child) {
    color: rgba(255, 255, 255, 0.78);
    font-size: 14.5px;
    line-height: 1.6;
    margin: 10px 0 0;
    max-width: 60ch;
  }

  p strong {
    color: ${palette.white};
    font-weight: 650;
  }

  @media (max-width: 760px) {
    grid-template-columns: minmax(0, 1fr);
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 22px 16px 20px;
  }
`;

export const BallotLine = styled.li`
  align-items: center;
  border-bottom: 1px solid ${palette.lineSoft};
  display: flex;
  font-size: 13px;
  gap: 8px;
  min-width: 0;
  padding: 8px 0;

  > svg {
    color: ${palette.faint};
    flex-shrink: 0;
  }

  span {
    align-items: center;
    display: inline-flex;
    gap: 7px;
    min-width: 0;
  }

  strong {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const BallotState = styled.span<{$voted?: boolean}>`
  align-items: center;
  background: ${({$voted}) => ($voted ? 'rgba(167, 214, 180, 0.14)' : 'rgba(246, 200, 101, 0.16)')};
  border: 1px solid ${({$voted}) => ($voted ? 'rgba(167, 214, 180, 0.45)' : 'rgba(246, 200, 101, 0.5)')};
  border-radius: 999px;
  color: ${({$voted}) => ($voted ? palette.mint : palette.goldBright)};
  display: inline-flex;
  font-size: 10.5px;
  gap: 6px;
  letter-spacing: 0.08em;
  line-height: 1;
  padding: 5px 10px;
  white-space: nowrap;
`;

export const Ballots = styled.ul`
  column-gap: 24px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
`;

// The reminder on the overview while the viewer's country votes. Until the viewer has voted it is solid gold, the one
// bright band on a page of white and dark green cards.
export const Callout = styled(UBanner)<{$urgent?: boolean}>`
  align-items: center;

  ${({$urgent}) =>
    $urgent &&
    css`
      background: linear-gradient(120deg, #fbe7b1 0%, ${palette.goldBright} 52%, ${palette.gold} 100%);
      border-color: #c98f25;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.55),
        0 10px 28px -14px rgba(230, 170, 60, 0.9);
      color: #4a3608;
      gap: 14px;
      padding: 16px 20px;

      > svg {
        color: #2b1e05;
        margin-top: 0;
      }

      strong {
        color: #2b1e05;
        display: block;
        font-family: ${fonts.display};
        font-size: 19px;
        font-weight: 600;
        letter-spacing: -0.01em;
        line-height: 1.25;
        margin-bottom: 2px;
      }
    `}

  @media (max-width: ${breakpoints.mini}) {
    flex-wrap: wrap;

    > div {
      flex-basis: calc(100% - 38px);
    }

    > button {
      margin-left: 38px;
    }
  }
`;

// The time left to vote, beside the reminder's button
export const CalloutTime = styled.span`
  align-items: center;
  color: #2b1e05;
  display: inline-flex;
  flex-shrink: 0;
  font-feature-settings: 'tnum';
  font-size: 13px;
  font-weight: 700;
  gap: 7px;
  white-space: nowrap;

  &::before {
    animation: ${pulse} 1.6s ease-in-out infinite;
    background: ${palette.emberDeep};
    border-radius: 50%;
    box-shadow: 0 0 0 3px rgba(165, 58, 36, 0.2);
    content: '';
    height: 7px;
    width: 7px;
  }

  @media (max-width: ${breakpoints.mini}) {
    margin-left: 38px;
  }

  @media (prefers-reduced-motion: reduce) {
    &::before {
      animation: none;
    }
  }
`;

// A choice that has not been cast yet is gold, like the button that casts it. The recorded vote is green.
export const Candidate = styled.label<{$draft?: boolean}>`
  cursor: pointer;
  display: block;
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
    background: ${({$draft}) => ($draft ? palette.goldWash : '#f2f8ef')};
    border-color: ${({$draft}) => ($draft ? palette.gold : palette.moss)};
    box-shadow: 0 0 0 1px ${({$draft}) => ($draft ? palette.gold : palette.moss)};
  }

  input:checked + span [data-mark] {
    background: ${({$draft}) => ($draft ? palette.gold : palette.moss)};
    border-color: ${({$draft}) => ($draft ? palette.gold : palette.moss)};
    color: ${({$draft}) => ($draft ? '#2b1e05' : palette.white)};
  }

  input:checked + span [data-mark] svg {
    animation: ${pop} 0.28s ${easing.spring} both;
    opacity: 1;
  }

  input:focus-visible + span {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }

  input:disabled + span {
    opacity: 0.55;
  }

  &:hover input:enabled:not(:checked) + span {
    border-color: #cfc6ae;
    box-shadow: ${shadows.card};
    transform: translateY(-1px);
  }

  &:hover input:enabled:not(:checked) + span [data-mark] {
    border-color: ${palette.gold};
  }

  @media (prefers-reduced-motion: reduce) {
    input:checked + span [data-mark] svg {
      animation: none;
    }

    &:hover input:enabled:not(:checked) + span {
      transform: none;
    }
  }
`;

export const CandidateBody = styled.span`
  align-items: center;
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 14px;
  display: flex;
  gap: 12px;
  height: 100%;
  min-height: 70px;
  padding: 12px 14px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.15s ease;

  > span:nth-child(2) {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    font-size: 14.5px;
    font-weight: 650;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const Candidates = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fill, minmax(min(230px, 100%), 1fr));
`;

export const CapitalLink = styled(Link)`
  align-items: center;
  border-radius: 3px;
  color: ${palette.moss};
  display: inline-flex;
  font-size: inherit;
  gap: 4px;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid ${palette.sky};
    outline-offset: 3px;
  }
`;

// The player picked for an invitation. It takes the search field's place and its height, so nothing below moves.
export const Chosen = styled.div<{$blocked?: boolean}>`
  align-items: center;
  background: ${({$blocked}) => ($blocked ? palette.goldWash : '#f3f8f1')};
  border: 1px solid ${({$blocked}) => ($blocked ? '#efdcae' : '#cfe2cb')};
  border-radius: 12px;
  display: flex;
  gap: 11px;
  min-height: 56px;
  padding: 7px 8px 7px 10px;

  > div {
    flex: 1;
    min-width: 0;
  }

  a {
    color: ${palette.text};
    display: block;
    font-size: 14px;
    font-weight: 700;
    overflow: hidden;
    text-decoration: none;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  a:hover {
    text-decoration: underline;
  }

  a:focus-visible {
    border-radius: 4px;
    box-shadow: ${shadows.focus};
    outline: none;
  }

  small {
    align-items: center;
    color: ${({$blocked}) => ($blocked ? palette.goldDeep : '#2a6248')};
    display: flex;
    font-size: 12px;
    font-weight: 600;
    gap: 5px;
    line-height: 1.35;
    margin-top: 1px;
  }

  small svg {
    flex-shrink: 0;
  }
`;

// One citizen on a country's card: a row that opens their profile
export const Citizen = styled(Link)`
  align-items: center;
  border-radius: 10px;
  color: ${palette.text};
  display: flex;
  gap: 10px;
  margin: 0 -8px;
  min-height: 40px;
  padding: 5px 8px;
  text-decoration: none;
  transition: background 0.15s ease;

  &:hover {
    background: ${palette.sand};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }
`;

// Says the row opens somewhere, and only shows on the row being pointed at
export const CitizenGo = styled(ChevronRight)`
  color: ${palette.faint};
  flex-shrink: 0;
  margin-right: -4px;
  opacity: 0;
  transition:
    opacity 0.15s ease,
    transform 0.15s ${easing.out};

  ${Citizen}:hover &,
  ${Citizen}:focus-visible & {
    opacity: 1;
    transform: translateX(2px);
  }

  @media (hover: none) {
    opacity: 1;
  }
`;

export const CitizenLeader = styled.span`
  align-items: center;
  color: ${palette.goldDeep};
  display: inline-flex;
  gap: 3px;
`;

export const CitizenName = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  font-size: 13.5px;
  font-weight: 650;
  line-height: 1.25;
  min-width: 0;

  > span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

// Under the name: the leader, and the viewer's own row
export const CitizenRole = styled.small`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  font-size: 11px;
  font-weight: 600;
  gap: 3px;
`;

// What the citizen holds in TNB, with the coin
export const CitizenTnb = styled.span`
  align-items: center;
  color: ${palette.text};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  gap: 5px;

  img {
    border-radius: 50%;
    height: 14px;
    width: 14px;
  }
`;

// On a country's card the list is set off from the facts above it by a line. The town hall's card is the list.
export const Citizens = styled.div<{$framed: boolean}>`
  border-top: ${({$framed}) => ($framed ? `1px solid ${palette.lineSoft}` : 'none')};
  margin-top: ${({$framed}) => ($framed ? '14px' : '8px')};
  padding-top: ${({$framed}) => ($framed ? '10px' : 0)};

  ul {
    display: flex;
    flex-direction: column;
    gap: 2px;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  li {
    align-items: center;
    display: flex;
    gap: 8px;
  }

  li > a {
    flex: 1;
    min-width: 0;
  }
`;

// Names the two columns once, above the rows
export const CitizensHead = styled.div`
  color: ${palette.faint};
  display: flex;
  font: 700 10.5px/1 ${fonts.ui};
  justify-content: space-between;
  letter-spacing: 0.08em;
  margin-bottom: 6px;
  padding-right: 19px;
  text-transform: uppercase;
`;

export const CompareBar = styled.span`
  background: ${palette.lineSoft};
  border-radius: 999px;
  display: block;
  height: 5px;
  margin-top: 5px;
  overflow: hidden;
  width: 100%;

  span {
    background: ${STANDING.rest};
    border-radius: inherit;
    display: block;
    height: 100%;
    transition: width 0.5s ${easing.out};
  }
`;

export const CompareCountry = styled.span`
  align-items: center;
  display: flex;
  gap: 10px;
  min-width: 0;

  > span:last-child {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    font-size: 14px;
    font-weight: 750;
    white-space: nowrap;
  }

  small {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  small > span {
    font-size: 10px;
    padding: 3px 7px;
  }
`;

export const CompareRow = styled.tr<{$mine: boolean}>`
  background: ${({$mine}) => ($mine ? palette.sand : 'transparent')};

  > td,
  > th {
    border-top: 1px solid ${palette.lineSoft};
    padding: 10px 10px;
    text-align: left;
    vertical-align: middle;
  }

  /* The country stays in view while the numbers scroll sideways on a narrow screen */
  > th {
    background: ${({$mine}) => ($mine ? palette.sand : palette.white)};
    border-radius: ${({$mine}) => ($mine ? '12px 0 0 12px' : 0)};
    left: 0;
    padding-left: 8px;
    position: sticky;
    z-index: 1;
  }

  > td:last-child {
    border-radius: ${({$mine}) => ($mine ? '0 12px 12px 0' : 0)};
  }
`;

export const CompareScroll = styled.div`
  margin: 14px 0 10px;
  overflow-x: auto;
  padding-top: 3px;
`;

export const CompareTable = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  font-size: 13px;
  min-width: 640px;
  width: 100%;

  thead th {
    color: ${palette.faint};
    font-size: 11px;
    font-weight: 750;
    letter-spacing: 0.08em;
    padding: 0 10px 8px;
    text-align: left;
    text-transform: uppercase;
    white-space: nowrap;
  }

  thead th:first-child {
    background: ${palette.white};
    left: 0;
    padding-left: 42px;
    position: sticky;
    z-index: 1;
  }
`;

export const CompareValue = styled.span<{$top: boolean}>`
  display: flex;
  flex-direction: column;
  min-width: 70px;

  > span:first-child {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 14px;
    font-weight: 750;
  }

  > span:first-child small {
    color: ${palette.faint};
    font-size: 12px;
    font-weight: 600;
  }

  > small {
    color: ${palette.moss};
    font-size: 11.5px;
    font-weight: 650;
    margin-top: 4px;
  }

  ${CompareBar} span {
    background: ${({$top}) => ($top ? STANDING.lead : STANDING.rest)};
  }
`;

// The trophy beside the number that leads its column
export const Lead = styled.span`
  color: ${STANDING.leadInk};
  display: inline-block;
  margin-left: 5px;
  vertical-align: -1px;

  svg {
    display: block;
  }
`;

export const CountryHead = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 16px 20px;

  h2 {
    font-size: 24px !important;
    margin: 0 !important;
  }

  @media (max-width: ${breakpoints.mini}) {
    h2 {
      font-size: 20px !important;
    }
  }
`;

export const CountryName = styled.div`
  flex: 1 1 220px;
  min-width: 0;
`;

export const CountryTitle = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;

  h2 {
    font-size: 17px !important;
    margin: 0 !important;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
  }
`;

// How long is left to vote, on the ballot's dark heading
export const Deadline = styled.div<{$urgent?: boolean}>`
  backdrop-filter: blur(6px);
  background: rgba(13, 31, 26, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  display: grid;
  gap: 5px;
  min-width: 190px;
  padding: 12px 16px 13px;

  > span {
    color: rgba(255, 255, 255, 0.62);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  strong {
    align-items: center;
    color: ${({$urgent}) => ($urgent ? palette.goldBright : palette.white)};
    display: flex;
    font-feature-settings: 'tnum';
    font-size: 26px;
    font-weight: 700;
    gap: 8px;
    letter-spacing: -0.02em;
    line-height: 1.15;
    white-space: nowrap;
  }

  small {
    color: rgba(255, 255, 255, 0.7);
    font-size: 12px;
    line-height: 1.4;
  }

  @media (max-width: 760px) {
    justify-self: start;
  }

  @media (max-width: ${breakpoints.mini}) {
    justify-self: stretch;

    strong {
      font-size: 24px;
    }
  }
`;

export const Disclosure = styled.details`
  border-top: 1px solid ${palette.lineSoft};
  margin-top: 16px;
  padding-top: 12px;

  > summary {
    align-items: center;
    border-radius: 8px;
    color: ${palette.moss};
    cursor: pointer;
    display: flex;
    font-size: 13px;
    font-weight: 650;
    gap: 6px;
    list-style: none;
    padding: 4px 0;
    width: fit-content;
  }

  > summary::-webkit-details-marker {
    display: none;
  }

  > summary svg {
    transition: transform 0.2s ${easing.out};
  }

  > summary:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[open] > summary svg {
    transform: rotate(180deg);
  }

  @media (prefers-reduced-motion: reduce) {
    > summary svg {
      transition: none;
    }
  }
`;

export const ElectionHead = styled.div`
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
  justify-content: space-between;

  h2 {
    font-size: 21px !important;
    margin: 0 0 6px !important;
  }
`;

// A country's election card. While the country votes it stands out from the cards around it, and a link to the
// ballot lands with its heading clear of the pinned navigation.
export const ElectionPanel = styled(UCard)<{$live?: boolean}>`
  scroll-margin-top: 84px;

  ${({$live}) =>
    $live &&
    css`
      border-color: rgba(23, 68, 58, 0.3);
      box-shadow: ${shadows.lifted};
    `}
`;

export const Fact = styled.div`
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  min-width: 0;
  padding: 10px 14px;

  > span {
    color: ${palette.faint};
    display: block;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    margin-bottom: 4px;
    text-transform: uppercase;
  }

  > strong {
    align-items: center;
    color: ${palette.text};
    display: flex;
    font-size: 14px;
    font-weight: 650;
    gap: 8px;
    min-width: 0;
  }
`;

export const Facts = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
  margin-top: 18px;
`;

// A rule that holds for every country card below, said once under the section title
export const GroupNote = styled.p`
  align-items: flex-start;
  color: ${palette.muted};
  display: flex;
  flex-basis: 100%;
  font-size: 13px;
  gap: 8px;
  line-height: 1.55;
  margin: 0;

  > svg {
    color: ${palette.faint};
    flex-shrink: 0;
    margin-top: 3px;
  }
`;

export const GroupTitle = styled.div`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  justify-content: space-between;
  margin: 6px 2px 12px;

  h2 {
    color: ${palette.text};
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.02em;
    margin: 0;
  }
`;

// Who leads now and who would lead if the vote passes, side by side with an arrow between them
export const Handover = styled.div`
  align-items: stretch;
  display: grid;
  gap: 10px 14px;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);

  > svg {
    align-self: center;
    color: ${palette.faint};
  }

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: minmax(0, 1fr);

    > svg {
      justify-self: center;
      transform: rotate(90deg);
    }
  }
`;

export const HandoverPerson = styled.div<{$proposed?: boolean}>`
  align-items: center;
  background: ${({$proposed}) => ($proposed ? '#f2f8ef' : palette.paper)};
  border: 1px solid ${({$proposed}) => ($proposed ? '#cfe2cb' : palette.line)};
  border-radius: 14px;
  display: flex;
  gap: 12px;
  min-width: 0;
  padding: 12px 14px;

  > div {
    min-width: 0;
  }

  small {
    color: ${({$proposed}) => ($proposed ? '#2a6248' : palette.muted)};
    display: block;
    font-size: 10.5px;
    font-weight: 750;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-size: 16px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const Invite = styled.form`
  display: grid;
  gap: 16px;
  margin-top: 4px;

  fieldset {
    border: 0;
    display: grid;
    gap: 16px;
    margin: 0;
    min-width: 0;
    padding: 0;
  }
`;

// What the invitation will say. Every row is always there, so picking a player or a payer never changes its size.
export const InviteSummary = styled.dl`
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  display: grid;
  font-size: 13px;
  gap: 9px 14px;
  grid-template-columns: max-content minmax(0, 1fr);
  margin: 0;
  padding: 13px 14px;

  dt {
    color: ${palette.muted};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    padding-top: 2px;
    text-transform: uppercase;
  }

  dd {
    color: ${palette.text};
    font-weight: 650;
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  dd small {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.45;
  }

  dd[data-tone='warn'],
  dd[data-tone='warn'] small {
    color: ${palette.goldDeep};
  }
`;

export const LeaderName = styled.span`
  align-items: center;
  display: inline-flex;
  gap: 8px;
  min-width: 0;

  > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const Mark = styled.span`
  align-items: center;
  border: 2px solid ${palette.line};
  border-radius: 50%;
  display: inline-flex;
  flex-shrink: 0;
  height: 24px;
  justify-content: center;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;
  width: 24px;

  svg {
    opacity: 0;
  }
`;

// A line under a control that is always there, so a warning swaps its words instead of pushing the form down
export const Note = styled.p<{$tone?: 'plain' | 'warn'}>`
  align-items: flex-start;
  color: ${({$tone}) => ($tone === 'warn' ? palette.goldDeep : palette.muted)};
  display: flex;
  font-size: 12px;
  font-weight: ${({$tone}) => ($tone === 'warn' ? 600 : 500)};
  gap: 6px;
  line-height: 1.5;
  margin: 0;
  min-height: 36px;

  > svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

export const Option = styled.li<{$active?: boolean}>`
  align-items: center;
  background: ${({$active}) => ($active ? palette.sand : 'transparent')};
  border-radius: 9px;
  cursor: pointer;
  display: flex;
  gap: 10px;
  padding: 7px 9px;

  > div {
    flex: 1;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-size: 13.5px;
    font-weight: 650;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: #2a6248;
    display: block;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.4;
  }

  &[aria-disabled='true'] {
    cursor: not-allowed;
  }

  &[aria-disabled='true'] strong,
  &[aria-disabled='true'] small {
    color: ${palette.muted};
  }

  &[aria-disabled='true'] > span:first-child {
    filter: grayscale(1);
    opacity: 0.6;
  }
`;

// Floats over the form, so results arriving never move the page
export const Options = styled.div`
  background: ${palette.white};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  box-shadow: ${shadows.lifted};
  left: 0;
  max-height: 296px;
  overflow-y: auto;
  padding: 5px;
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 30;

  ul {
    display: grid;
    gap: 1px;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  p {
    color: ${palette.muted};
    font-size: 13px;
    line-height: 1.5;
    margin: 0;
    padding: 9px 10px;
  }
`;

export const Placing = styled.span<{$first: boolean; $none: boolean}>`
  background: ${({$first}) => ($first ? STANDING.leadWash : palette.paper)};
  border: 1px solid ${({$first}) => ($first ? STANDING.leadLine : palette.line)};
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;

  strong {
    align-items: center;
    color: ${({$first, $none}) => {
      if ($none) return palette.faint;
      return $first ? STANDING.leadInk : palette.text;
    }};
    display: flex;
    font-family: ${fonts.display};
    gap: 6px;
    font-size: ${({$none}) => ($none ? '16px' : '20px')};
    font-weight: 700;
    line-height: 24px;
    white-space: nowrap;
  }

  span {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 650;
  }
`;

// Marks the player's own row in the standings without a color that could read as a rank or a warning
export const YourCountry = styled.span`
  align-items: center;
  background: ${palette.forest};
  border: 1px solid ${palette.forest};
  border-radius: 999px;
  color: ${palette.white};
  display: inline-flex;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
  white-space: nowrap;
`;

export const Placings = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
  margin: 14px 0 4px;
`;

// The first place is green and the next two are shaded. The rest are plain numbers.
const rankBackground = (place: number) => {
  if (place === 1) return STANDING.leadInk;
  return place <= 3 ? palette.dune : 'transparent';
};

export const Rank = styled.span<{$place: number}>`
  align-items: center;
  background: ${({$place}) => rankBackground($place)};
  border-radius: 50%;
  color: ${({$place}) => ($place === 1 ? palette.white : palette.muted)};
  display: inline-flex;
  font-feature-settings: 'tnum';
  font-size: 12px;
  flex-shrink: 0;
  font-weight: 800;
  height: 24px;
  justify-content: center;
  width: 24px;
`;

export const Receipt = styled.p<{$tone: ReceiptTone}>`
  align-items: flex-start;
  color: ${({$tone}) => RECEIPT[$tone].color};
  display: flex;
  font-size: 13.5px;
  font-weight: 550;
  gap: 9px;
  line-height: 1.5;
  margin: 0;
  min-width: 0;

  > svg {
    color: ${({$tone}) => RECEIPT[$tone].icon};
    flex-shrink: 0;
    margin-top: 1px;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12.5px;
    font-weight: 450;
    margin-top: 2px;
  }
`;

// Announces each change to the viewer's ballot status without moving focus
export const ReceiptRegion = styled.div`
  flex: 1 1 260px;
  min-width: 0;

  @media (max-width: ${breakpoints.mini}) {
    flex: none;
  }
`;

// The scrolling part of the removal question. Its buttons stay in view below it.
export const RemovalBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 18px 20px 20px;

  section {
    min-width: 0;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 16px;
  }
`;

// The one button of the game that takes something away for good, so it is the only solid red one
export const RemovalConfirm = styled(UButton)`
  background: linear-gradient(180deg, ${palette.ember} 0%, ${palette.emberDeep} 100%);
  border-color: ${palette.emberDeep};
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 1px 2px rgba(13, 31, 26, 0.25);
  color: ${palette.white};
`;

export const RemovalEffects = styled.dl`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;

  > div {
    background: ${palette.white};
    border: 1px solid ${palette.lineSoft};
    border-radius: 10px;
    padding: 9px 11px 10px;
  }

  // The last fact has the longest name, so it takes the room the grid has left
  > div:last-child {
    grid-column: span 2;
  }

  dt {
    color: ${palette.muted};
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1.35;
  }

  dd {
    align-items: center;
    color: ${palette.faint};
    display: flex;
    flex-wrap: wrap;
    font-size: 13.5px;
    font-variant-numeric: tabular-nums;
    gap: 2px 6px;
    margin: 3px 0 0;
  }

  dd strong {
    color: ${palette.text};
    font-weight: 700;
  }

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const RemovalEmpty = styled.p`
  background: ${palette.white};
  border: 1px dashed ${palette.line};
  border-radius: 12px;
  color: ${palette.muted};
  font-size: 13px;
  line-height: 1.55;
  margin: 0;
  padding: 12px 14px;
`;

export const RemovalFate = styled.span<{$tone: 'ember' | 'green'}>`
  background: ${({$tone}) => ($tone === 'ember' ? palette.emberWash : '#e8f2e6')};
  border-radius: 999px;
  color: ${({$tone}) => ($tone === 'ember' ? palette.emberDeep : '#2a6248')};
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  padding: 5px 9px;
  white-space: nowrap;
`;

export const RemovalFooter = styled.div`
  background: ${palette.white};
  border-radius: 0 0 20px 20px;
  border-top: 1px solid ${palette.line};
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
  padding: 14px 20px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 12px 16px;

    > button {
      flex: 1 1 140px;
    }
  }
`;

export const RemovalGoods = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    align-items: center;
    background: ${palette.white};
    border: 1px solid rgba(28, 43, 37, 0.08);
    border-radius: 999px;
    color: ${palette.text};
    display: inline-flex;
    font-size: 12.5px;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    gap: 5px;
    padding: 4px 11px 4px 5px;
  }

  strong {
    font-weight: 750;
  }
`;

export const RemovalHeading = styled.h3<{$tone?: 'ember' | 'green'}>`
  align-items: center;
  color: ${({$tone}) => ({ember: palette.emberDeep, green: '#2a6248', none: palette.goldDeep})[$tone ?? 'none']};
  display: flex;
  font-size: 11px;
  font-weight: 750;
  gap: 6px;
  letter-spacing: 0.1em;
  line-height: 1.3;
  margin: 0 0 9px;
  text-transform: uppercase;
`;

export const RemovalJob = styled.li`
  align-items: center;
  display: flex;
  gap: 11px;
  padding: 10px 12px;

  & + & {
    border-top: 1px solid ${palette.lineSoft};
  }

  > div {
    flex: 1;
    min-width: 0;
  }

  strong {
    align-items: center;
    color: ${palette.text};
    display: flex;
    flex-wrap: wrap;
    font-size: 13.5px;
    font-weight: 650;
    gap: 4px 8px;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12.5px;
    line-height: 1.5;
    margin-top: 2px;
  }

  // On a phone the sentence takes the row's full width and what happens to the materials sits under it
  @media (max-width: ${breakpoints.mini}) {
    flex-wrap: wrap;
    gap: 6px 11px;

    > div {
      flex-basis: calc(100% - 41px);
    }

    > span {
      margin-left: 41px;
    }
  }
`;

export const RemovalKind = styled.span`
  background: #f1ede2;
  border-radius: 999px;
  color: ${palette.muted};
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.06em;
  line-height: 1;
  padding: 4px 7px;
  text-transform: uppercase;
`;

// The row's Remove button keeps its size while the server is asked: the word makes way for the spinner in place
export const RemovalLabel = styled.span<{$busy: boolean}>`
  visibility: ${({$busy}) => ($busy ? 'hidden' : 'visible')};
`;

export const RemovalLead = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;

  p {
    color: ${palette.muted};
    font-size: 13.5px;
    line-height: 1.55;
    margin: 0;
  }

  p strong {
    color: ${palette.text};
  }
`;

export const RemovalLedger = styled.section<{$tone: 'ember' | 'green'}>`
  background: ${({$tone}) => ($tone === 'ember' ? palette.emberWash : '#eef5ec')};
  border: 1px solid ${({$tone}) => ($tone === 'ember' ? '#f3cdc2' : '#cfe2cb')};
  border-radius: 12px;
  padding: 12px 14px 13px;

  p {
    color: ${palette.muted};
    font-size: 12.5px;
    line-height: 1.5;
    margin: 0;
  }

  ul + p {
    margin-top: 9px;
  }
`;

export const RemovalLedgers = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// The shared modal, dressed for the game. Its last child holds everything under the title bar: it becomes a column so
// the body can scroll while the buttons stay put.
export const RemovalModal = styled(UModal)`
  background: ${palette.paper};
  color: ${palette.text};
  font-family: ${fonts.ui};
  max-height: calc(100dvh - 24px);
  width: 580px;

  > div:last-child {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
`;

export const RemovalNote = styled.p`
  color: ${palette.faint};
  font-size: 12px;
  line-height: 1.55;
  margin: 0;
`;

export const RemovalRules = styled(UBanner)`
  animation: none;
  font-size: 13px;
`;

export const RemovalSpinner = styled(USpinner)`
  color: inherit;
`;

export const RemovalWaiting = styled(USpinner)`
  color: inherit;
  left: calc(50% - 7px);
  position: absolute;
  top: calc(50% - 7px);
`;

export const RemovalWork = styled.ul`
  background: ${palette.white};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Request = styled.li`
  border-bottom: 1px solid ${palette.lineSoft};
  display: grid;
  gap: 10px;
  padding: 14px 0;

  &:first-child {
    padding-top: 4px;
  }

  &:last-child {
    border-bottom: 0;
    padding-bottom: 2px;
  }
`;

export const RequestHead = styled.div`
  align-items: center;
  display: flex;
  gap: 11px;
  min-width: 0;

  > div {
    flex: 1;
    min-width: 0;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-size: 14px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12.5px;
    line-height: 1.5;
    margin-top: 1px;
  }
`;

export const RequestNote = styled.p`
  align-items: flex-start;
  background: ${palette.goldWash};
  border-radius: 10px;
  color: ${palette.goldDeep};
  display: flex;
  font-size: 12.5px;
  font-weight: 600;
  gap: 7px;
  line-height: 1.5;
  margin: 0;
  padding: 8px 10px;

  > svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

export const Requests = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Rules = styled.ul`
  color: ${palette.muted};
  display: grid;
  font-size: 13px;
  gap: 6px;
  line-height: 1.55;
  margin: 10px 0 0;
  padding-left: 18px;
`;

export const Schedule = styled.ol`
  display: grid;
  gap: 2px;
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const ScheduleItem = styled.li<{$current?: boolean}>`
  align-items: center;
  background: ${({$current}) => ($current ? palette.paper : 'transparent')};
  border: 1px solid ${({$current}) => ($current ? palette.line : 'transparent')};
  border-radius: 12px;
  display: grid;
  font-size: 13px;
  gap: 4px 12px;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  padding: 8px 10px;

  > span:first-child {
    align-items: center;
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 50%;
    color: ${palette.muted};
    display: inline-flex;
    font-size: 12px;
    font-weight: 700;
    height: 28px;
    justify-content: center;
    width: 28px;
  }

  small {
    color: ${palette.faint};
    display: block;
    font-size: 12px;
  }

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: 28px minmax(0, 1fr);

    > :last-child {
      grid-column: 2;
      justify-self: start;
    }
  }
`;

// The username field of an invitation. Its results float under it.
export const Search = styled.div`
  position: relative;

  > svg {
    color: ${palette.faint};
    left: 14px;
    pointer-events: none;
    position: absolute;
    top: 50%;
    translate: 0 -50%;
  }

  input {
    background: ${palette.white};
    border: 1px solid ${palette.line};
    border-radius: 12px;
    color: ${palette.text};
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    min-height: 56px;
    outline: none;
    padding: 9px 40px 9px 42px;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;
    width: 100%;
  }

  input::placeholder {
    color: ${palette.faint};
    font-weight: 400;
  }

  input:hover:enabled {
    border-color: #cfc6ae;
  }

  input:focus-visible {
    border-color: ${palette.gold};
    box-shadow: ${shadows.focus};
  }

  input:disabled {
    background: ${palette.sand};
    cursor: not-allowed;
  }

  > span {
    position: absolute;
    right: 14px;
    top: 50%;
    translate: 0 -50%;
  }
`;

export const Secret = styled.div`
  align-items: flex-start;
  background: ${palette.skyWash};
  border: 1px solid #c7e0ee;
  border-radius: 12px;
  color: #24678c;
  display: flex;
  font-size: 13px;
  gap: 10px;
  line-height: 1.55;
  margin: 16px 0 18px;
  padding: 11px 14px;

  > svg {
    flex-shrink: 0;
    margin-top: 2px;
  }

  strong {
    font-weight: 700;
  }
`;

// The promise that a ballot is secret, said quietly under the ballot itself
export const SecretNote = styled.p`
  align-items: flex-start;
  color: ${palette.muted};
  display: flex;
  font-size: 12.5px;
  gap: 8px;
  line-height: 1.55;
  margin: 14px 2px 0;

  > svg {
    color: ${palette.faint};
    flex-shrink: 0;
    margin-top: 2px;
  }

  strong {
    color: ${palette.text};
    font-weight: 650;
  }
`;

export const Section = styled.h3`
  align-items: center;
  color: ${palette.muted} !important;
  display: flex;
  font-size: 11px !important;
  font-weight: 750 !important;
  gap: 8px;
  justify-content: space-between;
  letter-spacing: 0.1em !important;
  margin: 22px 0 10px !important;
  text-transform: uppercase;

  small {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: none;
  }
`;

// The one election schedule every country shares, shown once for players without a country
export const SharedElection = styled.div`
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 14px;
  display: grid;
  gap: 8px;
  margin: 0 0 12px;
  padding: 14px 16px;

  &:last-child {
    margin-bottom: 0;
  }

  > div:first-child {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    justify-content: space-between;

    > p {
      margin: 0;
    }
  }
`;

// The viewer's election beside the citizen list on wide screens, above it on narrow ones
export const SortButton = styled.button`
  align-items: center;
  background: none;
  border: 0;
  border-radius: 6px;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  gap: 4px;
  letter-spacing: inherit;
  margin: -3px -5px;
  padding: 3px 5px;
  text-transform: inherit;

  &:hover {
    color: ${palette.text};
  }

  &:focus-visible {
    box-shadow: ${shadows.focus};
    outline: none;
  }

  &[aria-pressed='true'] {
    color: ${palette.forest};
  }
`;

export const Split = styled.div`
  align-items: start;
  display: grid;
  gap: 18px;
  grid-template-columns: minmax(0, 1.7fr) minmax(300px, 1fr);

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// How a player gets into a tournament, one stage per row
export const Stage = styled.li<{$now?: boolean}>`
  align-items: flex-start;
  display: flex;
  gap: 12px;

  > span:first-child {
    align-items: center;
    background: ${({$now}) => ($now ? palette.moss : palette.sand)};
    border: 1px solid ${({$now}) => ($now ? palette.moss : palette.line)};
    border-radius: 50%;
    color: ${({$now}) => ($now ? palette.white : palette.muted)};
    display: inline-flex;
    flex-shrink: 0;
    font-size: 12px;
    font-weight: 700;
    height: 26px;
    justify-content: center;
    width: 26px;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-size: 13.5px;
    line-height: 1.4;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12.5px;
    line-height: 1.55;
    margin-top: 1px;
  }
`;

export const Stages = styled.ol`
  display: grid;
  gap: 12px;
  list-style: none;
  margin: 16px 0;
  padding: 0;
`;

export const Status = styled.span<{$tone: StatusTone}>`
  align-items: center;
  background: ${({$tone}) => STATUS[$tone].background};
  border: 1px solid ${({$tone}) => STATUS[$tone].border};
  border-radius: 999px;
  color: ${({$tone}) => STATUS[$tone].color};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  gap: 7px;
  line-height: 1;
  padding: 7px 12px;
  white-space: nowrap;
`;

export const Summary = styled.dl`
  align-items: center;
  display: grid;
  font-size: 13px;
  gap: 9px 14px;
  grid-template-columns: max-content minmax(0, 1fr);
  margin: 16px 0 0;

  dt {
    color: ${palette.faint};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  dd {
    align-items: center;
    color: ${palette.text};
    display: flex;
    flex-wrap: wrap;
    gap: 6px 8px;
    margin: 0;
    min-width: 0;
  }
`;

export const Tag = styled.span<{$tone?: 'ember' | 'gold' | 'green' | 'neutral'}>`
  align-items: center;
  border-radius: 999px;
  display: inline-flex;
  font-size: 10.5px;
  font-weight: 700;
  gap: 4px;
  letter-spacing: 0.03em;
  line-height: 1;
  padding: 4px 7px;
  white-space: nowrap;

  ${({$tone = 'neutral'}) =>
    ({
      ember: css`
        background: ${palette.emberWash};
        color: ${palette.emberDeep};
      `,
      gold: css`
        background: ${palette.goldWash};
        color: ${palette.goldDeep};
      `,
      green: css`
        background: #e8f2e6;
        color: #2a6248;
      `,
      neutral: css`
        background: #f1ede2;
        color: ${palette.muted};
      `,
    })[$tone]}
`;

export const Tags = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
`;

export const Tally = styled.ol`
  container-type: inline-size;
  display: grid;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const TallyRow = styled.li<{$winner?: boolean}>`
  align-items: center;
  display: grid;
  font-size: 13px;
  gap: 12px;
  grid-template-columns: minmax(0, 180px) minmax(0, 1fr) auto;

  > span:first-child {
    align-items: center;
    display: inline-flex;
    font-weight: ${({$winner}) => ($winner ? 700 : 550)};
    gap: 8px;
    min-width: 0;
  }

  > span:first-child > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  > strong {
    font-feature-settings: 'tnum';
    font-weight: 700;
    min-width: 54px;
    text-align: right;
  }

  @container (max-width: 420px) {
    grid-template-columns: minmax(0, 1fr) auto;

    > div {
      grid-column: 1 / -1;
      grid-row: 2;
    }
  }
`;

export const TallyBar = styled.div<{$value: number; $winner?: boolean}>`
  background: #ece6d6;
  border-radius: 999px;
  height: 8px;
  overflow: hidden;

  &::after {
    animation: ${fadeUp} 0.5s ${easing.out} both;
    background: ${({$winner}) => ($winner ? palette.gold : palette.leaf)};
    border-radius: inherit;
    content: '';
    display: block;
    height: 100%;
    width: ${({$value}) => Math.max(4, $value)}%;
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      animation: none;
    }
  }
`;

// Another country's card in its town hall, kept to the width it has among the other countries
export const Visit = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 560px;
`;

// One of the three things a vote takes, with where the viewer is among them
// One of the three numbers under the meter: for, not voted, against
export const VoteCount = styled.div<{$tone: 'against' | 'for' | 'waiting'}>`
  min-width: 0;

  dt {
    align-items: center;
    color: ${palette.muted};
    display: inline-flex;
    font-size: 10.5px;
    font-weight: 750;
    gap: 6px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  dt::before {
    background: ${({$tone}) => ({against: palette.ember, for: palette.leaf, waiting: '#d8d0bb'})[$tone]};
    border-radius: 50%;
    content: '';
    height: 8px;
    width: 8px;
  }

  dd {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.2;
    margin: 2px 0 0;
  }

  dd small {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0;
    line-height: 1.4;
  }
`;

export const VoteCounts = styled.dl`
  display: grid;
  gap: 8px 12px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 10px 0 0;

  > div:nth-child(2) {
    text-align: center;
  }

  > div:nth-child(3) {
    text-align: right;
  }
`;

// How a vote to replace the leader stands. Votes for it fill from the left and votes against it from the right, and
// the line in the middle is half the country: for has to cross it, against only has to reach it.
export const VoteMeter = styled.div<{$against: number; $for: number}>`
  padding: 5px 0;
  position: relative;

  > div {
    background: #ece6d6;
    border-radius: 999px;
    display: flex;
    height: 12px;
    justify-content: space-between;
    overflow: hidden;
  }

  > div::before {
    background: ${palette.leaf};
    content: '';
    transition: width 0.3s ${easing.out};
    width: ${({$for}) => $for}%;
  }

  > div::after {
    background: ${palette.ember};
    content: '';
    transition: width 0.3s ${easing.out};
    width: ${({$against}) => $against}%;
  }

  > span {
    background: ${palette.text};
    border-radius: 1px;
    bottom: 0;
    left: calc(50% - 1px);
    position: absolute;
    top: 0;
    width: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    > div::before,
    > div::after {
      transition: none;
    }
  }
`;

export const VoteStep = styled.li<{$state: 'done' | 'next' | 'now'}>`
  align-items: flex-start;
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  display: flex;
  gap: 10px;
  min-width: 0;
  padding: 10px 12px;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;

  ${({$state}) =>
    $state === 'now' &&
    css`
      background: ${palette.goldWash};
      border-color: #e9cd8b;
    `}

  ${({$state}) =>
    $state === 'done' &&
    css`
      background: #f2f8ef;
      border-color: #cfe2cb;
    `}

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
    color: ${({$state}) => {
      if ($state === 'done') return palette.white;
      return $state === 'now' ? '#2b1e05' : palette.faint;
    }};
    display: inline-flex;
    flex-shrink: 0;
    font-size: 12px;
    font-weight: 750;
    height: 24px;
    justify-content: center;
    margin-top: 1px;
    width: 24px;
  }

  strong {
    color: ${({$state}) => ($state === 'next' ? palette.muted : palette.text)};
    display: block;
    font-size: 13.5px;
    font-weight: 650;
    line-height: 1.35;
  }

  small {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    line-height: 1.4;
    margin-top: 1px;
  }

  /* On a phone the three steps stay side by side as a short strip, so the candidates start near the top */
  @media (max-width: ${breakpoints.mini}) {
    align-items: center;
    flex-direction: column;
    gap: 6px;
    padding: 10px 6px;
    text-align: center;

    > span:first-child {
      margin-top: 0;
    }

    strong {
      font-size: 12px;
      line-height: 1.3;
    }

    small {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const VoteSteps = styled.ol`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  list-style: none;
  margin: 0 0 20px;
  padding: 0;

  @media (max-width: ${breakpoints.mini}) {
    gap: 6px;
    margin-bottom: 18px;
  }
`;

// The icon sits inside the text, so it stays with its words when a narrow screen wraps them
export const When = styled.p`
  align-items: center;
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 13.5px;
  gap: 6px 10px;
  margin: 0;

  svg {
    color: ${palette.faint};
    margin-right: 8px;
    vertical-align: -3px;
  }

  strong {
    color: ${palette.text};
    font-weight: 650;
  }
`;

export const Winner = styled.div`
  align-items: center;
  background: linear-gradient(135deg, ${palette.goldWash} 0%, #fffaf0 100%);
  border: 1px solid #efdcae;
  border-radius: 16px;
  display: flex;
  gap: 14px;
  padding: 16px 18px;

  /* Right under the card's heading there is no section title to set the result apart */
  ${ElectionHead} + & {
    margin-top: 16px;
  }

  > span:first-child {
    flex-shrink: 0;
    position: relative;
  }

  > span:first-child > svg {
    background: ${palette.gold};
    border: 2px solid ${palette.white};
    border-radius: 50%;
    bottom: -6px;
    color: #2b1e05;
    padding: 4px;
    position: absolute;
    right: -8px;
  }

  div {
    min-width: 0;
  }

  small {
    color: ${palette.goldDeep};
    display: block;
    font-size: 10.5px;
    font-weight: 750;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  strong {
    color: ${palette.text};
    display: block;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }

  p {
    color: ${palette.muted};
    font-size: 13px;
    line-height: 1.5;
    margin: 4px 0 0;
  }
`;

// Another country's card. Its parts share rows with the cards beside it, so the Apply buttons sit level even when one
// country has fewer citizens to list, and opening one card's form or results never moves another card's button.
export const OtherCountry = styled(UCard)`
  display: grid;
  grid-row: span 5;
  grid-template-rows: subgrid;
  row-gap: 0;

  > * {
    align-self: start;
    min-width: 0;
  }

  > ${CountryTitle} {
    grid-row: 1;
  }

  > ${Summary} {
    grid-row: 2;
  }

  > ${Citizens} {
    grid-row: 3;
  }

  > ${Disclosure} {
    grid-row: 4;
  }

  > ${Apply} {
    grid-row: 5;
  }
`;
