import styled from 'styled-components';

import {sideTimeStyle, timeStyle} from 'pages/Feed/Message/Styles';
import {colors, fonts, radii} from 'styles';

// Quiet, so it reads as part of the name and not as a warning
export const Badge = styled.span`
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.pill};
  color: ${colors.palette.blue[800]};
  flex-shrink: 0;
  font-size: 11px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 16px;
  padding: 1px 7px;
`;

export const SideTime = styled.time`
  ${sideTimeStyle};
`;

export const Time = styled.time`
  ${timeStyle};
  flex-shrink: 0;
`;
