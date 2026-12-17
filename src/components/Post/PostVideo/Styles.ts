import styled from 'styled-components';

import {breakpoints, colors, radii} from 'styles';

export const Container = styled.div`
  aspect-ratio: 16 / 9;
  background: ${colors.black};
  border-radius: ${radii.medium};
  margin-top: 16px;
  overflow: hidden;

  @media (max-width: ${breakpoints.mini}) {
    border-radius: 0;
  }
`;

export const PlayIcon = styled.span`
  align-items: center;
  background: rgb(13 17 23 / 78%);
  border-radius: ${radii.medium};
  color: ${colors.white};
  display: flex;
  height: 48px;
  inset: 0;
  justify-content: center;
  margin: auto;
  position: absolute;
  transition: background 0.15s ease;
  width: 68px;
`;

export const PlayButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  display: block;
  height: 100%;
  padding: 0;
  position: relative;
  width: 100%;

  /* The video clips its corners, so the ring is drawn inside of it */
  &:focus-visible {
    outline: 3px solid ${colors.palette.blue[300]};
    outline-offset: -3px;
  }

  @media (hover: hover) {
    &:hover ${PlayIcon} {
      background: ${colors.palette.red[500]};
    }
  }
`;

export const Player = styled.iframe`
  border: none;
  display: block;
  height: 100%;
  width: 100%;
`;

export const Still = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  width: 100%;
`;
