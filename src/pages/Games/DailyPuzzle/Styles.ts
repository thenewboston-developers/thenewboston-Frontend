import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {fonts} from 'styles';

import {caption, hub} from '../theme';

export const Action = styled.span`
  align-items: center;
  background: #72efdc;
  border-radius: 10px;
  color: #06252c;
  display: inline-flex;
  font-size: 14px;
  font-weight: ${fonts.weight.bold};
  gap: 16px;
  margin-top: 22px;
  min-height: 46px;
  padding: 0 18px;
`;

export const Art = styled.img`
  aspect-ratio: 3 / 2;
  height: 100%;
  object-fit: cover;
  width: 100%;

  @container games-hub (max-width: 620px) {
    max-height: 260px;
  }
`;

export const Body = styled.div`
  align-self: center;
  padding: 28px 32px;

  @container games-hub (max-width: 620px) {
    padding: 24px;
  }
`;

export const Description = styled.p`
  color: ${hub.muted};
  font-size: 15px;
  line-height: 1.6;
  margin: 12px 0 0;
  max-width: 440px;
`;

export const Eyebrow = styled.p`
  ${caption};
  align-items: center;
  color: #72efdc;
  display: flex;
  gap: 8px;
  margin: 0 0 10px;
`;

export const Feature = styled(Link)`
  background: linear-gradient(120deg, #091d30, #102a35);
  border: 1px solid #72efdc40;
  border-radius: 20px;
  color: ${hub.ink};
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  overflow: hidden;
  text-decoration: none;

  &:hover {
    border-color: #72efdc99;
    text-decoration: none;
  }

  &:focus-visible {
    outline: 3px solid white;
    outline-offset: 4px;
  }

  @container games-hub (max-width: 620px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Tagline = styled.p`
  color: ${hub.ink};
  font-size: 18px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.5;
  margin: 10px 0 0;
`;

export const Terms = styled.p`
  color: #bad0d9;
  font-size: 12px;
  line-height: 1.7;
  margin: 18px 0 0;
`;

export const Title = styled.h2`
  color: ${hub.ink};
  font-size: clamp(32px, 4vw, 44px);
  font-weight: ${fonts.weight.extraBold};
  letter-spacing: -0.04em;
  line-height: 1.1;
  margin: 0;
  scroll-margin-top: 24px;
`;
