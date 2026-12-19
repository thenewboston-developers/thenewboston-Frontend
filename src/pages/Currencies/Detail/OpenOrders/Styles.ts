import styled from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, shadows} from 'styles';

export const Container = styled.section`
  ${cardStyle};
  min-width: 0;
  padding: 20px 24px 8px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 20px 16px 8px;
  }
`;

export const Header = styled.div`
  align-items: baseline;
  display: flex;
  gap: 12px;
  justify-content: space-between;

  a {
    border-radius: 2px;
    color: ${colors.palette.blue[600]};
    font-size: 13px;
    font-weight: ${fonts.weight.semiBold};
    outline: none;
    white-space: nowrap;
  }

  a:focus-visible {
    box-shadow: ${shadows.focusRing};
  }
`;

export const Heading = styled.h2`
  color: ${colors.primary};
  font-size: 16px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.01em;
  margin: 0;
`;

export const List = styled.ul`
  list-style: none;
  margin: 8px 0 0;
  padding: 0;

  li:not(:last-child) {
    border-bottom: 1px solid ${colors.borderSubtle};
  }
`;

export const Note = styled.p`
  color: ${colors.secondary};
  font-size: 13px;
  line-height: 1.5;
  margin: 4px 0 0;
`;
