import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import UAuthButtons from 'components/AuthButtons';
import {breakpoints, fonts, pagePadding} from 'styles';

import {boardPanel, caption, chess, focusRing, ghostButton, goldButton} from './theme';

export const Actions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

export const AuthButtons = styled(UAuthButtons)`
  button {
    min-height: 44px;
  }

  button:first-child {
    background: ${chess.raised};
    border-color: ${chess.edgeBright};
    color: ${chess.text};
  }
`;

export const Badge = styled.span`
  align-items: center;
  background: ${chess.raised};
  border: 1px solid ${chess.edge};
  border-radius: 999px;
  color: ${chess.mint};
  display: inline-flex;
  font-size: 12px;
  font-weight: 700;
  gap: 6px;
  line-height: 1.3;
  padding: 6px 12px;
`;

export const Button = styled.button<{$danger?: boolean; $secondary?: boolean}>`
  ${({$danger, $secondary}) => ($danger || $secondary ? ghostButton : goldButton)};
  ${({$danger}) =>
    $danger &&
    `
      background: #8f2f2a;
      border-color: #c8584f;

      &:hover:not(:disabled) {
        background: #a53a34;
        border-color: ${chess.rose};
      }
    `}
`;

// The page keeps its own night palette from edge to edge, so the board is the brightest thing on it
export const Page = styled.div`
  ${pagePadding};
  background:
    radial-gradient(900px 460px at 8% -10%, #1f6a6240 0%, transparent 62%),
    radial-gradient(760px 420px at 100% 0, #f4cc7a14 0%, transparent 60%), ${chess.canvas};
  color: ${chess.text};
  color-scheme: dark;
  min-height: 100%;
  padding-bottom: 56px;
  padding-top: 20px;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 14px 12px 32px;
  }
`;

export const Container = styled.div`
  container: chess-content / inline-size;
  margin: 0 auto;
  max-width: 1180px;
`;

export const Detail = styled.p`
  color: ${chess.mist};
  font-size: 14px;
  line-height: 1.6;
  margin: 0;
`;

export const Error = styled.div`
  background: #3a1c19;
  border: 1px solid #8e5145;
  border-radius: 12px;
  color: ${chess.rose};
  font-size: 14px;
  line-height: 1.6;
  padding: 12px 16px;
`;

export const Eyebrow = styled.span`
  ${caption};
  color: ${chess.quiet};
`;

export const Navigation = styled.nav`
  align-items: center;
  display: flex;
  gap: 12px;
  justify-content: space-between;
  margin-bottom: 16px;
  min-height: 44px;
`;

export const Panel = styled.section`
  ${boardPanel};
  min-width: 0;
  padding: 18px;
`;

export const Rules = styled.details`
  ${boardPanel};
  color: ${chess.mist};
  font-size: 14px;
  line-height: 1.7;
  margin-top: 24px;

  summary {
    align-items: center;
    border-radius: 18px;
    color: ${chess.text};
    cursor: pointer;
    display: flex;
    font-size: 16px;
    font-weight: 600;
    gap: 12px;
    list-style: none;
    padding: 18px 22px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::after {
    border-bottom: 2px solid ${chess.mint};
    border-right: 2px solid ${chess.mint};
    content: '';
    height: 8px;
    margin-left: auto;
    transform: rotate(45deg);
    transition: transform 150ms;
    width: 8px;
  }

  &[open] summary::after {
    transform: rotate(225deg);
  }

  summary:focus-visible {
    outline: 2px solid ${chess.gold};
    outline-offset: -2px;
  }

  summary svg {
    flex: 0 0 28px;
    height: 28px;
  }

  strong {
    color: ${chess.ivory};
  }

  @media (prefers-reduced-motion: reduce) {
    summary::after {
      transition: none;
    }
  }
`;

export const RulesBody = styled.div`
  border-top: 1px solid ${chess.edge};
  padding: 20px 22px 22px;

  > p {
    margin: 0 0 14px;
    max-width: 78ch;
  }

  > p:last-child {
    margin-bottom: 0;
  }

  h3 {
    ${caption};
    color: ${chess.quiet};
    margin: 22px 0 10px;
  }
`;

export const RulesNotes = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @container chess-content (max-width: 700px) {
    grid-template-columns: minmax(0, 1fr);
  }

  p {
    background: ${chess.sunken};
    border: 1px solid ${chess.edge};
    border-radius: 12px;
    margin: 0;
    padding: 12px 14px;
  }
`;

export const RulesPiece = styled.div`
  align-items: start;
  background: ${chess.sunken};
  border: 1px solid ${chess.edge};
  border-radius: 14px;
  display: grid;
  gap: 4px 14px;
  grid-template-columns: 96px minmax(0, 1fr);
  padding: 12px;

  p {
    font-size: 13px;
    line-height: 1.55;
    margin: 0;
  }

  strong {
    display: block;
    font-size: 15px;
    margin-bottom: 2px;
  }

  svg {
    align-self: start;
    border-radius: 6px;
    display: block;
    width: 96px;
  }
`;

export const RulesPieces = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  @container chess-content (max-width: 900px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @container chess-content (max-width: 560px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Small = styled.p`
  color: ${chess.quiet};
  font-size: 12px;
  line-height: 1.6;
  margin: 8px 0 0;
`;

export const Status = styled.div`
  ${boardPanel};
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  justify-content: space-between;
  margin-bottom: 16px;
  padding: 12px 16px;
`;

export const TextLink = styled(ULink)`
  ${focusRing};
  align-items: center;
  border-radius: 6px;
  color: ${chess.mint};
  display: inline-flex;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  min-height: 32px;

  &:hover {
    color: ${chess.mintLight};
  }
`;

export const TitleSmall = styled.h2`
  color: ${chess.text};
  font-size: 18px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: -0.02em;
  line-height: 1.3;
  margin: 0 0 8px;
`;
