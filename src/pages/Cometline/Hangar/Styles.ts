import styled from 'styled-components';

import {fonts} from 'styles';

import {card, focusRing, PrimaryButton, QuietButton} from '../Styles';
import {night} from '../theme';

export const Card = styled.section`
  ${card};
`;

export const Comet = styled.button<{$on: boolean}>`
  ${focusRing};
  background: #ffffff0a;
  border: 1.5px solid ${({$on}) => ($on ? night.green : night.line)};
  border-radius: 14px;
  color: ${night.ink};
  cursor: pointer;
  font-family: ${fonts.family.default};
  min-width: 0;
  padding: 14px 8px 10px;
  text-align: center;

  &:hover {
    background: #ffffff17;
  }

  &:disabled {
    cursor: default;
  }
`;

export const Core = styled.span`
  border-radius: 50%;
  height: 9px;
  position: absolute;
  right: -2px;
  top: -2.5px;
  width: 9px;
`;

/* Holds the note, the offer or a problem, so choosing a comet never moves the panel */
export const Details = styled.div`
  align-items: center;
  display: flex;
  min-height: 88px;
  padding-top: 12px;
`;

export const Grid = styled.div`
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 12px;
`;

export const Name = styled.span`
  display: block;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  margin-top: 13px;
`;

export const Note = styled.p`
  color: ${night.muted};
  font-size: 13px;
  line-height: 1.5;
  margin: 0;

  strong {
    color: ${night.ink};
  }
`;

export const Offer = styled.div`
  width: 100%;
`;

export const OfferActions = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 8px;

  ${PrimaryButton}, ${QuietButton} {
    flex: 1;
    font-size: 14px;
    min-height: 44px;
  }
`;

export const Problem = styled.p`
  color: ${night.red};
  font-size: 13px;
  line-height: 1.5;
  margin: 0;
`;

export const Status = styled.span`
  align-items: center;
  color: ${night.muted};
  display: flex;
  font-size: 12px;
  gap: 3px;
  justify-content: center;
  margin-top: 2px;
`;

export const Tail = styled.span`
  border-radius: 999px;
  display: block;
  height: 4px;
  margin: 0 auto;
  position: relative;
  width: 72%;
`;
