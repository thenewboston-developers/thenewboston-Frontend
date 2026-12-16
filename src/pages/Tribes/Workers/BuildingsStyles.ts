import styled from 'styled-components';

import {easing, fonts, palette} from '../theme';

export {Badge, Button, Card, Eyebrow, Muted} from '../Styles';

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

// What the country makes and uses in an hour, a good to a row
export const Flow = styled.table`
  border-collapse: collapse;
  font: 500 13.5px/1.3 ${fonts.ui};
  min-width: 460px;
  text-align: left;
  width: 100%;

  caption {
    caption-side: top;
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 650;
    padding: 0 0 6px;
    text-align: left;
  }

  td,
  tbody th {
    border-top: 1px solid ${palette.lineSoft};
    font-feature-settings: 'tnum';
    font-weight: 500;
    padding: 9px 10px;
    vertical-align: middle;
  }

  thead th {
    color: ${palette.faint};
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    padding: 6px 10px;
    text-transform: uppercase;
    white-space: nowrap;
  }

  td:last-child {
    text-align: right;
  }
`;

export const FlowArrow = styled.span`
  color: ${palette.moss};
  position: absolute;
  right: -15px;
  top: 23px;
`;

export const FlowScroll = styled.div`
  margin-top: 16px;
  overflow-x: auto;
`;

export const Good = styled.span`
  align-items: center;
  color: ${palette.text};
  display: inline-flex;
  font-weight: 600;
  gap: 8px;
`;

export const Group = styled.div`
  display: grid;
  gap: 8px;
  margin-top: 20px;

  h3 {
    margin: 0;
  }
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

// What is left of a good after the country's own work has taken its share. Red when the work takes more than is made.
export const Net = styled.span<{$short: boolean}>`
  color: ${({$short}) => ($short ? palette.emberDeep : palette.text)};
  font-weight: 650;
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

// One building, which opens on the map
export const Site = styled.button`
  align-items: center;
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 12px;
  color: ${palette.text};
  cursor: pointer;
  display: flex;
  font: 600 14px/1.3 ${fonts.ui};
  gap: 10px;
  padding: 8px 10px;
  text-align: left;
  transition: border-color 0.15s ${easing.out};
  width: 100%;

  &:hover {
    border-color: ${palette.moss};
  }

  &:focus-visible {
    box-shadow: 0 0 0 3px rgba(44, 107, 85, 0.35);
    outline: none;
  }
`;

export const SiteMain = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;

  small {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 500;
  }
`;

export const Sites = styled.div`
  display: grid;
  gap: 6px;
  grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
`;

export const StepArt = styled.div`
  align-items: center;
  display: flex;
  height: 64px;
  justify-content: center;
  margin-bottom: 8px;
`;

export const VisuallyHidden = styled.span`
  clip: rect(0 0 0 0);
  height: 1px;
  margin: -1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;
