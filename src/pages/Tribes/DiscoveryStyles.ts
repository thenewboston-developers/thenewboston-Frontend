import {Link as ULink} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {TribesTournament} from 'types/tribes';

import {Card as UCard} from './Styles';
import {easing, fonts, palette, pulse, shadows, shimmer} from './theme';

export * from './Styles';

const DOTS: Record<TribesTournament['status'], string> = {
  active: palette.leaf,
  finished: palette.faint,
  upcoming: palette.gold,
};

// A label laid over the cover artwork. Dark glass keeps it readable on any picture.
const glass = css`
  align-items: center;
  backdrop-filter: blur(8px);
  background: rgba(13, 31, 26, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 999px;
  color: ${palette.white};
  display: inline-flex;
  font-size: 11.5px;
  font-weight: 700;
  gap: 6px;
  letter-spacing: 0.03em;
  line-height: 1;
  padding: 7px 11px;
  white-space: nowrap;
`;

export const Capacity = styled.div`
  display: grid;
  gap: 8px;
  margin: 16px 0 18px;

  > div:first-child {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    gap: 2px 12px;
    justify-content: space-between;
  }

  strong {
    color: ${palette.text};
    font-feature-settings: 'tnum';
    font-size: 13.5px;
    font-weight: 650;
  }

  span {
    color: ${palette.muted};
    font-size: 12.5px;
  }
`;

export const CapacityFill = styled.span<{$full?: boolean; $quiet?: boolean}>`
  background: ${({$full}) => ($full ? palette.gold : palette.leaf)};
  border-radius: inherit;
  display: block;
  height: 100%;
  min-width: 6px;
  transition: width 0.6s ${easing.out};

  ${({$quiet}) =>
    $quiet &&
    css`
      background: #c9c2ad;
    `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const CapacityTrack = styled.div`
  background: #ece6d6;
  border-radius: 999px;
  height: 6px;
  overflow: hidden;
`;

// Stands where a tournament card is about to appear, at about a card's height
export const CardSkeleton = styled.div`
  animation: ${shimmer} 1.6s linear infinite;
  background: linear-gradient(100deg, #efe9da 30%, #f8f4ea 50%, #efe9da 70%);
  background-size: 200% 100%;
  border: 1px solid ${palette.lineSoft};
  border-radius: 18px;
  height: 430px;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const Cover = styled.div`
  aspect-ratio: 16 / 9;
  background: ${palette.forest};
  flex-shrink: 0;
  isolation: isolate;
  overflow: hidden;
  position: relative;
`;

export const CoverBadges = styled.div`
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  inset: 12px 12px auto;
  justify-content: space-between;
  pointer-events: none;
  position: absolute;
  z-index: 1;
`;

export const CoverDot = styled.span<{$status: TribesTournament['status']}>`
  background: ${({$status}) => DOTS[$status]};
  border-radius: 50%;
  flex-shrink: 0;
  height: 8px;
  width: 8px;

  ${({$status}) =>
    $status === 'active' &&
    css`
      animation: ${pulse} 1.6s ease-in-out infinite;
      box-shadow: 0 0 0 3px rgba(79, 154, 109, 0.3);
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const CoverFallback = styled.div`
  align-items: center;
  background:
    radial-gradient(ellipse at 80% 0%, rgba(246, 200, 101, 0.2), transparent 65%),
    linear-gradient(155deg, ${palette.forest}, ${palette.ink});
  color: ${palette.goldBright};
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: 100%;
  justify-content: center;

  span {
    color: ${palette.paper};
    font-family: ${fonts.display};
    font-size: 28px;
    letter-spacing: 0.08em;
  }
`;

// The artwork with its labels. The shade at the top and bottom edges is what the labels are read against.
export const CoverFrame = styled.div`
  flex-shrink: 0;
  position: relative;

  &::after {
    background: linear-gradient(
      180deg,
      rgba(13, 31, 26, 0.4) 0%,
      rgba(13, 31, 26, 0) 36%,
      rgba(13, 31, 26, 0) 58%,
      rgba(13, 31, 26, 0.55) 100%
    );
    content: '';
    inset: 0;
    pointer-events: none;
    position: absolute;
  }
`;

export const CoverImage = styled.img<{$loaded: boolean}>`
  display: block;
  height: 100%;
  inset: 0;
  object-fit: cover;
  object-position: center;
  opacity: ${({$loaded}) => ($loaded ? 1 : 0)};
  position: absolute;
  transition:
    opacity 0.3s ease,
    scale 0.6s ${easing.out};
  width: 100%;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const CoverLink = styled(ULink)`
  display: block;
  flex-shrink: 0;

  &:focus-visible {
    outline: 3px solid ${palette.goldBright};
    outline-offset: -3px;
  }
`;

export const CoverPill = styled.span<{$bright?: boolean}>`
  ${glass};

  ${({$bright}) =>
    $bright &&
    css`
      backdrop-filter: none;
      background: ${palette.white};
      border-color: ${palette.white};
      box-shadow: 0 2px 8px rgba(13, 31, 26, 0.28);
      color: ${palette.forest};

      svg {
        color: ${palette.leaf};
      }
    `}
`;

// Where the tournament stands in time, in the cover's bottom corner
export const CoverTiming = styled.span`
  ${glass};
  font-feature-settings: 'tnum';
  inset: auto auto 12px 12px;
  pointer-events: none;
  position: absolute;
  z-index: 1;
`;

export const Group = styled.section`
  display: grid;
  gap: 14px;
`;

export const GroupCount = styled.span`
  background: #ece6d6;
  border-radius: 999px;
  color: ${palette.muted};
  font-feature-settings: 'tnum';
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  min-width: 24px;
  padding: 5px 8px;
  text-align: center;
`;

export const GroupHeading = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;

  h2 {
    color: ${palette.text};
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.25;
    margin: 0;
  }
`;

export const GuideHeader = styled.header`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: space-between;
  padding: 8px 0;

  h1 {
    font-family: ${fonts.display};
    font-size: clamp(30px, 4vw, 44px);
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.15;
    margin: 0;
  }
`;

// When a tournament starts and ends. Both dates use the same columns, so a day sits above its time on both sides.
export const Schedule = styled.div`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.lineSoft};
  border-radius: 12px;
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  margin-top: 12px;
  padding: 11px 12px;
`;

export const ScheduleDay = styled.div`
  display: grid;
  gap: 4px;
  min-width: 0;

  > span {
    color: ${palette.faint};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.1em;
    line-height: 1;
    text-transform: uppercase;
  }

  time {
    display: grid;
    gap: 1px;
  }

  strong {
    color: ${palette.text};
    font-size: 13.5px;
    font-weight: 650;
    letter-spacing: -0.005em;
    line-height: 1.3;
  }

  small {
    color: ${palette.muted};
    font-feature-settings: 'tnum';
    font-size: 12.5px;
    line-height: 1.3;
  }
`;

// How long the tournament runs, between its two dates
export const ScheduleSpan = styled.div`
  align-items: center;
  color: ${palette.faint};
  display: grid;
  gap: 2px;
  justify-items: center;

  small {
    font-size: 11px;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
  }
`;

export const TournamentCard = styled(UCard)`
  display: flex;
  flex-direction: column;
  transition:
    box-shadow 0.25s ${easing.out},
    translate 0.25s ${easing.out};

  /* The card's entrance animation holds its transform, so the lift on hover moves the card with translate instead */
  &:hover {
    box-shadow: ${shadows.lifted};
    translate: 0 -3px;
  }

  &:hover ${CoverImage} {
    scale: 1.04;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &:hover {
      translate: none;
    }

    &:hover ${CoverImage} {
      scale: none;
    }
  }
`;

export const TournamentDetails = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 18px 20px 20px;

  h3 {
    font-family: ${fonts.display};
    font-size: 21px;
    font-weight: 600;
    letter-spacing: -0.015em;
    line-height: 1.2;
    margin: 0;
    overflow-wrap: anywhere;
  }

  > a:last-child {
    margin-top: auto;
  }
`;
