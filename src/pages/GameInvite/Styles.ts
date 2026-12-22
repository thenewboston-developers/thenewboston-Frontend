import styled from 'styled-components';

import {hub} from 'pages/Games/theme';
import {colors, fonts} from 'styles';

export const Body = styled.div`
  color: ${colors.secondary};
  display: grid;
  font-size: 15px;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr);
  line-height: 1.55;
  padding: clamp(18px, 4vw, 26px);

  p {
    margin: 0;
  }
`;

export const Byline = styled.div`
  align-items: center;
  color: ${colors.primary};
  display: flex;
  font-size: 18px;
  gap: 10px;
  line-height: 1.35;
  overflow-wrap: anywhere;
`;

export const Card = styled.section`
  background: ${colors.white};
  border-radius: 22px;
  box-shadow: 0 18px 60px #0004;
  color-scheme: light;
  max-width: 456px;
  overflow: hidden;
  width: 100%;
`;

export const Cover = styled.header`
  background: ${hub.canvas};
  color: ${hub.ink};
  display: flex;
  flex-direction: column;
  gap: 6px;
  isolation: isolate;
  justify-content: end;
  min-height: 178px;
  padding: 22px;
  position: relative;

  img,
  &::after {
    height: 100%;
    inset: 0;
    position: absolute;
    width: 100%;
    z-index: -1;
  }

  img {
    object-fit: cover;
  }

  &::after {
    background: linear-gradient(180deg, transparent, #060d1cbb 55%, #060d1c);
    content: '';
  }

  h1 {
    color: ${colors.white};
    font-size: 30px;
    letter-spacing: -0.035em;
    line-height: 1.15;
    margin: 0;
  }

  p {
    font-size: 14px;
    font-weight: ${fonts.weight.semiBold};
    margin: 0;
  }
`;

export const Error = styled.p`
  color: ${colors.accentHover};
`;

export const Expiry = styled.div`
  align-items: center;
  display: flex;
  font-size: 13px;
  gap: 6px;
`;

export const Page = styled.div`
  align-items: center;
  background: radial-gradient(ellipse at 50% 0%, #222e52, ${hub.canvas} 70%);
  display: flex;
  flex-direction: column;
  font-family: ${fonts.family.navigation};
  gap: 20px;
  min-height: 100%;
  padding: clamp(24px, 8vh, 86px) 14px;

  > a {
    color: ${hub.ink};
    font-size: 14px;
  }
`;
