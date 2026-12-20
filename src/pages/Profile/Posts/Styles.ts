import styled from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, radii} from 'styles';

// Matches the profile header column (pages/Profile/Layout COLUMN_MAX_WIDTH) so the posts line up with it
const PROFILE_COLUMN_MAX_WIDTH = '720px';

// Reads as the field of the form it opens
export const Composer = styled.button`
  ${cardStyle};
  align-items: center;
  cursor: pointer;
  display: flex;
  font-family: ${fonts.family.default};
  gap: 12px;
  margin-bottom: 16px;
  outline: none;
  padding: 12px 16px;
  text-align: left;
  transition: border-color 0.15s ease;
  width: 100%;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover {
    border-color: ${colors.borderDarker};
  }
`;

export const ComposerAction = styled.span`
  align-items: center;
  background: ${colors.buttonDark};
  border-radius: ${radii.pill};
  color: ${colors.white};
  display: inline-flex;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  height: 36px;
  padding: 0 14px;
`;

export const ComposerText = styled.span`
  color: ${colors.secondary};
  flex: 1;
  font-size: 15px;
  min-width: 0;
`;

export const Container = styled.div`
  margin: 0 auto;
  max-width: ${PROFILE_COLUMN_MAX_WIDTH};
  width: 100%;

  @media (max-width: ${breakpoints.mini}) {
    max-width: 100%;
  }
`;

export const EndMessageContainer = styled.div`
  margin-top: 16px;
`;

export const LoaderContainer = styled.div`
  margin: 16px 0 32px;

  @media (max-width: ${breakpoints.mini}) {
    margin: 0;
  }
`;

// On a phone the posts run from edge to edge, a message keeps the gutters of the other sections
export const Message = styled.div`
  @media (max-width: ${breakpoints.mini}) {
    margin: 0 16px;
  }
`;

export const PostsWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: ${breakpoints.mini}) {
    gap: 0;

    & > div:first-child {
      border-top: 1px solid ${colors.borderSubtle};
    }
  }
`;

export const SkeletonContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: ${breakpoints.mini}) {
    gap: 0;
  }
`;
