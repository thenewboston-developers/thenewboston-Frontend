import {Link} from 'react-router-dom';
import styled, {css, keyframes} from 'styled-components';

import {fonts} from 'styles';

import {caption, hub, placeholder} from '../theme';

// The deep green of the valley at night, which the picture fades into where the words sit
const NIGHT = '#05130e';
const NARROW = '760px';
const PHONE = '520px';

const eventBox = css`
  border-radius: 16px;
  min-height: 66px;
`;

const pulse = keyframes`
  0% {
    box-shadow: 0 0 0 0 #3ddc9799;
  }

  70%, 100% {
    box-shadow: 0 0 0 7px #3ddc9700;
  }
`;

export const Actions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  margin-top: 26px;

  @container (max-width: ${PHONE}) {
    flex-direction: column;
    gap: 6px;
    margin-top: 22px;
  }
`;
export const Backdrop = styled.img`
  height: 100%;
  inset: 0;
  object-fit: cover;
  object-position: 60% 50%;
  position: absolute;
  width: 100%;
  z-index: -2;

  /* On a phone the picture sits above the words, like the cover of a game */
  @container (max-width: ${PHONE}) {
    aspect-ratio: 16 / 9;
    display: block;
    height: auto;
    object-position: 70% 50%;
    position: relative;
  }
`;
export const Billboard = styled.section`
  background: ${NIGHT};
  border: 1px solid ${hub.line};
  border-radius: 28px;
  color: #ffffff;
  container-type: inline-size;
  isolation: isolate;
  min-width: 0;
  overflow: hidden;
  position: relative;
  transition:
    border-color 0.25s ease,
    box-shadow 0.25s ease;

  &:hover {
    border-color: #8fd69466;
    box-shadow: 0 26px 60px -30px #8fd69480;
  }
`;
export const Description = styled.p`
  color: #ffffffd9;
  font-size: 17px;
  line-height: 1.55;
  margin: 12px 0 0;
  max-width: 440px;

  @container (max-width: ${PHONE}) {
    font-size: 16px;
  }
`;
export const Event = styled(Link)`
  ${eventBox};
  align-items: center;
  backdrop-filter: blur(14px);
  background: #05130ead;
  border: 1px solid ${hub.lineStrong};
  color: #ffffff;
  display: flex;
  gap: 10px;
  padding: 10px 12px 10px 16px;
  position: relative;
  text-decoration: none;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
  z-index: 1;

  svg {
    color: #ffffff99;
    flex-shrink: 0;
  }

  &:hover {
    background: #0b2a1ed9;
    border-color: #8fd69499;
    text-decoration: none;
  }

  &:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 2px;
  }
`;
export const EventPlaceholder = styled.div`
  ${eventBox};
  ${placeholder};
  border-radius: 16px;
`;
export const EventSummary = styled.span<{$live: boolean}>`
  ${caption};
  align-items: center;
  color: ${({$live}) => ($live ? hub.green : '#ffffffb3')};
  display: flex;
  font-size: 10px;
  gap: 7px;
`;
export const EventText = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
`;
export const EventTitle = styled.span`
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
export const Eyebrow = styled.p`
  ${caption};
  align-items: center;
  color: #c9efc5;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin: 0 0 10px;
  min-height: 24px;
`;
export const Facts = styled.ul`
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  gap: 8px;
  list-style: none;
  margin: 20px 0 0;
  padding: 0;

  li {
    align-items: center;
    backdrop-filter: blur(10px);
    background: #ffffff14;
    border: 1px solid #ffffff1f;
    border-radius: 999px;
    display: inline-flex;
    font-weight: ${fonts.weight.semiBold};
    gap: 7px;
    padding: 6px 12px;
  }

  li span {
    color: #ffffffa6;
    font-weight: ${fonts.weight.regular};
  }

  svg {
    color: #c9efc5;
  }
`;
export const Layout = styled.div`
  align-items: end;
  display: grid;
  gap: 28px;
  grid-template-columns: minmax(0, 1fr) minmax(0, 300px);
  min-height: 452px;
  padding: 40px;

  @container (max-width: ${NARROW}) {
    gap: 22px;
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;
    padding: 116px 28px 24px;
  }

  @container (max-width: ${PHONE}) {
    margin-top: -44px;
    padding: 0 20px 20px;
  }
`;
export const Live = styled.span`
  align-items: center;
  background: #05130ecc;
  border: 1px solid #3ddc9766;
  border-radius: 999px;
  color: ${hub.green};
  display: inline-flex;
  font-size: 10px;
  gap: 7px;
  padding: 3px 10px;
`;
export const LiveDot = styled.span`
  background: ${hub.green};
  border-radius: 50%;
  flex-shrink: 0;
  height: 7px;
  width: 7px;

  @media (prefers-reduced-motion: no-preference) {
    animation: ${pulse} 2s ease-out infinite;
  }
`;
export const Pitch = styled.div`
  min-width: 0;
`;
// The whole billboard opens Tribes: this link's hit area is stretched over it, under the other links
export const Primary = styled(Link)`
  align-items: center;
  background: #ffffff;
  border-radius: 999px;
  color: ${NIGHT};
  display: inline-flex;
  font-size: 16px;
  font-weight: ${fonts.weight.bold};
  gap: 10px;
  min-height: 52px;
  padding: 0 22px 0 26px;
  text-decoration: none;
  transition: background 0.2s ease;

  svg {
    transition: transform 0.2s ease;
  }

  &::after {
    content: '';
    inset: 0;
    position: absolute;
  }

  &:hover {
    background: #d9f7d5;
    text-decoration: none;
  }

  &:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 3px;
  }

  @container (max-width: ${PHONE}) {
    justify-content: center;
    width: 100%;
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    ${Billboard}:hover & svg {
      transform: translateX(4px);
    }
  }
`;
export const Schedule = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr);
  /* Room for two tournaments from the first paint */
  min-height: 142px;
  min-width: 0;

  @container (max-width: ${NARROW}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    min-height: 66px;
  }

  @container (max-width: ${PHONE}) {
    grid-template-columns: minmax(0, 1fr);
    min-height: 142px;
  }
`;
export const ScheduleNote = styled.p`
  align-self: end;
  color: #ffffffb3;
  font-size: 13px;
  line-height: 1.5;
  margin: 0;
`;
export const Scrim = styled.div`
  background:
    linear-gradient(90deg, ${NIGHT}f5 0%, ${NIGHT}d9 32%, ${NIGHT}59 58%, ${NIGHT}00 80%),
    linear-gradient(0deg, ${NIGHT}d9 0%, ${NIGHT}00 48%);
  inset: 0;
  position: absolute;
  z-index: -1;

  /* Stacked, the words reach further across, so the night comes up from below as well */
  @container (max-width: ${NARROW}) {
    background:
      linear-gradient(90deg, ${NIGHT}e6 0%, ${NIGHT}a6 46%, ${NIGHT}26 100%),
      linear-gradient(0deg, ${NIGHT} 0%, ${NIGHT}e6 30%, ${NIGHT}00 72%);
  }

  @container (max-width: ${PHONE}) {
    aspect-ratio: 16 / 9;
    background: linear-gradient(180deg, ${NIGHT}00 40%, ${NIGHT}b3 78%, ${NIGHT} 100%);
    inset: 0 0 auto;
  }
`;
export const Secondary = styled(Link)`
  align-items: center;
  color: #ffffff;
  display: inline-flex;
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  min-height: 44px;
  position: relative;
  text-decoration: underline;
  text-decoration-color: #ffffff66;
  text-underline-offset: 5px;
  z-index: 1;

  &:hover {
    text-decoration-color: #ffffff;
  }

  &:focus-visible {
    border-radius: 4px;
    outline: 3px solid #ffffff;
    outline-offset: 3px;
  }
`;
export const Title = styled.h2`
  font-size: clamp(44px, 9cqi, 76px);
  font-weight: ${fonts.weight.extraBold};
  letter-spacing: -0.045em;
  line-height: 1;
  margin: 0;
  text-shadow: 0 2px 24px #05130e99;
`;
