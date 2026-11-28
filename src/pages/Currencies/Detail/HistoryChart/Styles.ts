import styled from 'styled-components';

import {colors, fonts, radii, shadows} from 'styles';

// The negative margin lines the labels of the vertical axis up with the text around the chart
export const Container = styled.div`
  margin-left: -8px;
  min-width: 0;
`;

export const Tooltip = styled.div`
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  box-shadow: ${shadows.popover};
  padding: 10px 12px;
`;

export const TooltipDate = styled.div`
  color: ${colors.secondary};
  font-size: 12px;
  line-height: 1.4;
  margin-top: 2px;
`;

export const TooltipValue = styled.div`
  color: ${colors.primary};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  line-height: 1.4;
`;
