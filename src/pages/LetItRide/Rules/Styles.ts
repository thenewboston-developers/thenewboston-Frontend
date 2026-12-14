import styled from 'styled-components';

import {focusRing, table, tablePanel, toolButton} from '../theme';

export const Body = styled.div`
  color: #cbd6eb;
  font-size: 14px;
  line-height: 1.65;
  padding: 0 24px 18px;

  details {
    border-top: 1px solid ${table.line};
  }

  li {
    margin-bottom: 8px;

    &::marker {
      color: ${table.gold};
      font-weight: 600;
    }
  }

  ol,
  ul {
    margin: 0 0 14px;
    padding-left: 22px;
  }

  p {
    margin: 0 0 14px;
  }

  strong {
    color: ${table.ivory};
  }

  summary {
    ${focusRing};
    color: ${table.goldLight};
    cursor: pointer;
    font-weight: 600;
    padding: 13px 0;
  }
`;

export const Close = styled.button`
  ${toolButton};
  padding: 0;
`;

export const Header = styled.div`
  align-items: center;
  background: ${table.nightSoft};
  display: flex;
  gap: 10px;
  justify-content: space-between;
  padding: 14px 14px 14px 24px;
  position: sticky;
  top: 0;
`;

export const Help = styled.button`
  ${toolButton};
  background: ${table.nightSoft};
  border-color: ${table.rim};
  margin-left: 8px;

  @container (max-width: 650px) {
    margin-left: 2px;
  }

  @container (max-width: 350px) {
    span {
      display: none;
    }
  }
`;

export const Rules = styled.dialog`
  ${tablePanel};
  box-shadow: 0 24px 96px #00081380;
  max-height: 85dvh;
  max-width: calc(100% - 24px);
  overscroll-behavior: contain;
  padding: 0;
  width: 560px;

  &::backdrop {
    background: #020717b8;
    backdrop-filter: blur(4px);
  }
`;
