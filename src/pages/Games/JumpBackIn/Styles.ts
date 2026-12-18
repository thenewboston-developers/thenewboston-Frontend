import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints, fonts} from 'styles';

import {caption, hub, panel, STACKED} from '../theme';

const quickNote = css`
  display: block;
  font-size: 12px;
  font-weight: ${fonts.weight.medium};
  line-height: 1.45;
  margin-top: 2px;
`;

export const Header = styled.div`
  padding: 0 8px 12px;
`;
export const Hint = styled.p`
  color: ${hub.muted};
  font-size: 13px;
  line-height: 1.5;
  margin: 4px 0 0;
`;
export const Panel = styled.section`
  ${panel};
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 22px 14px 14px;
`;
export const Quick = styled.button`
  align-items: center;
  background: ${hub.green};
  border: 0;
  border-radius: 16px;
  color: ${hub.greenInk};
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: 12px;
  margin-top: 12px;
  min-height: 68px;
  padding: 12px 16px;
  text-align: left;
  transition:
    background 0.2s ease,
    transform 0.2s ease;
  width: 100%;

  &:hover:not(:disabled) {
    background: #62e8ae;
  }

  &:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 3px;
  }

  &:disabled {
    cursor: progress;
    opacity: 0.8;
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:hover:not(:disabled) {
      transform: translateY(-2px);
    }
  }
`;
export const QuickError = styled.span`
  ${quickNote};
  color: #5c0a12;
  font-weight: ${fonts.weight.semiBold};
`;
export const QuickIcon = styled.span`
  align-items: center;
  background: #04281a1f;
  border-radius: 50%;
  display: flex;
  flex-shrink: 0;
  height: 38px;
  justify-content: center;
  width: 38px;
`;
export const QuickLabel = styled.span`
  display: block;
  font-size: 16px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.01em;
  line-height: 1.3;
`;
export const QuickNote = styled.span`
  ${quickNote};
  color: #04281ad1;
`;
export const QuickText = styled.span`
  min-width: 0;
`;
export const Row = styled(Link)<{$accent: string}>`
  align-items: center;
  border-radius: 16px;
  color: ${hub.ink};
  display: flex;
  gap: 12px;
  min-height: 68px;
  padding: 8px;
  text-decoration: none;
  transition: background 0.2s ease;

  &:hover {
    background: ${hub.surfaceRaised};
    text-decoration: none;
  }

  &:focus-visible {
    outline: 3px solid ${({$accent}) => $accent};
    outline-offset: -3px;
  }
`;
export const RowAction = styled.span`
  align-items: center;
  color: ${hub.muted};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 2px;
  transition: color 0.2s ease;

  ${Row}:hover & {
    color: #ffffff;
  }
`;
export const RowBadge = styled.span<{$tone: 'calm' | 'go'}>`
  ${caption};
  background: ${({$tone}) => ($tone === 'go' ? hub.green : '#ffffff1a')};
  border-radius: 999px;
  color: ${({$tone}) => ($tone === 'go' ? hub.greenInk : hub.ink)};
  flex-shrink: 0;
  font-size: 9px;
  padding: 2px 8px;
`;
export const RowName = styled.span`
  align-items: center;
  display: flex;
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  line-height: 1.35;

  > span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;
export const RowNote = styled.span`
  color: ${hub.muted};
  display: block;
  font-size: 13px;
  line-height: 1.4;
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
export const RowText = styled.span`
  flex: 1;
  min-width: 0;
`;
export const Rows = styled.ul`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  justify-content: space-between;
  list-style: none;
  margin: 0;
  padding: 0;

  /* Under the billboard the rows sit side by side, and on a phone the list is shorter to keep the games close */
  @media (max-width: ${STACKED}) {
    display: grid;
    gap: 2px 12px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: ${breakpoints.mobile}) {
    grid-template-columns: minmax(0, 1fr);

    li:nth-child(n + 4) {
      display: none;
    }
  }
`;
export const Thumbnail = styled.img`
  border-radius: 12px;
  flex-shrink: 0;
  height: 52px;
  object-fit: cover;
  width: 52px;
`;
export const Title = styled.h2`
  font-size: 20px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  line-height: 1.2;
  margin: 0;
`;
