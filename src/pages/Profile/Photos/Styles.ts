import styled, {css, keyframes} from 'styled-components';

import {breakpoints, colors, fonts, radii} from 'styles';

// Matches the profile header column (pages/Profile/Layout COLUMN_MAX_WIDTH) so the photos line up with it
const PROFILE_COLUMN_MAX_WIDTH = '720px';

const pulse = keyframes`
  0% {
    opacity: 1;
  }

  50% {
    opacity: 0.55;
  }

  100% {
    opacity: 1;
  }
`;

// The number of columns is fixed, so the photos that arrive take the places of the tiles that stood in for them
const gridStyle = css`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));

  @media (max-width: ${breakpoints.mobile}) {
    gap: 8px;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (max-width: ${breakpoints.mini}) {
    gap: 4px;
  }
`;

const tileStyle = css`
  aspect-ratio: 1 / 1;
  background: ${colors.palette.gray[100]};
  border-radius: 12px;

  @media (max-width: ${breakpoints.mini}) {
    border-radius: 6px;
  }
`;

export const Container = styled.div`
  margin: 0 auto;
  max-width: ${PROFILE_COLUMN_MAX_WIDTH};
  width: 100%;

  @media (max-width: ${breakpoints.mini}) {
    max-width: 100%;
    width: calc(100% - 32px);
  }
`;

export const EndMessageContainer = styled.div`
  margin-top: 16px;
`;

export const Grid = styled.div`
  ${gridStyle};
`;

export const MoreGrid = styled.div`
  ${gridStyle};
  margin-top: 12px;

  @media (max-width: ${breakpoints.mobile}) {
    margin-top: 8px;
  }

  @media (max-width: ${breakpoints.mini}) {
    margin-top: 4px;
  }
`;

export const PhotoButton = styled.button`
  ${tileStyle};
  border: none;
  cursor: pointer;
  overflow: hidden;
  padding: 0;
  position: relative;

  &:focus-visible {
    outline: 2px solid ${colors.palette.blue[500]};
    outline-offset: 2px;
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:hover img {
      transform: scale(1.03);
    }
  }
`;

export const PhotoCount = styled.span`
  align-items: center;
  background: rgba(0, 0, 0, 0.65);
  border-radius: ${radii.pill};
  color: ${colors.white};
  display: flex;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  padding: 4px 8px;
  position: absolute;
  right: 8px;
  top: 8px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 2px 6px;
    right: 4px;
    top: 4px;
  }
`;

export const PhotoImage = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  transition: transform 0.2s ease;
  width: 100%;
`;

// Stands in for a photo that is on its way
export const Placeholder = styled.div`
  ${tileStyle};

  @media (prefers-reduced-motion: no-preference) {
    animation: ${pulse} 1.4s ease-in-out infinite;
  }
`;
