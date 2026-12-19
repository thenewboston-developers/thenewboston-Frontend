import {Link as ULink} from 'react-router-dom';
import styled, {css} from 'styled-components';

import UCurrencyLogo from 'components/CurrencyLogo';
import {Img} from 'components/CurrencyLogo/Styles';
import {Container as UserLabelContainer, Username} from 'components/UserLabel/Styles';
import {cardStyle, colors, eyebrowStyle, fonts, radii, shadows} from 'styles';

export type BadgeTone = 'blue' | 'gray' | 'green';

const BADGE_TONES: Record<BadgeTone, ReturnType<typeof css>> = {
  blue: css`
    background: ${colors.palette.blue[50]};
    color: ${colors.palette.blue[600]};
  `,
  gray: css`
    background: ${colors.palette.gray[100]};
    color: ${colors.secondary};
  `,
  green: css`
    background: ${colors.palette.green[50]};
    color: ${colors.palette.green[800]};
  `,
};

const STATS_BACKGROUND = '#f7f8fa';

export const Badge = styled.span<{$tone: BadgeTone}>`
  ${({$tone}) => BADGE_TONES[$tone]};
  align-items: center;
  border-radius: ${radii.pill};
  display: inline-flex;
  font-size: 11px;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  line-height: 1.5;
  min-width: 0;
  padding: 2px 8px;
  white-space: nowrap;

  svg {
    flex-shrink: 0;
  }
`;

export const BadgeText = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// The whole card opens the currency through TickerLink, whose hit area is stretched over it. The links to the owner
// and to buying and selling sit above that area
export const Container = styled.article`
  ${cardStyle};
  display: flex;
  flex-direction: column;
  height: 100%;
  isolation: isolate;
  min-width: 0;
  padding: 20px;
  position: relative;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;

  &:hover {
    border-color: ${colors.borderDarker};
    box-shadow: ${shadows.cardHover};
  }

  @media (prefers-reduced-motion: no-preference) {
    &:hover {
      transform: translateY(-2px);
    }
  }
`;

export const CurrencyLogo = styled(UCurrencyLogo)`
  ${Img} {
    background: ${colors.white};
    box-shadow:
      0 0 0 3px ${colors.white},
      0 1px 6px 2px rgb(15 20 25 / 10%);
  }
`;

// Two lines are always set aside, so the figures line up across a row whatever the owners wrote
export const Description = styled.p<{$isEmpty: boolean}>`
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: ${({$isEmpty}) => ($isEmpty ? colors.palette.gray[600] : colors.secondary)};
  display: -webkit-box;
  font-size: 14px;
  font-style: ${({$isEmpty}) => ($isEmpty ? 'italic' : 'normal')};
  line-height: 1.5;
  margin: 16px 0;
  min-height: 42px;
  overflow: hidden;
  overflow-wrap: anywhere;
`;

export const Footer = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  justify-content: space-between;
  margin-top: 14px;
  min-height: 28px;
`;

// The line at the bottom of the card, next to the way to buying and selling
export const Footnote = styled.div`
  color: ${colors.secondary};
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// A soft wash of the colors of the logo behind the top of the card, which gives every currency a look of its own.
// The logo is drawn once more, enlarged and blurred until only its colors are left
export const Glow = styled.div`
  background-position: center;
  background-size: cover;
  filter: blur(28px) saturate(1.8);
  height: 120px;
  inset: -20px -20px auto;
  opacity: 0.3;
  position: absolute;
`;

// Keeps the wash inside the rounded corners (the card itself must not clip, or the focus ring would be cut off) and
// behind the content. Nothing else in the card may be positioned for that, since the hit area of TickerLink has to
// measure itself against the card
export const GlowClip = styled.div`
  border-radius: inherit;
  inset: 0;
  mask-image: linear-gradient(to bottom, #000000, transparent 104px);
  overflow: hidden;
  pointer-events: none;
  position: absolute;
  z-index: -1;
`;

export const Header = styled.div`
  align-items: center;
  display: flex;
  gap: 14px;
  min-width: 0;
`;

// What the member has of the currency, in the corner of the card
export const Holding = styled.div`
  align-items: center;
  align-self: flex-start;
  background: ${colors.palette.green[50]};
  border-radius: ${radii.pill};
  color: ${colors.palette.green[800]};
  display: flex;
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  gap: 5px;
  line-height: 1.5;
  padding: 3px 9px 3px 7px;
  white-space: nowrap;

  svg {
    flex-shrink: 0;
  }
`;

export const Identity = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;

// The padding and the negative margin leave room for the focus ring of the username, which the hidden overflow would
// otherwise clip
export const Owner = styled.div`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  font-size: 13px;
  gap: 6px;
  margin: -3px;
  min-width: 0;
  overflow: hidden;
  padding: 3px;

  ${UserLabelContainer} {
    gap: 6px;
    position: relative;
    z-index: 1;
  }

  ${Username} {
    color: ${colors.secondary};
    font-size: 13px;
    font-weight: ${fonts.weight.medium};
  }
`;

export const OwnerPrefix = styled.span`
  flex-shrink: 0;
`;

export const Stat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 0 12px;

  & + & {
    border-left: 1px solid ${colors.borderSubtle};
  }
`;

export const StatLabel = styled.dt`
  ${eyebrowStyle};
  line-height: 1.3;
`;

export const Stats = styled.dl`
  background: ${STATS_BACKGROUND};
  border-radius: ${radii.medium};
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: auto 0 0;
  padding: 12px 0;
`;

export const StatUnit = styled.span`
  color: ${colors.secondary};
  font-size: 11px;
  font-weight: ${fonts.weight.semiBold};
`;

export const StatValue = styled.dd<{$isEmpty?: boolean}>`
  color: ${({$isEmpty}) => ($isEmpty ? colors.palette.gray[500] : colors.primary)};
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.01em;
  line-height: 1.3;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const TickerLink = styled(ULink)`
  color: ${colors.primary};
  font-size: 18px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.3;
  outline: none;

  &::after {
    border-radius: ${radii.large};
    content: '';
    inset: 0;
    position: absolute;
  }

  &:focus-visible::after {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    text-decoration: none;
  }
`;

export const TitleRow = styled.div`
  align-items: center;
  display: flex;
  gap: 8px;
  min-width: 0;
`;

export const TradeLink = styled(ULink)`
  align-items: center;
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.pill};
  color: ${colors.primary};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  height: 28px;
  margin-left: auto;
  outline: none;
  padding: 0 10px 0 12px;
  position: relative;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
  z-index: 1;

  &:focus-visible {
    border-color: ${colors.palette.blue[500]};
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    background: ${colors.primary};
    border-color: ${colors.primary};
    color: ${colors.white};
    text-decoration: none;
  }
`;
