import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import {fonts} from 'styles';

import UMiniBoard from '../MiniBoard';
import {boardPanel, caption, chess, focusRing, placeholder} from '../theme';

export {Notices, SideDot} from '../MatchStyles';
export {Button, Container, Detail, Page} from '../Styles';

export const Action = styled.span<{$urgent?: boolean}>`
  align-items: center;
  align-self: flex-start;
  background: ${({$urgent}) => ($urgent ? chess.mint : 'transparent')};
  border: 1px solid ${({$urgent}) => ($urgent ? chess.mint : chess.edgeBright)};
  border-radius: 999px;
  color: ${({$urgent}) => ($urgent ? chess.ink : chess.mint)};
  display: inline-flex;
  flex: 0 0 auto;
  font-size: 13px;
  font-weight: ${fonts.weight.bold};
  gap: 4px;
  line-height: 1.3;
  margin-top: auto;
  padding: 5px 9px 5px 12px;
  white-space: nowrap;
`;

export const Card = styled(ULink)<{$urgent?: boolean}>`
  ${boardPanel};
  ${focusRing};
  border-color: ${({$urgent}) => ($urgent ? chess.mint : chess.edge)};
  color: ${chess.text};
  display: grid;
  gap: 14px;
  grid-template-columns: 112px minmax(0, 1fr);
  padding: 12px;
  transition:
    border-color 150ms,
    transform 150ms;

  &:hover {
    border-color: ${chess.mint};
    color: ${chess.text};
    text-decoration: none;
    transform: translateY(-2px);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &:hover {
      transform: none;
    }
  }
`;

export const CardBoard = styled(UMiniBoard)`
  align-self: start;
  border-radius: 6px;
  box-shadow: 0 0 0 1px #0006;
  display: block;
  width: 112px;
`;

export const CardBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 2px 0;
`;

export const Cards = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));

  @container chess-content (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Empty = styled.p`
  ${boardPanel};
  border-style: dashed;
  color: ${chess.mist};
  display: flex;
  flex-direction: column;
  font-size: 14px;
  gap: 4px;
  line-height: 1.6;
  margin: 0;
  padding: 20px;

  strong {
    color: ${chess.text};
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const JumpLink = styled.a`
  ${focusRing};
  background: ${chess.mint};
  border-radius: 999px;
  color: ${chess.ink};
  font-size: 13px;
  font-weight: ${fonts.weight.bold};
  padding: 7px 14px;

  &:hover {
    background: ${chess.mintLight};
    color: ${chess.ink};
    text-decoration: none;
  }
`;

// Trouble loading the lists is reported over the page, with a way to try again beside it
export const Notice = styled.div`
  align-items: center;
  background: #3a1c19;
  border: 1px solid #b0584b;
  border-radius: 12px;
  box-shadow: 0 12px 32px #000a;
  color: #ffd2ca;
  display: flex;
  font-size: 14px;
  gap: 14px;
  line-height: 1.5;
  max-width: 480px;
  padding: 10px 10px 10px 16px;

  button {
    flex: 0 0 auto;
    min-height: 36px;
  }
`;

export const Outcome = styled.span`
  ${caption};
  border: 1px solid ${chess.edgeBright};
  border-radius: 8px;
  color: ${chess.mist};
  flex: 0 0 58px;
  padding: 5px 0;
  text-align: center;

  &[data-outcome='won'] {
    background: ${chess.mintSoft};
    border-color: ${chess.mint};
    color: ${chess.mintLight};
  }

  &[data-outcome='lost'] {
    background: ${chess.dangerSoft};
    border-color: #a8554c;
    color: ${chess.rose};
  }
`;

export const Player = styled.span`
  align-items: center;
  display: inline-flex;
  gap: 6px;
  max-width: 100%;
  overflow-wrap: anywhere;
`;

export const Players = styled.strong`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  gap: 2px 6px;
  line-height: 1.35;

  > span:not(${Player}) {
    color: ${chess.quiet};
    font-size: 12px;
    font-weight: ${fonts.weight.regular};
  }
`;

export const Rating = styled.span<{$delta: number}>`
  color: ${chess.ivory};
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};

  > span {
    color: ${({$delta}) => ($delta < 0 ? chess.rose : chess.mint)};
    margin-left: 3px;
  }
`;

export const ResultRow = styled(ULink)`
  ${focusRing};
  align-items: center;
  border-top: 1px solid ${chess.edge};
  color: ${chess.text};
  display: flex;
  gap: 14px;
  padding: 12px 16px;

  &:first-child {
    border-top: 0;
  }

  &:hover {
    background: #ffffff08;
    color: ${chess.text};
    text-decoration: none;
  }

  > span:last-child {
    align-self: center;
    margin-top: 0;
  }

  @container chess-content (max-width: 560px) {
    flex-wrap: wrap;

    > span:last-child {
      margin-left: 72px;
    }
  }
`;

export const ResultText = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  @container chess-content (max-width: 560px) {
    flex-basis: calc(100% - 72px);
  }
`;

export const Results = styled.div`
  ${boardPanel};
  overflow: hidden;
`;

export const Section = styled.section`
  margin-top: 28px;
`;

export const SectionHeader = styled.header`
  align-items: center;
  display: flex;
  gap: 10px;
  margin-bottom: 12px;

  h2 {
    color: ${chess.ivory};
    font-size: 18px;
    font-weight: ${fonts.weight.semiBold};
    letter-spacing: -0.01em;
    line-height: 1.3;
    margin: 0;
  }

  span {
    background: ${chess.raised};
    border-radius: 999px;
    color: ${chess.mist};
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    font-weight: ${fonts.weight.bold};
    min-width: 24px;
    padding: 2px 8px;
    text-align: center;
  }
`;

export const Skeleton = styled.div`
  ${placeholder};
  border-radius: 18px;
  height: 138px;
`;

export const Terms = styled.span`
  color: ${chess.quiet};
  font-size: 12px;
  line-height: 1.5;
`;
