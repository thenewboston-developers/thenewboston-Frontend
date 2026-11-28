import styled, {css} from 'styled-components';

import UIcon from 'components/Icon';
import UPagination from 'components/Pagination';
import {breakpoints, cardStyle, colors, fonts, pagePadding, radii, shadows} from 'styles';

const CHEVRON_COLOR = encodeURIComponent(colors.secondary);
const CHEVRON_ICON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24'%3E%3Cpath fill='${CHEVRON_COLOR}' d='M7 10l5 5 5-5z'/%3E%3C/svg%3E")`;
const CONTROL_HEIGHT = 44;

const controlMixin = css`
  background-color: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  color: ${colors.primary};
  font-family: ${fonts.family.default};
  font-size: 14px;
  height: ${`${CONTROL_HEIGHT}px`};
  outline: none;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;

  &:hover {
    border-color: ${colors.borderDarker};
  }

  /* The border shares the color of shadows.focusRing, so the border and the ring read as a single outline */
  &:focus {
    border-color: ${colors.palette.blue[500]};
    box-shadow: ${shadows.focusRing};
  }
`;

export const CardsContainer = styled.div`
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(auto-fill, minmax(min(290px, 100%), 1fr));

  @media (max-width: ${breakpoints.mini}) {
    gap: 16px;
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ClearSearchButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: 50%;
  color: ${colors.secondary};
  cursor: pointer;
  display: flex;
  height: 28px;
  justify-content: center;
  outline: none;
  padding: 0;
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  transition:
    background 0.15s ease,
    color 0.15s ease;
  width: 28px;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover {
    background: ${colors.whiteHover};
    color: ${colors.primary};
  }
`;

export const Container = styled.div`
  ${pagePadding};
`;

export const Content = styled.div`
  margin: 0 auto;
  max-width: 1200px;
  width: 100%;
`;

export const EmptyAction = styled.button`
  background: ${colors.buttonDark};
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.white};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  margin-top: 20px;
  min-height: 40px;
  outline: none;
  padding: 0 20px;
  transition: background 0.15s ease;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover {
    background: ${colors.buttonDarkHover};
  }
`;

export const EmptyDescription = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  margin: 6px 0 0;
  max-width: 480px;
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

export const EmptyState = styled.div`
  ${cardStyle};
  align-items: center;
  display: flex;
  flex-direction: column;
  padding: 56px 24px;
  text-align: center;
`;

export const EmptyTitle = styled.h3`
  color: ${colors.primary};
  font-size: 17px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.4;
  overflow-wrap: anywhere;
`;

// The margin keeps the heading clear of the top edge when a change of page scrolls the list back into view
export const Explore = styled.section`
  scroll-margin-top: 20px;
`;

export const FiltersContainer = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: 12px;

  @media (max-width: ${breakpoints.tablet}) {
    flex-shrink: 1;
  }

  @media (max-width: ${breakpoints.mini}) {
    align-items: stretch;
    flex-direction: column;
  }
`;

export const Introduction = styled.header`
  align-items: center;
  display: flex;
  gap: 20px;
  justify-content: space-between;
  margin-bottom: 24px;

  a {
    align-items: center;
    border-radius: ${radii.small};
    color: ${colors.secondary};
    display: inline-flex;
    flex-shrink: 0;
    font-size: 14px;
    font-weight: ${fonts.weight.semiBold};
    gap: 8px;
    min-height: 44px;

    &:focus-visible {
      outline: 2px solid ${colors.palette.blue[500]};
      outline-offset: 4px;
    }

    &:hover {
      color: ${colors.primary};
    }
  }

  @media (max-width: ${breakpoints.mini}) {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 20px;
  }
`;

export const IntroductionDescription = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  margin: 6px 0 0;
`;

export const PageTitle = styled.h1`
  color: ${colors.primary};
  font-size: 28px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.04em;
  line-height: 1.25;
`;

export const Pagination = styled(UPagination)`
  margin-top: 32px;
`;

// The currencies of the previous request stay in place while the next ones are on their way
export const Results = styled.div<{$isLoading: boolean}>`
  transition: opacity 0.15s ease;

  ${({$isLoading}) =>
    $isLoading &&
    css`
      opacity: 0.5;
      pointer-events: none;
    `}
`;

export const ScopeButton = styled.button<{$isActive: boolean}>`
  align-items: center;
  background: ${({$isActive}) => ($isActive ? colors.primary : colors.white)};
  border: 1px solid ${({$isActive}) => ($isActive ? colors.primary : colors.borderSubtle)};
  border-radius: ${radii.pill};
  color: ${({$isActive}) => ($isActive ? colors.white : colors.primary)};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font-family: ${fonts.family.default};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  height: 36px;
  outline: none;
  padding: 0 14px;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
  white-space: nowrap;

  &:focus-visible {
    box-shadow:
      0 0 0 2px ${colors.white},
      0 0 0 4px ${colors.palette.blue[500]};
  }

  &:hover {
    border-color: ${({$isActive}) => ($isActive ? colors.primary : colors.borderDarker)};
  }
`;

export const ScopeCount = styled.span`
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.medium};
  opacity: 0.7;
`;

// The padding and the negative margin leave room for the focus rings, which the scrolling overflow would clip
export const Scopes = styled.div`
  display: flex;
  gap: 8px;
  margin: -4px -4px 16px;
  overflow-x: auto;
  padding: 4px;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

export const SearchContainer = styled.div`
  min-width: 0;
  position: relative;
  width: 320px;

  @media (max-width: ${breakpoints.tablet}) {
    flex: 1;
    width: auto;
  }

  @media (max-width: ${breakpoints.mini}) {
    flex: none;
  }
`;

export const SearchIcon = styled(UIcon)`
  color: ${colors.secondary};
  left: 14px;
  pointer-events: none;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
`;

export const SearchInput = styled.input<{$hasValue: boolean}>`
  ${controlMixin};
  padding: ${({$hasValue}) => ($hasValue ? '0 42px' : '0 14px 0 42px')};
  text-overflow: ellipsis;
  width: 100%;

  /* Firefox lowers the opacity of placeholders by default, which would drop the text below the 4.5:1 contrast ratio */
  &::placeholder {
    color: ${colors.secondary};
    opacity: 1;
  }
`;

export const SectionDescription = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  margin: 6px 0 0;
  overflow-wrap: anywhere;
`;

export const SectionHeader = styled.div`
  align-items: flex-end;
  display: flex;
  gap: 24px;
  justify-content: space-between;
  margin-bottom: 20px;

  @media (max-width: ${breakpoints.tablet}) {
    align-items: stretch;
    flex-direction: column;
    gap: 16px;
  }
`;

export const SectionHeading = styled.div`
  min-width: 0;
`;

export const SectionTitle = styled.h2`
  color: ${colors.primary};
  font-size: 22px;
  letter-spacing: -0.03em;
`;

export const SortSelect = styled.select`
  ${controlMixin};
  appearance: none;
  background-image: ${CHEVRON_ICON};
  background-position: right 14px center;
  background-repeat: no-repeat;
  cursor: pointer;
  flex-shrink: 0;
  padding: 0 40px 0 14px;
  width: 200px;

  @media (max-width: ${breakpoints.mini}) {
    width: 100%;
  }
`;
