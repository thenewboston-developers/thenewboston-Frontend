import styled from 'styled-components';

import {breakpoints, colors, controlStyle, fonts, radii} from 'styles';

const CHEVRON_COLOR = encodeURIComponent(colors.secondary);
const CHEVRON_ICON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24'%3E%3Cpath fill='${CHEVRON_COLOR}' d='M7 10l5 5 5-5z'/%3E%3C/svg%3E")`;

// Two cards side by side in the column of the profile, one on a phone
export const Cards = styled.div`
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(auto-fill, minmax(min(290px, 100%), 1fr));

  @media (max-width: ${breakpoints.mini}) {
    gap: 16px;
    grid-template-columns: minmax(0, 1fr);
  }
`;

// On a phone the page has no padding of its own, the gutters line the tab up with the top of the profile
export const Container = styled.div`
  margin: 0 auto;
  max-width: 720px;
  width: 100%;

  @media (max-width: ${breakpoints.mini}) {
    width: calc(100% - 48px);
  }
`;

export const FilterButton = styled.button<{$isActive: boolean}>`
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

export const FilterCount = styled.span`
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.medium};
  opacity: 0.7;
`;

export const Filters = styled.div`
  display: flex;
  gap: 8px;
`;

export const SortSelect = styled.select`
  ${controlStyle};
  appearance: none;
  background-image: ${CHEVRON_ICON};
  background-position: right 12px center;
  background-repeat: no-repeat;
  cursor: pointer;
  height: 40px;
  padding: 0 36px 0 14px;
  width: 184px;

  @media (max-width: ${breakpoints.mini}) {
    flex: 1;
    min-width: 160px;
  }
`;
