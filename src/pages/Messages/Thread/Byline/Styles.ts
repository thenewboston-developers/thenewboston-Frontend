import styled from 'styled-components';

import {sideTimeStyle, timeStyle} from 'pages/Feed/Message/Styles';

export const SideTime = styled.time`
  ${sideTimeStyle};
`;

export const Time = styled.time`
  ${timeStyle};
  flex-shrink: 0;
`;
