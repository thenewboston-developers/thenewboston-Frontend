import styled from 'styled-components';

import {palette} from '../theme';

export {Button, Card, Eyebrow, Muted} from '../Styles';

export const BuildingsAction = styled.div`
  margin-top: 18px;
`;

export const BuildingsCard = styled.div`
  align-items: center;
  display: grid;
  gap: 24px;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
`;

export const DayNight = styled.div`
  align-items: center;
  display: grid;
  gap: 0 6px;
  grid-template-columns: repeat(2, auto);

  > svg:first-child {
    color: ${palette.goldDeep};
  }

  > svg:nth-child(2) {
    color: ${palette.moss};
    grid-column: 2;
    grid-row: 1 / span 2;
  }

  > svg:last-child {
    color: ${palette.forest};
  }
`;

export const FlowArrow = styled.span`
  color: ${palette.moss};
  position: absolute;
  right: -15px;
  top: 23px;
`;

export const Harvest = styled.div`
  align-items: flex-end;
  display: flex;
  justify-content: center;
  max-width: 84px;
  width: 100%;

  > svg {
    height: auto;
    width: 42%;
  }

  > svg:nth-child(2) {
    width: 56%;
  }

  > svg + svg {
    margin-left: -20%;
  }
`;

export const Production = styled.figure`
  background: linear-gradient(120deg, #f0f6ed, ${palette.paper});
  border: 1px solid #dce7d7;
  border-radius: 16px;
  margin: 0;
  min-width: 0;
  padding: 16px;

  figcaption {
    border-top: 1px solid #dce7d7;
    color: ${palette.muted};
    font-size: 11.5px;
    line-height: 1.5;
    margin-top: 16px;
    padding-top: 12px;
    text-align: center;
  }
`;

export const ProductionHeading = styled.div`
  align-items: center;
  color: ${palette.forest};
  display: flex;
  font-size: 12px;
  font-weight: 650;
  gap: 7px;
  justify-content: center;
  line-height: 1.5;
  margin-bottom: 12px;
  text-align: center;

  svg {
    flex-shrink: 0;
  }
`;

export const ProductionSteps = styled.ol`
  color: ${palette.text};
  display: grid;
  font-size: 12px;
  font-weight: 650;
  gap: 12px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  line-height: 1.4;
  list-style: none;
  margin: 0;
  padding: 0;
  text-align: center;

  li {
    min-width: 0;
    position: relative;
  }

  span {
    display: block;
  }
`;

export const StepArt = styled.div`
  align-items: center;
  display: flex;
  height: 64px;
  justify-content: center;
  margin-bottom: 8px;
`;
