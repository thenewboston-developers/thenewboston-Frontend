import styled, {keyframes} from 'styled-components';

import {fonts} from 'styles';

import {focusRing, PrimaryButton, QuietButton} from '../Styles';
import {night} from '../theme';

const arrive = keyframes`
  from {
    opacity: 0;
    transform: translateY(24px) scale(0.97);
  }
`;

export const Actions = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 16px;
  width: 100%;

  ${PrimaryButton} {
    flex: 1;
  }

  ${QuietButton} {
    min-height: 48px;
  }
`;

export const Backdrop = styled.div`
  align-items: center;
  background: radial-gradient(circle at 50% 45%, #070b1acc, #070b1a66);
  display: flex;
  inset: 0;
  justify-content: center;
  overflow-y: auto;
  padding: 16px;
  position: absolute;
`;

export const Card = styled.section`
  align-items: center;
  background: ${night.glass};
  backdrop-filter: blur(14px);
  border: 1px solid ${night.lineStrong};
  border-radius: 28px;
  box-shadow: 0 24px 70px #00000080;
  color: ${night.ink};
  cursor: default;
  display: flex;
  flex-direction: column;
  margin: auto;
  max-width: 100%;
  padding: 10px 20px 20px;
  text-align: center;
  width: 352px;

  @media (prefers-reduced-motion: no-preference) {
    animation: ${arrive} 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }
`;

export const Coins = styled.div<{$good: boolean}>`
  align-items: center;
  background: ${({$good}) => ($good ? `${night.green}1f` : '#ffffff0f')};
  border-radius: 14px;
  color: ${({$good}) => ($good ? '#8df0c4' : night.muted)};
  display: flex;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  justify-content: center;
  line-height: 1.35;
  margin-top: 12px;
  min-height: 44px;
  padding: 4px 14px;
  width: 100%;

  button {
    ${focusRing};
    background: none;
    border: 0;
    color: inherit;
    cursor: pointer;
    font: inherit;
    min-height: 40px;
    padding: 0;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

export const Facts = styled.p`
  color: ${night.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 14px;
  gap: 4px 14px;
  justify-content: center;
  margin: 8px 0 0;
`;

export const Picture = styled.canvas`
  height: 210px;
  margin-bottom: -4px;
  width: 210px;

  @media (max-height: 640px) {
    height: 150px;
    width: 150px;
  }
`;

export const Score = styled.p`
  font-size: 46px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  line-height: 1.05;
  margin: 2px 0 0;
`;

/* Room for two lines, so the card never grows while the flight is being saved */
export const Standing = styled.p`
  align-items: center;
  display: flex;
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  justify-content: center;
  line-height: 1.4;
  margin: 8px 0 0;
  min-height: 42px;
  overflow-wrap: anywhere;
`;

export const Tag = styled.p<{$on: boolean}>`
  background: ${night.green};
  border-radius: 999px;
  color: ${night.greenInk};
  font-size: 13px;
  font-weight: ${fonts.weight.bold};
  margin: 0;
  padding: 3px 12px;
  visibility: ${({$on}) => ($on ? 'visible' : 'hidden')};
`;
