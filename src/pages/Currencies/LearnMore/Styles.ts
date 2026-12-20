import styled, {css} from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, pagePadding, radii} from 'styles';

import steps from './assets/steps.webp';

const gold = '#ffce7c';
const heroBackground = '#0a0b0d';
const navigationHeight = '64px';

const example = css`
  ${cardStyle};
  font-variant-numeric: tabular-nums;
  padding: clamp(20px, 3cqw, 32px);
`;

const section = css`
  border-top: 1px solid ${colors.borderDarker};
  padding: clamp(32px, 5cqw, 56px) 0;
  scroll-margin-top: ${navigationHeight};

  h2 {
    font-size: clamp(23px, 3cqw, 30px);
    letter-spacing: -0.04em;
    line-height: 1.2;
    margin-bottom: 16px;
  }
`;

export const Actions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px clamp(18px, 2.5cqw, 28px);
  margin-top: 24px;

  a {
    align-items: center;
    color: ${colors.white};
    display: flex;
    font-size: 14px;
    font-weight: ${fonts.weight.semiBold};
    gap: 8px;
    min-height: 44px;
    text-underline-offset: 4px;
  }

  @container (max-width: 780px) {
    column-gap: 14px;

    a,
    button {
      font-size: 13px;
      gap: 4px;
    }

    button {
      padding: 10px 14px;
    }
  }

  @container (max-width: 650px) {
    justify-content: center;
    margin-top: 18px;
  }
`;

export const Answers = styled.div`
  ${cardStyle};
  padding: 0 clamp(16px, 2.6cqw, 28px);

  details + details {
    border-top: 1px solid ${colors.borderSubtle};
  }

  summary {
    align-items: center;
    cursor: pointer;
    display: flex;
    font-size: 16px;
    font-weight: ${fonts.weight.semiBold};
    gap: 12px;
    justify-content: space-between;
    letter-spacing: -0.015em;
    line-height: 1.45;
    list-style: none;
    padding: 20px 0;

    &::-webkit-details-marker {
      display: none;
    }

    &:hover {
      color: ${colors.accentHover};
    }
  }

  svg {
    color: ${colors.secondary};
    flex-shrink: 0;
  }

  details[open] svg {
    transform: rotate(180deg);
  }

  p {
    max-width: 72ch;
    padding: 0 24px 20px 0;
  }
`;

export const Artwork = styled.img`
  height: auto;
  mask-image:
    linear-gradient(to right, transparent, black 10%),
    linear-gradient(to bottom, transparent, black 4%, black 94%, transparent);
  mask-composite: intersect;
  width: 100%;

  @container (max-width: 650px) {
    grid-row: 1;
    margin: 0 auto;
    mask-image:
      linear-gradient(to bottom, black 94%, transparent),
      linear-gradient(to right, transparent, black 7%, black 93%, transparent);
    width: min(75%, 300px);
  }
`;

export const Balances = styled.dl`
  display: flex;
  gap: 8px;
  justify-content: space-between;
  margin: 0 0 20px;

  dt {
    color: ${colors.secondary};
    font-size: 14px;
  }

  dd {
    font-size: 21px;
    font-weight: ${fonts.weight.semiBold};
    letter-spacing: -0.025em;
    margin: 4px 0 0;
  }

  > :last-child {
    text-align: right;
  }
`;

export const Container = styled.div`
  ${pagePadding};
  font-family: ${fonts.family.navigation};

  @media (max-width: ${breakpoints.mini}) {
    padding: 12px;
  }
`;

export const Content = styled.div`
  container-type: inline-size;
  margin: 0 auto;
  max-width: 1200px;

  p {
    color: ${colors.secondary};
    font-size: 15px;
    line-height: 1.65;
    margin: 0;
  }

  strong {
    color: ${colors.primary};
    font-weight: ${fonts.weight.semiBold};
  }

  :is(a, button, summary, input):focus-visible {
    outline: 2px solid ${colors.palette.blue[500]};
    outline-offset: 3px;
  }
`;

export const Copy = styled.div`
  p + p {
    margin-top: 12px;
  }

  a {
    color: ${colors.palette.blue[600]};
    font-weight: ${fonts.weight.semiBold};
    text-underline-offset: 3px;
  }

  > a {
    align-items: center;
    display: inline-flex;
    font-size: 15px;
    gap: 6px;
    margin-top: 10px;
    min-height: 44px;
  }
`;

export const CreateButton = styled.button`
  align-items: center;
  background: ${colors.white};
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  justify-content: center;
  min-height: 46px;
  padding: 10px 20px;

  &:hover {
    background: ${gold};
  }
`;

export const Description = styled.p`
  && {
    color: #d2d4d9;
    font-size: clamp(15px, 1.65cqw, 18px);
    line-height: 1.55;
    margin-top: 16px;
    max-width: 46ch;
    text-wrap: pretty;
  }
`;

export const Direction = styled.div`
  ${cardStyle};
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: clamp(20px, 2.7cqw, 32px);

  h3 {
    align-items: center;
    display: flex;
    font-size: 19px;
    gap: 8px;
    letter-spacing: -0.025em;
  }

  p {
    flex: 1;
  }
`;

export const Directions = styled.div`
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 24px;

  @container (max-width: 650px) {
    grid-template-columns: 1fr;
  }
`;

export const ExampleHeading = styled.h3`
  color: ${colors.secondary};
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

export const Eyebrow = styled.div`
  align-items: center;
  color: ${gold};
  display: flex;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  gap: 9px;
  letter-spacing: 0.12em;
  text-transform: uppercase;

  @container (max-width: 650px) {
    justify-content: center;
  }
`;

export const FeeExample = styled.div`
  align-items: center;
  border-top: 1px solid ${colors.borderSubtle};
  display: flex;
  flex-wrap: wrap;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  padding-top: 16px;
`;

export const Hero = styled.header`
  align-items: center;
  background: radial-gradient(ellipse at 0 0, #272323, transparent 65%), ${heroBackground};
  border-radius: 22px;
  color: ${colors.white};
  display: grid;
  grid-template-columns: 52% 48%;
  overflow: hidden;

  scroll-margin-top: 24px;

  && :is(a, button):focus-visible {
    outline-color: ${gold};
  }

  @container (max-width: 650px) {
    background: ${heroBackground};
    border-radius: ${radii.large};
    grid-template-columns: 1fr;
    padding: 12px 0 24px;
    text-align: center;
  }
`;

export const HeroCopy = styled.div`
  padding: clamp(28px, 4cqw, 52px) 0 clamp(28px, 4cqw, 52px) clamp(28px, 4.5cqw, 56px);

  @container (max-width: 650px) {
    margin: 14px auto 0;
    padding: 0 16px;

    p {
      margin-inline: auto;
    }
  }
`;

export const Hint = styled.p`
  && {
    font-size: 14px;
    line-height: 1.55;
  }
`;

export const Illustration = styled.div<{$index: number}>`
  aspect-ratio: 1;
  background: url(${steps}) ${({$index}) => $index * 50}% center / 300% auto no-repeat;
  margin: 0 auto 12px;
  width: clamp(124px, 14cqw, 164px);
`;

export const Navigation = styled.nav`
  align-items: stretch;
  background: ${colors.background};
  border-bottom: 1px solid ${colors.borderDarker};
  display: flex;
  gap: clamp(20px, 3.6cqw, 46px);
  height: ${navigationHeight};
  margin-top: 8px;
  position: sticky;
  top: 0;
  z-index: 1;

  a {
    align-items: center;
    border-bottom: 2px solid transparent;
    color: ${colors.secondary};
    display: flex;
    font-size: 14px;
    font-weight: ${fonts.weight.medium};
    gap: 8px;
    justify-content: center;
    margin-bottom: -1px;
    padding: 0 2px;

    &:hover,
    &[aria-current] {
      color: ${colors.primary};
      text-decoration: none;
    }

    &[aria-current] {
      border-color: ${colors.accent};
    }

    &[aria-current] svg {
      color: ${colors.accent};
    }

    span:last-child {
      display: none;
    }
  }

  @container (max-width: 790px) {
    gap: 0;
    justify-content: space-between;

    a {
      min-width: 44px;

      span:first-of-type {
        display: none;
      }

      span:last-child {
        display: inline;
      }
    }
  }

  @container (max-width: 510px) {
    margin-top: 0;

    a {
      flex-direction: column;
      font-size: 12px;
      gap: 5px;
      padding: 0;
    }
  }
`;

export const Number = styled.span`
  align-items: center;
  background: ${colors.background};
  border-radius: 50%;
  display: flex;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  height: 30px;
  justify-content: center;
  left: 18px;
  position: absolute;
  top: 18px;
  width: 30px;
`;

export const Questions = styled.section`
  ${section};
  display: grid;
  gap: 24px;
  grid-template-columns: 1fr 2fr;
  padding-bottom: 0;

  @container (max-width: 790px) {
    gap: 8px;
    grid-template-columns: 1fr;

    h2 {
      margin-bottom: 0;
    }

    a {
      margin-top: 0;
    }
  }
`;

export const Range = styled.input`
  accent-color: ${colors.accent};
  cursor: pointer;
  display: block;
  height: 44px;
  margin: 4px 0;
  width: 100%;
`;

export const Receipt = styled.dl`
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 22px 0 16px;

  > div {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    font-size: 15px;
    gap: 6px;
    justify-content: space-between;
  }

  > div:last-child {
    border-top: 1px solid ${colors.borderSubtle};
    font-size: 19px;
    font-weight: ${fonts.weight.semiBold};
    letter-spacing: -0.02em;
    padding-top: 16px;
  }

  dd {
    font-weight: ${fonts.weight.semiBold};
    margin: 0;
  }
`;

export const Section = styled.section`
  ${section};
  align-items: center;
  display: grid;
  gap: 6cqw;
  grid-template-columns: 1fr 1fr;

  @container (max-width: 700px) {
    gap: 16px;
    grid-template-columns: 1fr;
  }
`;

export const Step = styled.li`
  ${cardStyle};
  padding: 16px clamp(18px, 2.5cqw, 30px) 26px;
  position: relative;

  h2 {
    font-size: clamp(18px, 2cqw, 22px);
    letter-spacing: -0.03em;
    line-height: 1.3;
    margin-bottom: 8px;
  }
`;

export const Steps = styled.ol`
  display: grid;
  gap: clamp(14px, 2cqw, 22px);
  grid-template-columns: repeat(3, minmax(0, 1fr));
  list-style: none;
  margin: 0;
  padding: 24px 0 clamp(32px, 5cqw, 56px);
  scroll-margin-top: ${navigationHeight};

  @container (max-width: 650px) {
    grid-template-columns: 1fr;
    padding-top: 16px;
  }
`;

export const Title = styled.h1`
  font-size: clamp(36px, 5.1cqw, 62px);
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.05em;
  line-height: 1.04;
  margin-top: 16px;
  text-wrap: pretty;

  @container (max-width: 650px) {
    font-size: clamp(30px, 9cqw, 40px);
    margin-top: 12px;
  }
`;

export const Total = styled.div`
  font-size: 28px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: -0.04em;
  margin-top: 12px;
`;

export const TradeExample = styled.div`
  ${example};
`;

export const Transfers = styled.section`
  ${section};
`;

export const WalletExample = styled.div`
  ${example};
`;
