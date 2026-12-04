import styled from 'styled-components';

import {Actions as UActions} from '../Styles';
import {palette} from '../theme';

// The buttons that close a card, set off from what is said above them
export const CardActions = styled(UActions)`
  margin-top: 14px;
`;

// The country's weapons that are being made, beside the form that queues one
export const Making = styled.aside`
  border-left: 1px solid ${palette.lineSoft};
  min-width: 0;
  padding-left: 22px;

  > button {
    margin-top: 12px;
  }

  @media (max-width: 1100px) {
    border-left: 0;
    border-top: 1px solid ${palette.lineSoft};
    padding: 2px 0 0;
  }
`;

// A weapon that was queued a moment ago, so the player sees where their order went
export const MakingNew = styled.span`
  background: #e8f2e6;
  border: 1px solid #cfe2cb;
  border-radius: 999px;
  color: #2a6248;
  font-size: 10.5px;
  font-weight: 750;
  letter-spacing: 0.05em;
  line-height: 1;
  padding: 4px 8px;
  text-transform: uppercase;
  white-space: nowrap;
`;

// What a card says about its weapon or defense, line under line
export const Notes = styled.div`
  display: grid;
  gap: 4px;
  margin-top: 12px;
`;

// What stands in the way of the weapon, with the one step that clears it. The row keeps room for two lines and a
// button whether or not it holds them, so the form does not move as choices change.
export const PlanNote = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  min-height: 38px;

  > p {
    flex: 1 1 240px;
  }

  > button {
    flex-shrink: 0;
  }
`;

// The form that makes a weapon, with what the country is already making beside it
export const Workshop = styled.div`
  align-items: start;
  display: grid;
  gap: 22px;
  grid-template-columns: minmax(0, 1.75fr) minmax(260px, 1fr);

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
