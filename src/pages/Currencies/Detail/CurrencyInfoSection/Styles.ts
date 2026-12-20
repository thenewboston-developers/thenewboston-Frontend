import styled, {css} from 'styled-components';

import UCurrencyLogo from 'components/CurrencyLogo';
import {Img} from 'components/CurrencyLogo/Styles';
import {Container as UserLabelContainer} from 'components/UserLabel/Styles';
import {breakpoints, cardStyle, colors, eyebrowStyle, fonts, radii} from 'styles';

import {ITEM_CONTAINER} from '../mixins';

type BadgeTone = 'blue' | 'gray' | 'green';

const ACTION_HEIGHT = 44;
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
const LOGO_MOBILE_WIDTH = 64;
const LOGO_WIDTH = 88;
const STAT_BACKGROUND = '#f7f8fa';

const actionMixin = css`
  align-items: center;
  border-radius: ${radii.pill};
  cursor: pointer;
  display: inline-flex;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  height: ${`${ACTION_HEIGHT}px`};
  justify-content: center;
  outline: none;
  padding: 0 20px 0 16px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;
  white-space: nowrap;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover {
    text-decoration: none;
  }
`;

// On phones the actions move below the logo and the identity, where they share the full width of the panel
export const Actions = styled.div`
  display: flex;
  flex-shrink: 0;
  gap: 8px;

  @media (max-width: ${breakpoints.mini}) {
    flex-basis: 100%;

    > * {
      flex: 1;
    }
  }
`;

export const Badge = styled.span<{$tone: BadgeTone}>`
  ${({$tone}) => BADGE_TONES[$tone]};
  align-items: center;
  border-radius: ${radii.pill};
  display: inline-flex;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  gap: 5px;
  line-height: 1.5;
  min-width: 0;
  padding: 3px 10px;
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

export const CreatedDate = styled.span`
  color: ${colors.secondary};
  font-size: 14px;
  white-space: nowrap;
`;

export const CurrencyLogo = styled(UCurrencyLogo)`
  width: ${`${LOGO_WIDTH}px`};

  ${Img} {
    background: ${colors.white};
    box-shadow:
      0 0 0 4px ${colors.white},
      0 2px 10px 4px rgb(15 20 25 / 10%);
  }

  @media (max-width: ${breakpoints.mini}) {
    width: ${`${LOGO_MOBILE_WIDTH}px`};
  }
`;

export const CurrencyName = styled.h1`
  color: ${colors.primary};
  font-size: 32px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  line-height: 1.2;
  margin: 0;
  overflow-wrap: anywhere;

  @media (max-width: ${breakpoints.mini}) {
    font-size: 26px;
  }
`;

export const Description = styled.p`
  color: ${colors.palette.gray[800]};
  font-size: 15px;
  line-height: 1.7;
  margin: 24px 0 0;
  max-width: 76ch;
  overflow-wrap: anywhere;
  white-space: pre-line;
`;

// A soft wash of the colors of the logo across the top of the panel, the same one the cards of the list have. The
// logo is drawn once more, enlarged and blurred until only its colors are left
export const Glow = styled.div`
  background-position: center;
  background-size: cover;
  filter: blur(48px) saturate(1.8);
  height: 220px;
  inset: -40px -40px auto;
  opacity: 0.32;
  position: absolute;
`;

// Keeps the wash inside the rounded corners and behind the content
export const GlowClip = styled.div`
  border-radius: inherit;
  inset: 0;
  mask-image: linear-gradient(to bottom, #000000, transparent 180px);
  overflow: hidden;
  pointer-events: none;
  position: absolute;
  z-index: -1;
`;

export const Identity = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
`;

export const MintButton = styled.button`
  ${actionMixin};
  background: ${colors.white};
  border: 1px solid ${colors.borderDarker};
  color: ${colors.primary};

  &:hover {
    background: ${colors.whiteHover};
  }
`;

export const OwnerPrefix = styled.span`
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 14px;
`;

export const OwnerRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;

  ${UserLabelContainer} {
    gap: 8px;
  }
`;

export const Panel = styled.div`
  ${cardStyle};
  isolation: isolate;
  padding: 32px;
  position: relative;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 24px 20px;
  }
`;

export const Stat = styled.div`
  background: ${STAT_BACKGROUND};
  border-radius: ${radii.medium};
  display: flex;
  flex-direction: column;
  min-height: 92px;
  min-width: 0;
  padding: 16px 18px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 14px;
  }
`;

export const StatLabel = styled.dt`
  ${eyebrowStyle};
  margin-bottom: 6px;
`;

export const StatNote = styled.dd`
  color: ${colors.secondary};
  font-size: 12px;
  line-height: 1.4;
  margin: 2px 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Stats = styled.dl`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 28px 0 0;

  @container ${ITEM_CONTAINER} (max-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: ${breakpoints.mobile}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const StatUnit = styled.span`
  color: ${colors.secondary};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: 0;
`;

export const StatValue = styled.dd<{$isEmpty?: boolean}>`
  color: ${({$isEmpty}) => ($isEmpty ? colors.palette.gray[500] : colors.primary)};
  font-size: 22px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  line-height: 1.25;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mini}) {
    font-size: 18px;
  }
`;

export const Summary = styled.div`
  align-items: center;
  display: flex;
  gap: 24px;

  @media (max-width: ${breakpoints.mini}) {
    flex-wrap: wrap;
    gap: 16px;
  }
`;

export const TitleRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  min-width: 0;
`;
