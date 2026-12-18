import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {fonts} from 'styles';

import {caption, hub, panel, placeholder} from '../theme';

const EARNER_HEIGHT = 56;
const WIN_HEIGHT = 30;

const emptyHeight = css`
  /* As tall as the five rows it stands in for */
  min-height: ${EARNER_HEIGHT * 5 + 16}px;
`;

export const Earner = styled.li`
  align-items: center;
  display: flex;
  gap: 12px;
  min-height: ${EARNER_HEIGHT}px;
`;
export const EarnerNote = styled.span`
  color: ${hub.muted};
  display: block;
  font-size: 12px;
  line-height: 1.4;
`;
export const EarnerPlaceholder = styled.div`
  ${placeholder};
  height: ${EARNER_HEIGHT - 12}px;
`;
export const Earners = styled.ol`
  ${emptyHeight};
  display: flex;
  flex-direction: column;
  gap: 4px;
  list-style: none;
  margin: 16px 0 0;
  padding: 0;

  ${EarnerPlaceholder} {
    margin: 6px 0;
  }
`;
export const Empty = styled.p`
  ${emptyHeight};
  align-content: center;
  color: ${hub.muted};
  font-size: 14px;
  line-height: 1.6;
  margin: 16px 0 0;
  text-align: center;
`;
export const Eyebrow = styled.p`
  ${caption};
  color: ${hub.green};
  font-size: 10px;
  margin: 0 0 8px;
`;
export const Latest = styled.div`
  border-top: 1px solid ${hub.line};
  margin-top: 14px;
  padding-top: 16px;
`;
export const LatestList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 6px;
  list-style: none;
  margin: 10px 0 0;
  /* Room for three wins from the first paint */
  min-height: ${WIN_HEIGHT * 3 + 12}px;
  padding: 0;
`;
export const LatestTitle = styled.h3`
  ${caption};
  color: ${hub.quiet};
  font-size: 10px;
  margin: 0;
`;
export const Member = styled(Link)`
  align-items: center;
  border-radius: 12px;
  color: ${hub.ink};
  display: flex;
  flex: 1;
  gap: 10px;
  min-height: 44px;
  min-width: 0;
  text-decoration: none;

  &:hover {
    text-decoration: none;
  }

  &:focus-visible {
    outline: 3px solid ${hub.green};
    outline-offset: 2px;
  }
`;
export const MemberText = styled.span`
  min-width: 0;
`;
export const Panel = styled.section`
  ${panel};
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 28px 26px 22px;
`;
export const Rank = styled.span<{$first: boolean}>`
  align-items: center;
  background: ${({$first}) => ($first ? hub.green : '#ffffff12')};
  border-radius: 50%;
  color: ${({$first}) => ($first ? hub.greenInk : hub.muted)};
  display: flex;
  flex-shrink: 0;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  height: 28px;
  justify-content: center;
  width: 28px;
`;
export const Title = styled.h2`
  font-size: 24px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.035em;
  line-height: 1.2;
  margin: 0;
`;
export const Total = styled.span`
  flex-shrink: 0;
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;

  span {
    color: ${hub.muted};
    font-size: 11px;
    font-weight: ${fonts.weight.medium};
    letter-spacing: 0;
  }
`;
export const Username = styled.span`
  display: block;
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  ${Member}:hover & {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;
export const Win = styled.li`
  align-items: center;
  color: ${hub.muted};
  display: flex;
  font-size: 13px;
  gap: 8px;
  min-height: ${WIN_HEIGHT}px;
`;
export const WinName = styled.span`
  color: ${hub.ink};
  flex-shrink: 0;
  font-weight: ${fonts.weight.semiBold};
  max-width: 38%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
export const WinPlaceholder = styled.li`
  ${placeholder};
  height: ${WIN_HEIGHT - 8}px;
  margin: 4px 0;
`;
export const WinText = styled.span`
  flex: 1;
  line-height: 1.4;
  margin-left: -4px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
export const WinTime = styled.time`
  color: ${hub.quiet};
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
`;
