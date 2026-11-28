import styled from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, markdownStyle, radii} from 'styles';

import {loaderPanelStyle} from '../mixins';

const CONTENT_WIDTH = 760;

export const Action = styled.button<{$isPrimary?: boolean}>`
  background: ${({$isPrimary}) => ($isPrimary ? colors.buttonDark : colors.white)};
  border: 1px solid ${({$isPrimary}) => ($isPrimary ? colors.buttonDark : colors.borderDarker)};
  border-radius: ${radii.pill};
  color: ${({$isPrimary}) => ($isPrimary ? colors.white : colors.primary)};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: ${({$isPrimary}) => ($isPrimary ? '14px' : '13px')};
  font-weight: ${fonts.weight.semiBold};
  height: ${({$isPrimary}) => ($isPrimary ? '40px' : '34px')};
  outline: none;
  padding: ${({$isPrimary}) => ($isPrimary ? '0 20px' : '0 14px')};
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
    background: ${({$isPrimary}) => ($isPrimary ? colors.buttonDarkHover : colors.whiteHover)};
  }
`;

export const Actions = styled.div`
  display: flex;
  flex-shrink: 0;
  gap: 8px;
`;

export const Container = styled.div`
  display: flex;
  flex-direction: column;
`;

export const EmptyDescription = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  margin: 6px 0 0;
  max-width: 460px;
`;

export const EmptyIcon = styled.div`
  align-items: center;
  background: ${colors.palette.gray[100]};
  border-radius: 50%;
  color: ${colors.secondary};
  display: flex;
  height: 56px;
  justify-content: center;
  margin-bottom: 16px;
  width: 56px;
`;

export const EmptyPanel = styled.div`
  ${cardStyle};
  align-items: center;
  display: flex;
  flex-direction: column;
  padding: 56px 24px;
  text-align: center;

  ${Action} {
    margin-top: 20px;
  }
`;

export const EmptyTitle = styled.h3`
  color: ${colors.primary};
  font-size: 17px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.4;
  overflow-wrap: anywhere;
`;

export const LoaderPanel = styled.div`
  ${loaderPanelStyle};
`;

export const MarkdownContainer = styled.div`
  ${markdownStyle};
  font-size: 15px;
  margin: 0 auto;
  max-width: ${`${CONTENT_WIDTH}px`};
  min-width: 0;
  overflow-wrap: anywhere;
  width: 100%;

  > :last-child {
    margin-bottom: 0;
  }
`;

export const Panel = styled.div`
  ${cardStyle};
  padding: 24px 24px 32px;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 16px;
  }
`;

// As wide as the text below it, so the date and the buttons line up with its edges
export const PanelHeader = styled.div`
  align-items: center;
  border-bottom: 1px solid ${colors.borderSubtle};
  display: flex;
  gap: 16px;
  justify-content: space-between;
  margin: 0 auto 24px;
  max-width: ${`${CONTENT_WIDTH}px`};
  min-height: 34px;
  padding-bottom: 16px;
`;

export const Updated = styled.div`
  color: ${colors.secondary};
  font-size: 13px;
  line-height: 1.4;
`;
