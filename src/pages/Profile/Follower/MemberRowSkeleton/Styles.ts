import styled from 'styled-components';

import {breakpoints, colors} from 'styles';

// The blocks take the room of the parts of MemberRow, so the page does not move when the members arrive
export const Container = styled.li`
  align-items: center;
  display: flex;
  gap: 12px;
  line-height: 1;
  min-height: 68px;
  padding: 12px 16px;

  & + & {
    border-top: 1px solid ${colors.borderSubtle};
  }

  @media (max-width: ${breakpoints.mini}) {
    padding: 12px;
  }
`;

export const Identity = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
`;
