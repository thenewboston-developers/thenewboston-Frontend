import styled, {css} from 'styled-components';

import UPagination from 'components/Pagination';
import {breakpoints, cardStyle, colors, fonts, radii} from 'styles';

import {
  emptyStateStyle,
  emptySubtextStyle,
  emptyTextStyle,
  loaderPanelStyle,
  tableBodyStyle,
  tableDataStyle,
  tableHeadStyle,
  tableStyle,
  tableWrapperStyle,
} from '../mixins';

const AMOUNT_COLUMN_MOBILE_WIDTH = 132;

// Shared by the head and the data cells. Small screens use a fixed table layout (see tableStyle), which reads the column
// widths from the first row: the amount column is explicit, so the date column takes what is left and wraps its text
const columnMixin = css`
  @media (max-width: ${breakpoints.mobile}) {
    &:first-child {
      width: ${`${AMOUNT_COLUMN_MOBILE_WIDTH}px`};
    }
  }
`;

export const Amount = styled.div`
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  white-space: nowrap;
`;

export const ChartCaption = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  margin: 4px 0 0;
`;

export const ChartHeader = styled.div`
  margin-bottom: 16px;
`;

export const ChartPanel = styled.section`
  ${cardStyle};
  min-width: 0;
  padding: 24px;

  @media (max-width: ${breakpoints.mobile}) {
    padding: 20px 16px;
  }
`;

export const ChartTitle = styled.h2`
  color: ${colors.primary};
  font-size: 18px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.3;
`;

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const Date = styled.div`
  color: ${colors.secondary};
  font-variant-numeric: tabular-nums;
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

export const EmptyState = styled.div`
  ${emptyStateStyle};
`;

export const EmptySubtext = styled.div`
  ${emptySubtextStyle};
`;

export const EmptyText = styled.div`
  ${emptyTextStyle};
`;

export const LoaderPanel = styled.div`
  ${loaderPanelStyle};
`;

export const Pagination = styled(UPagination)`
  margin-top: 8px;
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
`;

export const TableHeader = styled.thead``;

export const TableRow = styled.tr``;

export const TableWrapper = styled.div`
  ${tableWrapperStyle};
`;
