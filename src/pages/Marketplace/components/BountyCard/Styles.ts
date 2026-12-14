import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {cardStyle, colors, fonts, shadows} from 'styles';

import {captionStyle, rewardTextStyle} from '../../mixins';

export const Card = styled.article`
  ${cardStyle};
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  position: relative;
  transition: box-shadow 0.15s ease;

  &:has(a:focus-visible) {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    box-shadow: ${shadows.cardHover};
  }
`;

export const Creator = styled.div`
  align-items: center;
  color: ${colors.primary};
  display: flex;
  font-size: 13px;
  font-weight: ${fonts.weight.medium};
  gap: 8px;
  min-width: 0;
`;

export const Dates = styled.div`
  color: ${colors.secondary};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 4px 12px;
  justify-content: flex-end;
`;

export const Escrow = styled.span<{$isFunded: boolean}>`
  align-items: center;
  color: ${({$isFunded}) => ($isFunded ? colors.palette.green[800] : colors.secondary)};
  display: inline-flex;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
`;

export const Footer = styled.div`
  align-items: center;
  border-top: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 12px;
`;

export const Header = styled.div`
  align-items: center;
  display: flex;
  gap: 8px;
  justify-content: space-between;
`;

export const Meta = styled.div`
  ${captionStyle};
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const Preview = styled.p`
  color: ${colors.secondary};
  display: -webkit-box;
  font-size: 14px;
  line-height: 1.5;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
`;

export const Reward = styled.div`
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  justify-content: space-between;
`;

export const RewardAmount = styled.div`
  ${rewardTextStyle};
  font-size: 22px;
`;

export const RewardUnit = styled.span`
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
`;

export const Title = styled.h3`
  font-size: 17px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: -0.01em;
  line-height: 1.35;
  overflow-wrap: anywhere;
`;

// The link covers the whole card, so the card is one target that keyboard users reach through the title
export const TitleLink = styled(Link)`
  color: ${colors.primary};

  &::after {
    content: '';
    inset: 0;
    position: absolute;
  }

  &:focus-visible {
    outline: none;
  }

  &:hover {
    text-decoration: none;
  }
`;
