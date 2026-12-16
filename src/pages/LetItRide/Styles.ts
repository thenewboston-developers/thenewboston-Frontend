import styled from 'styled-components';

import {fonts} from 'styles';

import {table, tablePanel} from './theme';

export const Container = styled.div`
  background: ${table.night};
  font-family: ${fonts.family.navigation};
  min-height: 100%;
  padding: 0 clamp(16px, 2.1vw, 36px) 40px;

  @media (max-width: 650px) {
    padding: 0 12px 24px;
  }
`;

export const Content = styled.div`
  container-type: inline-size;
  margin: 0 auto;
  max-width: 1380px;
`;

export const Panel = styled.section`
  ${tablePanel};
  padding: 20px;

  @container (max-width: 500px) {
    padding: 16px;
  }
`;

export const PanelHeading = styled.h2`
  align-items: center;
  color: ${table.ivory};
  display: flex;
  font-size: 18px;
  font-weight: 650;
  gap: 10px;
  letter-spacing: -0.025em;
  line-height: 1.3;
  margin: 0;

  svg {
    color: ${table.gold};
    flex-shrink: 0;
  }
`;

export const PanelLead = styled.p`
  color: ${table.mist};
  font-size: 13px;
  line-height: 1.6;
  margin: 14px 0 0;
`;
