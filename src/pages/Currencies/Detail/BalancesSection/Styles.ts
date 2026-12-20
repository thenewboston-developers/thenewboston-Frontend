import styled, {css} from 'styled-components';

import UPagination from 'components/Pagination';
import {breakpoints, colors, fonts, radii} from 'styles';

import {
  emptyStateStyle,
  emptySubtextStyle,
  emptyTextStyle,
  ITEM_CONTAINER,
  loaderPanelStyle,
  tableBodyStyle,
  tableDataStyle,
  tableHeadStyle,
  tableStyle,
  tableWrapperStyle,
} from '../mixins';

const BALANCE_COLUMN_MINI_WIDTH = 108;
const BALANCE_COLUMN_MOBILE_WIDTH = 120;
const PERCENTAGE_COLUMN_MOBILE_WIDTH = 96;
const PERCENTAGE_WIDTH = 56;
const RANK_COLUMN_MOBILE_WIDTH = 48;
const RANK_COLUMN_WIDTH = 72;
// What the holders after the largest ones have between them
const REST_COLOR = colors.palette.gray[400];
const SHARE_TRACK_WIDTH = 96;
// One hue from dark to light, for the largest holder down to the fifth largest
const STEP_COLORS = [
  colors.palette.blue[800],
  colors.palette.blue[500],
  colors.palette.blue[400],
  colors.palette.blue[300],
  colors.palette.blue[200],
];

const getStepColor = ($step: number | null): string => ($step === null ? REST_COLOR : STEP_COLORS[$step] || REST_COLOR);

// Shared by the head and the data cells. Small screens use a fixed table layout (see tableStyle), which reads the column
// widths from the first row: the rank and the numeric columns are explicit, so the user column takes what is left and
// truncates the username instead of growing the table
const columnMixin = css`
  &:first-child {
    padding-left: 16px;
    padding-right: 8px;
    text-align: center;
    width: ${`${RANK_COLUMN_WIDTH}px`};
  }

  @media (max-width: ${breakpoints.mobile}) {
    &:first-child {
      padding-left: 12px;
      padding-right: 0;
      width: ${`${RANK_COLUMN_MOBILE_WIDTH}px`};
    }

    &:nth-child(3) {
      padding-left: 0;
      width: ${`${BALANCE_COLUMN_MOBILE_WIDTH}px`};
    }

    &:nth-child(4) {
      padding-left: 0;
      width: ${`${PERCENTAGE_COLUMN_MOBILE_WIDTH}px`};
    }
  }

  /* Phones have no room for the percentage column, StackedPercentage shows the value below the balance instead */
  @media (max-width: ${breakpoints.mini}) {
    &:nth-child(3) {
      width: ${`${BALANCE_COLUMN_MINI_WIDTH}px`};
    }

    &:nth-child(4) {
      display: none;
    }
  }
`;

export const Balance = styled.div`
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  text-align: right;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mini}) {
    font-size: 14px;
  }
`;

export const Container = styled.div``;

// The supply as one bar, split among its largest holders. The gap of the color of the card tells two neighbors apart
// whatever their colors
export const Distribution = styled.div`
  display: flex;
  gap: 2px;
  height: 8px;
  margin-bottom: 12px;
`;

export const EmptyState = styled.div`
  ${emptyStateStyle};
`;

export const EmptySubtext = styled.div`
  ${emptySubtextStyle};
`;

export const EmptyText = styled.div`
  ${emptyTextStyle};
`;

// The chip sits right after the username, which gives up its room first
export const Holder = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  min-width: 0;
`;

export const LoaderPanel = styled.div`
  ${loaderPanelStyle};
`;

export const Pagination = styled(UPagination)`
  margin-top: 24px;
`;

// The fixed width keeps the bars of every row aligned, whatever the number of digits next to them
export const Percentage = styled.div`
  color: ${colors.secondary};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.medium};
  min-width: ${`${PERCENTAGE_WIDTH}px`};
  text-align: right;
  white-space: nowrap;
`;

export const Rank = styled.div`
  color: ${colors.secondary};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};

  @media (max-width: ${breakpoints.mobile}) {
    font-size: 13px;
  }
`;

export const RankBadge = styled.img`
  display: block;
  height: 32px;
  margin: 0 auto;
  width: 32px;

  @media (max-width: ${breakpoints.mobile}) {
    height: 28px;
    width: 28px;
  }
`;

// A part that is too small to draw keeps a sliver, so every holder of the bar can be pointed at
export const Segment = styled.div<{$step: number | null}>`
  background: ${({$step}) => getStepColor($step)};
  border-radius: ${radii.pill};
  flex-basis: 0;
  min-width: 4px;
`;

export const SelfChip = styled.span`
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.pill};
  color: ${colors.palette.blue[600]};
  flex-shrink: 0;
  font-size: 11px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.5;
  padding: 2px 8px;
`;

export const Share = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  justify-content: flex-end;
`;

export const ShareFill = styled.div<{$step: number | null}>`
  background: ${({$step}) => getStepColor($step)};
  border-radius: ${radii.pill};
  height: 100%;
  min-width: 2px;
`;

// Tablets and phones give the column a fixed width that only fits the number
export const ShareTrack = styled.div`
  background: ${colors.palette.gray[200]};
  border-radius: ${radii.pill};
  flex-shrink: 0;
  height: 6px;
  overflow: hidden;
  width: ${`${SHARE_TRACK_WIDTH}px`};

  @container ${ITEM_CONTAINER} (max-width: 600px) {
    display: none;
  }

  @media (max-width: ${breakpoints.mobile}) {
    display: none;
  }
`;

// Only rendered on phones, where the percentage column is hidden (see columnMixin)
export const StackedPercentage = styled.div`
  color: ${colors.secondary};
  display: none;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.medium};
  line-height: 1.4;
  margin-top: 2px;
  text-align: right;
  white-space: nowrap;

  @media (max-width: ${breakpoints.mini}) {
    display: block;
  }
`;

export const Summary = styled.div`
  margin: 0 0 16px;
`;

export const SummaryText = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
  margin: 0;

  strong {
    color: ${colors.primary};
    font-weight: ${fonts.weight.semiBold};
  }
`;

export const Table = styled.table`
  ${tableStyle};
`;

export const TableBody = styled.tbody`
  ${tableBodyStyle};
`;

export const TableData = styled.td`
  ${tableDataStyle};
  ${columnMixin};
`;

export const TableHead = styled.th`
  ${tableHeadStyle};
  ${columnMixin};

  &:nth-child(3),
  &:last-child {
    text-align: right;
  }
`;

export const TableHeader = styled.thead``;

// The row of the member who is looking keeps a tint, so it is found at a glance
export const TableRow = styled.tr<{$isSelf?: boolean}>`
  ${({$isSelf}) =>
    $isSelf &&
    css`
      && {
        background: ${colors.palette.blue[50]};
      }
    `}
`;

export const TableWrapper = styled.div`
  ${tableWrapperStyle};
`;
