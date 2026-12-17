import styled from 'styled-components';

import {colors, markdownStyle} from 'styles';

export const Container = styled.div`
  ${markdownStyle};
  font-size: 15px;
  overflow-wrap: anywhere;

  > :last-child {
    margin-bottom: 0;
  }

  a {
    color: ${colors.palette.blue[600]};
    text-decoration: underline;
  }

  pre {
    overflow-x: auto;
  }
`;
