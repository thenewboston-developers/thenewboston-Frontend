import {Link} from 'react-router-dom';
import styled from 'styled-components';

import UAvatar from 'components/Avatar';
import UPagination from 'components/Pagination';
import {fonts} from 'styles';

import {boardPanel, caption, chess, focusRing, ghostButton, serif} from '../theme';

export const Amount = styled.strong`
  align-items: baseline;
  color: ${chess.ivory};
  display: flex;
  flex-wrap: wrap;
  font-size: 18px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  gap: 2px 6px;
  justify-content: flex-end;
  overflow-wrap: anywhere;

  small {
    ${caption};
    color: ${chess.quiet};
  }

  @container chess-content (max-width: 520px) {
    font-size: 15px;
  }
`;

export const Avatar = styled(UAvatar)`
  border-radius: 50%;
  box-shadow:
    0 0 0 2px ${chess.panel},
    0 0 0 3px ${chess.edgeBright};
`;

// The username beside the avatar leads to the same profile, so the avatar stays out of the tab order
export const AvatarLink = styled(Link)`
  border-radius: 50%;
  display: flex;
  flex-shrink: 0;
`;

export const Board = styled.section`
  ${boardPanel};
  margin-top: 24px;
  overflow: hidden;
`;

export const Crest = styled.div`
  align-items: center;
  background: radial-gradient(circle at 50% 30%, #2f746d, #0c2a2f 74%);
  border: 1px solid ${chess.edgeBright};
  border-radius: 50%;
  display: flex;
  flex: 0 0 64px;
  height: 64px;
  justify-content: center;

  svg {
    width: 44px;
  }

  @container chess-content (max-width: 520px) {
    flex-basis: 52px;
    height: 52px;

    svg {
      width: 36px;
    }
  }
`;

export const Description = styled.p`
  color: ${chess.mist};
  font-size: 13px;
  line-height: 1.6;
  margin: 6px 0 0;
`;

export const EmptyRow = styled.div`
  display: flex;
  gap: 4px;
  margin-bottom: 6px;
  opacity: 0.85;

  svg {
    width: 44px;
  }

  svg:nth-child(2) {
    width: 52px;
  }
`;

export const Eyebrow = styled.p`
  ${caption};
  color: ${chess.mint};
  margin: 0 0 4px;
`;

export const Footer = styled.div`
  align-items: center;
  background: #05161c80;
  border-top: 1px solid ${chess.edge};
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  justify-content: space-between;
  padding: 16px 24px;

  @container chess-content (max-width: 520px) {
    padding: 14px 16px;
  }
`;

export const Header = styled.header`
  align-items: center;
  border-bottom: 1px solid ${chess.edge};
  display: flex;
  gap: 18px;
  padding: 24px;

  @container chess-content (max-width: 520px) {
    align-items: flex-start;
    gap: 12px;
    padding: 18px 16px;
  }
`;

export const Heading = styled.div`
  flex: 1;
  min-width: 0;
`;

export const Identity = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

export const Message = styled.div`
  align-items: center;
  color: ${chess.mist};
  display: flex;
  flex-direction: column;
  font-size: 14px;
  gap: 10px;
  line-height: 1.6;
  padding: 36px 24px 40px;
  text-align: center;

  strong {
    color: ${chess.ivory};
    font-size: 18px;
    font-weight: ${fonts.weight.semiBold};
  }

  span {
    max-width: 440px;
  }
`;

export const Note = styled.p`
  color: ${chess.quiet};
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
`;

export const Pagination = styled(UPagination)`
  button {
    background: ${chess.raised};
    border-color: ${chess.edgeBright};
    color: ${chess.text};
  }

  button:hover:not(:disabled) {
    background: #1b454b;
    border-color: ${chess.mint};
  }

  button:disabled {
    background: transparent;
    color: ${chess.quiet};
    opacity: 0.5;
  }

  button:focus-visible {
    border-color: ${chess.gold};
    box-shadow: 0 0 0 2px #f4cc7a66;
  }

  button[aria-current='page'],
  button[aria-current='page']:hover {
    background: ${chess.ivory};
    border-color: ${chess.ivory};
    color: ${chess.ink};
  }

  span {
    color: ${chess.quiet};
  }
`;

export const Period = styled.span`
  ${caption};
  align-self: flex-start;
  border: 1px solid ${chess.edgeBright};
  border-radius: 999px;
  color: ${chess.mist};
  flex-shrink: 0;
  padding: 4px 10px;

  @container chess-content (max-width: 520px) {
    display: none;
  }
`;

export const Player = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
`;

export const Rank = styled.span`
  align-items: center;
  color: ${chess.mist};
  display: inline-flex;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  gap: 10px;
`;

// A board square that holds the piece for the rank
export const RankPiece = styled.span<{$major: boolean}>`
  align-items: center;
  background: ${({$major}) => ($major ? chess.boardDark : 'transparent')};
  border: 1px solid ${({$major}) => ($major ? '#5fa69d' : chess.edge)};
  border-radius: 8px;
  display: inline-flex;
  flex: 0 0 34px;
  height: 34px;
  justify-content: center;
  opacity: ${({$major}) => ($major ? 1 : 0.7)};

  svg {
    width: ${({$major}) => ($major ? '28px' : '22px')};
  }

  @container chess-content (max-width: 520px) {
    display: none;
  }
`;

export const Retry = styled.button`
  ${ghostButton};
`;

export const Table = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
  width: 100%;

  caption {
    clip-path: inset(50%);
    height: 1px;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
    width: 1px;
  }

  th {
    ${caption};
    background: #05161c80;
    border-bottom: 1px solid ${chess.edge};
    color: ${chess.quiet};
    padding: 10px 16px;
    text-align: left;
  }

  td {
    border-bottom: 1px solid #1f444980;
    padding: 12px 16px;
    vertical-align: middle;
  }

  tbody tr:last-child td {
    border-bottom: 0;
  }

  tbody tr:hover td {
    background: #ffffff06;
  }

  th:first-child,
  td:first-child {
    padding-left: 24px;
    width: 116px;
  }

  th:last-child,
  td:last-child {
    padding-right: 24px;
    text-align: right;
    width: 150px;
  }

  @container chess-content (max-width: 520px) {
    th,
    td {
      padding: 12px 8px;
    }

    th:first-child,
    td:first-child {
      padding-left: 16px;
      width: 56px;
    }

    th:last-child,
    td:last-child {
      padding-right: 16px;
      width: 104px;
    }
  }
`;

export const Title = styled.h2`
  color: ${chess.ivory};
  font-family: ${serif};
  font-size: 28px;
  font-weight: normal;
  letter-spacing: -0.01em;
  line-height: 1.15;
  margin: 0;
`;

export const Username = styled(Link)`
  ${focusRing};
  border-radius: 4px;
  color: ${chess.text};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    color: ${chess.mintLight};
  }
`;

export const Wins = styled.span`
  color: ${chess.quiet};
  font-size: 12px;
`;
