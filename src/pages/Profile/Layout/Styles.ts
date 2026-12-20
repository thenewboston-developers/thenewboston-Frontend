import styled from 'styled-components';

import {breakpoints, cardStyle, colors, radii, shadows} from 'styles';

// The column the top of the profile and its sections share (see PROFILE_COLUMN_MAX_WIDTH in ../Posts/Styles)
const COLUMN_MAX_WIDTH = '720px';

// The member and their numbers. The sections of the profile close the card off (see TabsCard)
export const Card = styled.div`
  ${cardStyle};
  border-bottom: none;
  border-radius: ${radii.large} ${radii.large} 0 0;
  margin: 0 auto;
  max-width: ${COLUMN_MAX_WIDTH};
  overflow: hidden;
  width: 100%;

  @media (max-width: ${breakpoints.mini}) {
    border-left: none;
    border-radius: 0;
    border-right: none;
    border-top: none;
  }
`;

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  padding: 0;
  position: relative;
`;

export const Message = styled.div`
  margin: 0 auto;
  max-width: ${COLUMN_MAX_WIDTH};
  padding: 24px 32px;
  width: 100%;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 24px;
  }
`;

export const OutletContainer = styled.div`
  padding: 20px 32px 32px;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 16px 24px 24px;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 16px 0 24px;
  }
`;

// Marks where the sections stop scrolling with the page. Once it has left the top of the page they are stuck
export const Sentinel = styled.div`
  height: 0;
`;

// Stays at the top of the page while the section under it is scrolled, with the page showing through beside it
export const TabsBar = styled.div`
  padding: 0 32px;
  position: sticky;
  top: 0;
  z-index: 5;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 0 24px;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 0;
  }
`;

// The bottom of the card at the top of the profile. Stuck to the top of the page it is lifted off what scrolls under it
export const TabsCard = styled.div<{$isStuck: boolean}>`
  ${cardStyle};
  border-radius: 0 0 ${radii.large} ${radii.large};
  box-shadow: ${({$isStuck}) => ($isStuck ? shadows.popover : shadows.card)};
  margin: 0 auto;
  max-width: ${COLUMN_MAX_WIDTH};
  overflow: hidden;
  transition: box-shadow 0.2s ease;
  width: 100%;

  @media (max-width: ${breakpoints.mini}) {
    border-left: none;
    border-radius: 0;
    border-right: none;
  }
`;

export const TopSection = styled.div`
  background: ${colors.background};
  padding: 24px 32px 0;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 24px 24px 0;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 0;
  }
`;
