import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import * as GameResult from 'components/GameResultPanel/Styles';
import {colors, fonts, pagePadding} from 'styles';

import {boardPanel, chess} from './theme';

export const Actions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

export const Badge = styled.span`
  background: ${chess.mintSoft};
  border: 1px solid ${chess.edge};
  border-radius: 999px;
  color: ${chess.mint};
  display: inline-flex;
  font-size: 12px;
  font-weight: 700;
  padding: 6px 10px;

  strong + & {
    margin-left: 8px;
  }
`;

export const Button = styled.button<{$danger?: boolean; $secondary?: boolean}>`
  align-items: center;
  background: ${({$danger, $secondary}) => {
    if ($secondary) return chess.ink;
    return $danger ? '#903b36' : chess.gold;
  }};
  border: 1px solid ${({$danger, $secondary}) => ($danger || $secondary ? chess.edgeBright : chess.gold)};
  border-radius: 12px;
  color: ${({$danger, $secondary}) => ($danger || $secondary ? chess.text : chess.ink)};
  cursor: pointer;
  display: inline-flex;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  gap: 8px;
  justify-content: center;
  min-height: 44px;
  padding: 11px 18px;
  transition:
    filter 150ms,
    opacity 150ms;

  &:hover:not(:disabled) {
    filter: brightness(1.1);
  }

  &:disabled {
    cursor: default;
    opacity: 0.45;
  }

  &:focus-visible {
    outline: 3px solid ${chess.gold};
    outline-offset: 3px;
  }
`;

export const Container = styled.div`
  ${pagePadding};
  background: ${colors.background};
  color: ${chess.ink};
  color-scheme: light;
  container: chess-content / inline-size;
  margin: 0 auto;
  max-width: 1050px;
  min-height: 100%;
  padding-bottom: 48px;
  padding-top: 18px;

  @media (max-width: 560px) {
    padding: 14px 12px 28px;
  }

  > ${Button}:focus-visible {
    outline-color: ${chess.feltDark};
  }
`;

export const Detail = styled.p`
  color: ${chess.mist};
  font-size: 14px;
  line-height: 1.6;
  margin: 0;
`;

export const Error = styled.div`
  background: #351d19;
  border: 1px solid #8e5145;
  border-radius: 12px;
  color: ${chess.rose};
  line-height: 1.6;
  margin: 16px 0;
  padding: 14px 18px;
`;

export const MatchGrid = styled.div`
  align-items: start;
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 640px) minmax(280px, 32%);
  justify-content: center;
  margin-top: 16px;

  @container chess-content (max-width: 760px) {
    grid-template-columns: minmax(0, 640px);
  }
`;

export const MatchMain = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;

  && > * {
    margin-bottom: 0;
    margin-top: 0;
  }
`;

export const Navigation = styled.nav`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  justify-content: space-between;
  margin-bottom: 16px;

  > ${Badge} {
    background: ${chess.panel};
  }

  @container chess-content (max-width: 540px) {
    flex-wrap: nowrap;
    gap: 8px;

    > a {
      flex-shrink: 0;
    }

    > ${Badge} {
      font-size: 11px;
      padding: 6px 8px;
      text-align: center;
    }
  }
`;

export const Panel = styled.section`
  ${boardPanel};
  min-width: 0;
  padding: 18px;
  scroll-margin-top: 24px;
`;

export const Result = styled.div`
  background: ${chess.panel};
  border: 1px solid ${chess.edgeBright};
  border-radius: 16px;
  color: ${chess.text};
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 16px 0;
  padding: 22px;
`;

export const ResultWrap = styled.div`
  ${GameResult.Panel} {
    background: radial-gradient(ellipse at 90% 0, #f2cc7924, transparent 55%), ${chess.panel};
    border-color: ${chess.edgeBright};
    color: ${chess.text};
    margin: 0;
  }

  ${GameResult.Description},
  ${GameResult.Note},
  ${GameResult.Eyebrow} span {
    color: ${chess.mist};
  }

  ${GameResult.Actions} > a {
    color: ${chess.mint};
  }

  ${GameResult.Actions} > button:focus-visible,
  ${GameResult.Actions} > a:focus-visible {
    outline-color: ${chess.gold};
  }
`;

export const Rules = styled.details`
  ${boardPanel};
  color: ${chess.mist};
  line-height: 1.75;
  margin-top: 24px;
  padding: 20px 24px;

  p {
    margin: 14px 0 0;
  }

  summary {
    color: ${chess.text};
    cursor: pointer;
    font-weight: 600;
  }

  summary:focus-visible {
    border-radius: 4px;
    outline: 2px solid ${chess.gold};
    outline-offset: 4px;
  }

  strong {
    color: ${chess.ivory};
  }

  ul {
    padding-left: 20px;
  }

  li {
    margin-top: 8px;
  }
`;

export const Sidebar = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 16px;

  @container chess-content (max-width: 760px) and (min-width: 580px) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Small = styled.p`
  color: ${chess.mist};
  font-size: 12px;
  line-height: 1.6;
  margin: 8px 0 0;
`;

export const SoundControls = styled.div`
  > button {
    background: ${chess.panel};
    border-color: ${chess.edgeBright};
    color: ${chess.mint};
    min-height: 44px;
  }

  > button:hover {
    background: ${chess.forest};
    filter: brightness(1.15);
  }

  > button:focus-visible {
    outline-color: ${chess.feltDark};
  }

  @container chess-content (max-width: 540px) {
    > button {
      font-size: 0;
      gap: 0;
      width: 44px;
    }
  }
`;

export const Stat = styled.div`
  align-items: center;
  border-bottom: 1px solid ${chess.edge};
  display: flex;
  gap: 12px;
  justify-content: space-between;
  line-height: 1.5;
  padding: 12px 0;

  &:last-child {
    border: 0;
  }
`;

export const Status = styled.div`
  ${boardPanel};
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: space-between;
  margin: 16px 0;
  padding: 14px 18px;
`;

export const TextLink = styled(ULink)`
  color: ${chess.mint};
  font-size: 13px;
  font-weight: 600;

  &:hover {
    color: ${chess.mintLight};
  }

  &:focus-visible {
    border-radius: 4px;
    outline: 2px solid ${chess.gold};
    outline-offset: 4px;
  }

  ${Container} > &,
  ${Navigation} & {
    color: ${chess.feltDark};

    &:hover {
      color: ${chess.ink};
    }

    &:focus-visible {
      outline-color: ${chess.feltDark};
    }
  }
`;

export const TitleSmall = styled.h2`
  color: ${chess.text};
  font-size: 20px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: -0.025em;
  margin: 0 0 16px;
`;
