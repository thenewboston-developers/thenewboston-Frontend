import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import UAuthButtons from 'components/AuthButtons';

import {focusRing, table, tablePanel, toolButton} from '../theme';

const button = css`
  ${focusRing};
  align-items: center;
  background: #202d44;
  border: 1px solid #354460;
  border-radius: 9px;
  color: ${table.ivory};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  gap: 8px;
  justify-content: center;
  min-height: 42px;
  min-width: 40px;
  padding: 0 10px;
  transition:
    filter 0.15s ease,
    transform 0.1s ease;

  &:hover:not(:disabled) {
    filter: brightness(1.22);
  }

  &:active:not(:disabled) {
    transform: translateY(1px);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
`;

const goldButton = css`
  background: linear-gradient(180deg, #ffdd8c, #ecb34d);
  border: 1px solid ${table.goldLight};
  box-shadow:
    inset 0 1px #ffffff47,
    0 2px 0 #a9742d,
    0 4px 10px #070d1c4d;
  color: ${table.ink};
  font-weight: 750;

  &:hover:not(:disabled) {
    filter: brightness(1.07);
  }
`;

const layout = css`
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr) clamp(298px, 32%, 390px);

  @container (max-width: 830px) {
    gap: 16px;
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Admin = styled.div`
  margin-top: 20px;
`;

export const Advice = styled.p`
  align-items: center;
  color: ${table.goldLight};
  display: flex;
  font-size: 13px;
  font-weight: 550;
  gap: 7px;
  line-height: 1.4;
  margin: 0;

  svg {
    flex-shrink: 0;
  }
`;

export const AuthButtons = styled(UAuthButtons)`
  gap: 10px;

  button {
    ${button};
    flex: auto;
    min-height: 46px;
    padding: 0 18px;
  }

  button:first-child {
    ${goldButton};
    min-width: 105px;
  }

  @container play (max-width: 520px) {
    width: 100%;
  }
`;

export const BackLink = styled(Link)`
  ${toolButton};
  font-size: 14px;
  padding: 0 4px;

  &:hover {
    background: transparent;
    color: ${table.goldLight};
    text-decoration: none;
  }

  @container (max-width: 480px) {
    span {
      display: none;
    }
  }
`;

export const Balance = styled.div`
  align-items: center;
  color: ${table.mist};
  display: flex;
  font-size: 12px;
  font-weight: 600;
  gap: 5px;

  strong {
    color: ${table.ivory};
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }

  svg {
    color: ${table.gold};
    margin-right: 2px;
  }
`;

export const BetLabel = styled.span`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  font-size: 14px;
  font-weight: 600;
  gap: 4px 12px;

  span {
    color: ${table.mist};
    font-size: 12px;
    font-weight: 400;
  }

  @container play (max-width: 390px) {
    flex-direction: column;
  }
`;

export const BetRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;

  @container play (min-width: 600px) and (max-width: 745px) {
    gap: 8px;
  }

  @container play (max-width: 520px) {
    gap: 10px;
  }
`;

export const BetValue = styled.span`
  flex: 1;
  font-size: 17px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  min-width: 58px;
  text-align: center;

  span {
    color: ${table.mist};
    font-size: 11px;
    font-weight: 600;
  }
`;

export const ChoiceButton = styled.button<{$primary?: boolean; $suggested?: boolean}>`
  ${button};
  ${({$primary}) => $primary && goldButton};
  flex-direction: column;
  font-size: 17px;
  font-weight: 700;
  gap: 2px;
  min-height: 60px;
  padding: 8px;

  ${({$suggested}) =>
    $suggested &&
    css`
      box-shadow: 0 0 0 3px ${table.win}ab;
    `}

  small {
    font-size: 12px;
    font-weight: 500;
  }

  @container play (max-width: 410px) {
    font-size: 15px;

    small {
      font-size: 11px;
    }
  }
`;

export const Choices = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: 1fr 1fr;
`;

export const Console = styled.section`
  color: ${table.ivory};
`;

export const DealButton = styled.button`
  ${button};
  ${goldButton};
  flex: 1 1 160px;
  font-size: 16px;
  min-height: 48px;
  white-space: nowrap;

  &:disabled {
    background: #ffffff14;
    border-color: ${table.line};
    box-shadow: none;
    color: ${table.mist};
    opacity: 1;
  }

  @container play (min-width: 600px) and (max-width: 745px) {
    flex-basis: 150px;
    font-size: 14px;
    padding: 0 6px;

    svg {
      display: none;
    }
  }

  @container play (max-width: 530px) {
    flex-basis: 100%;
  }
`;

export const Error = styled.p`
  background: #c6323f26;
  border: 1px solid #ff9d8f66;
  border-radius: 10px;
  color: #ffd2cb;
  font-size: 13px;
  line-height: 1.55;
  margin: 0;
  padding: 10px 12px;
`;

export const FeltColumn = styled.div`
  ${tablePanel};
  container: play / inline-size;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  scroll-margin-top: 10px;
`;

export const GhostButton = styled.button`
  ${button};
  justify-self: start;
`;

export const Guest = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  justify-content: space-between;

  @container play (max-width: 520px) {
    justify-content: center;
    text-align: center;
  }
`;

export const Header = styled.header`
  align-items: center;
  display: flex;
  gap: 4px;
  justify-content: space-between;
  min-height: 78px;
  padding: 12px 0;

  @media (max-height: 800px) {
    min-height: 66px;
  }

  @container (max-width: 650px) {
    min-height: 60px;
    padding: 8px 0;
  }
`;

export const Meta = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  justify-content: space-between;
`;

export const Navigation = styled.nav`
  align-items: center;
  display: flex;
  gap: 18px;

  @container (max-width: 650px) {
    gap: 8px;
  }
`;

export const Note = styled.p`
  color: ${table.mist};
  font-size: 12.5px;
  line-height: 1.5;
  margin: 0;
`;

export const Outcome = styled.div<{$won: boolean}>`
  align-items: baseline;
  border-bottom: 1px solid ${table.line};
  color: ${table.mist};
  display: flex;
  flex-wrap: wrap;
  font-size: 12.5px;
  gap: 4px 10px;
  line-height: 1.45;
  padding-bottom: 12px;

  strong {
    color: ${({$won}) => ($won ? table.win : table.ivory)};
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    font-weight: 650;
  }
`;

export const Panels = styled.div`
  ${layout};
  align-items: start;
  margin-top: 20px;

  @container (max-width: 830px) {
    margin-top: 16px;
  }
`;

export const Play = styled.div`
  ${layout};
`;

export const Prompt = styled.p`
  color: ${table.ivory};
  font-size: 16px;
  font-weight: 650;
  line-height: 1.5;
  margin: 0;
`;

export const Rack = styled.div`
  display: flex;
  flex: 1 0 auto;
  flex-wrap: wrap;
  gap: 6px;
  max-width: 100%;

  @container play (min-width: 600px) and (max-width: 745px) {
    gap: 4px;
  }
`;

export const RackButton = styled.button<{$selected?: boolean}>`
  ${button};
  background: ${({$selected}) => ($selected ? table.goldSoft : '#202d44')};
  border-color: ${({$selected}) => ($selected ? table.gold : '#354460')};
  color: ${({$selected}) => ($selected ? table.goldLight : table.ivory)};
  flex: auto;
  font-variant-numeric: tabular-nums;
  padding: 0 8px;

  @container play (max-width: 390px) or ((min-width: 600px) and (max-width: 745px)) {
    font-size: 13px;
    min-width: 34px;
    padding: 0 4px;
  }

  @container play (max-width: 330px) {
    font-size: 12px;
    min-width: 30px;
    padding: 0 4px;
  }
`;

export const Rail = styled.div`
  align-content: center;
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
  min-height: 122px;
  padding: 18px clamp(14px, 3cqw, 26px) 20px;

  @media (max-height: 800px) {
    gap: 10px;
    min-height: 110px;
    padding-block: 14px 16px;
  }
`;

export const Status = styled.span<{$open: boolean}>`
  align-items: center;
  border-left: 1px solid ${table.rim};
  color: ${({$open}) => ($open ? table.win : table.mist)};
  display: flex;
  font-size: 13px;
  font-weight: 500;
  gap: 8px;
  line-height: 1.4;
  padding-left: 18px;

  &::before {
    background: currentColor;
    border-radius: 50%;
    box-shadow: 0 0 8px currentColor;
    content: '';
    flex: none;
    height: 6px;
    width: 6px;
  }

  @container (max-width: 650px) {
    font-size: 12px;
    padding-left: 10px;
  }
`;

export const StepButton = styled.button`
  ${button};
  background: #26334b;
  border: 0;
  border-radius: 7px;
  min-height: 38px;
  min-width: 38px;
  padding: 0;

  @container play (min-width: 600px) and (max-width: 745px) {
    min-width: 34px;
  }
`;

export const Stepper = styled.div`
  align-items: center;
  background: #0a1222;
  border: 1px solid #384763;
  border-radius: 11px;
  display: flex;
  gap: 4px;
  padding: 4px;

  @container play (max-width: 520px) {
    flex: auto;
  }
`;

export const TextLink = styled(Link)`
  color: ${table.goldLight};
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;

  &:hover {
    color: ${table.ivory};
  }
`;

export const Toggle = styled.button`
  ${toolButton};

  @container (max-width: 650px) {
    span {
      display: none;
    }
  }
`;

export const Tools = styled.div`
  align-items: center;
  display: flex;
  gap: 5px;

  @container (max-width: 650px) {
    gap: 2px;
  }
`;

export const VersionNote = styled(Note)`
  margin-top: 12px;
`;
