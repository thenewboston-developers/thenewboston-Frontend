import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import artwork from 'assets/texas-holdem-thumbnail.webp';
import {pagePadding} from 'styles';

const gold = '#ffdc91';
const control = css`
  background: #061b20;
  border: 1px solid #527479;
  border-radius: 10px;
  color: white;
  font: inherit;
  font-size: 16px;
  min-height: 44px;
  padding: 8px 12px;
`;

export const Alert = styled.div`
  background: #422d30;
  border-radius: 10px;
  color: #ffddd9;
  line-height: 1.5;
  padding: 12px 16px;

  button {
    background: transparent;
    border: none;
    color: inherit;
    font-weight: 700;
    text-decoration: underline;
  }
`;

export const Back = styled(Link)`
  align-items: center;
  align-self: flex-start;
  color: #c4d9d9;
  display: inline-flex;
  font-size: 14px;
  font-weight: 600;
  gap: 4px;
  min-height: 32px;
  text-decoration: none;

  &:hover {
    color: ${gold};
  }
`;

export const Button = styled.button<{$primary?: boolean}>`
  background: ${({$primary}) => ($primary ? 'linear-gradient(#ffe6a2,#e6b85d)' : '#135d53')};
  border: 1px solid ${({$primary}) => ($primary ? '#ffdc8a' : '#359e89')};
  border-radius: 12px;
  color: ${({$primary}) => ($primary ? '#291b0a' : '#fff')};
  font: inherit;
  font-weight: 700;
  margin-top: auto;
  min-height: 46px;
  padding: 10px 16px;

  &:enabled:hover {
    filter: brightness(1.12);
  }

  &:disabled {
    opacity: 0.52;
  }
`;

export const Choice = styled.label`
  align-items: center;
  color: #c2d5d5;
  display: flex;
  flex-wrap: wrap;
  font-size: 14px;
  gap: 8px;
  justify-content: space-between;

  select {
    ${control};
    padding: 6px 12px;
  }
`;

export const Columns = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 255px), 1fr));

  @container poker (max-width: 796px) {
    &:has(> :nth-child(3)) > :first-child {
      grid-column: 1 / -1;
    }
  }
`;

export const Content = styled.div`
  container: poker / inline-size;
  display: flex;
  flex-direction: column;
  gap: 22px;
  margin: 0 auto;
  max-width: 1040px;

  h1,
  h2 {
    color: #fffaee;
    font-size: 21px;
    font-weight: 720;
    letter-spacing: -0.03em;
    line-height: 1.2;
    margin: 0;
  }

  p {
    color: #bdd0d1;
    font-size: 15px;
    line-height: 1.55;
    margin: 0;
  }
`;

export const Game = styled.div`
  display: grid;
  gap: 18px;
  grid-template-columns: minmax(0, 1fr);
  overflow-wrap: anywhere;
`;

export const Heading = styled.h2`
  && {
    font-size: clamp(22px, 3cqw, 29px);
    margin: 4px 0 12px;
  }
`;

export const Hero = styled.header`
  align-items: center;
  background:
    linear-gradient(90deg, #07342e 0%, #07342e 52%, #07342e00 62%),
    url(${artwork}) right center / 48% 100% no-repeat,
    #062e28;
  border: 1px solid #316453;
  border-radius: 22px;
  box-shadow: inset 0 1px 1px #ffeabd19;
  display: flex;
  min-height: 32cqw;
  padding: 4cqw;

  > div {
    max-width: 52%;
  }

  h1 {
    color: #ffefcb;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: clamp(33px, 6.45cqw, 69px);
    font-weight: 600;
    letter-spacing: -0.05em;
    margin: 8px 0 12px;
  }

  p {
    color: #daebe2;
    font-size: clamp(15px, 1.7cqw, 18px);
    max-width: 360px;
  }

  @container poker (max-width: 540px) {
    background:
      linear-gradient(to bottom, #07342e00 36cqw, #07342e 62cqw),
      url(${artwork}) center top / 100% auto no-repeat,
      #00221d;
    padding: 57cqw 20px 24px;
    text-align: center;

    > div {
      margin: auto;
      max-width: 100%;
    }

    h1 {
      font-size: 10.5cqw;
      margin: 4px 0 8px;
    }
  }
`;

export const Kicker = styled.div`
  color: ${gold};
  font-size: 12px;
  font-weight: 750;
  letter-spacing: 0.14em;
  text-transform: uppercase;
`;

export const Listing = styled(Link)`
  align-items: center;
  border-bottom: 1px solid #29464c;
  color: #f6fbfa;
  display: flex;
  gap: 16px;
  justify-content: space-between;
  overflow-wrap: anywhere;
  padding: 14px 6px;
  text-decoration: none;

  b {
    align-items: center;
    color: ${gold};
    display: flex;
    flex-shrink: 0;
    font-size: 14px;
    gap: 6px;
  }

  small {
    color: #b7ceca;
    display: block;
    margin-top: 6px;
  }

  &:hover {
    background: #153138;
  }
`;

export const Page = styled.div`
  ${pagePadding};
  background: radial-gradient(ellipse at 30% 0%, #123336, transparent 650px), #081a20;
  color: #f6fbfa;
  color-scheme: dark;
  min-height: 100%;

  button:enabled,
  select,
  summary {
    cursor: pointer;
  }

  :focus-visible {
    outline: 3px solid ${gold};
    outline-offset: 3px;
  }

  @media (max-width: 600px) {
    padding: 10px 12px 48px;
  }
`;

export const Panel = styled.section`
  background: linear-gradient(135deg, #123238, #10272e);
  border: 1px solid #2d4c50;
  border-radius: 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding: clamp(18px, 2.5cqw, 26px);

  > svg {
    color: ${gold};
  }
`;

export const Row = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  justify-content: space-between;
  min-height: 42px;

  strong {
    color: #fffaee;
    overflow-wrap: anywhere;
  }

  span {
    color: #c3d5d6;
    font-size: 14px;
  }

  button {
    margin-top: 0;
  }
`;

export const Rules = styled.details`
  border-top: 1px solid #2d4c50;
  padding: 20px 0 40px;

  p {
    margin: 14px 0;
    max-width: 78ch;
  }

  summary {
    color: ${gold};
    font-weight: 600;
  }
`;

export const Search = styled.label`
  color: #d5e6e3;
  display: grid;
  font-size: 14px;
  gap: 8px;

  input {
    ${control};
    min-width: 0;
    width: 100%;

    &::placeholder {
      color: #96adb2;
    }
  }
`;

export const TextButton = styled.button`
  background: transparent;
  border: none;
  color: #c5d7da;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  min-height: 40px;
  padding: 4px;

  &:hover {
    color: ${gold};
    text-decoration: underline;
  }
`;
