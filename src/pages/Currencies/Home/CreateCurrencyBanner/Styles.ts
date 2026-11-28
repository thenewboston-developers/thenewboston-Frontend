import styled from 'styled-components';

import {BANNER_ART_ACCENTS} from 'components/BannerArt';
import {BannerArtVariant} from 'enums';
import {breakpoints, colors, fonts, radii} from 'styles';

const BUTTON_HOVER_BACKGROUND = 'rgb(255 255 255 / 86%)';
const COPY_COLOR = 'rgb(255 255 255 / 80%)';

export const Button = styled.button`
  align-items: center;
  background: ${colors.white};
  border: none;
  border-radius: ${radii.medium};
  color: ${colors.primary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  justify-content: center;
  min-height: 44px;
  padding: 0 18px 0 14px;
  position: relative;
  transition: background 0.15s ease;

  &:focus-visible {
    outline: 2px solid ${colors.white};
    outline-offset: 3px;
  }

  &:hover {
    background: ${BUTTON_HOVER_BACKGROUND};
  }
`;

// The surface and the artwork come from BannerArt, which fills the banner behind the copy and the button
export const Container = styled.section`
  align-items: center;
  background: ${colors.nav.background};
  border-radius: ${radii.large};
  color: ${colors.white};
  display: flex;
  gap: 24px;
  isolation: isolate;
  justify-content: space-between;
  margin-top: 40px;
  overflow: hidden;
  padding: 28px 32px;
  position: relative;

  @media (max-width: ${breakpoints.mobile}) {
    align-items: flex-start;
    flex-direction: column;
    gap: 20px;
    margin-top: 32px;
    padding: 24px;
  }
`;

export const Copy = styled.div`
  min-width: 0;
  position: relative;
`;

export const Description = styled.p`
  color: ${COPY_COLOR};
  font-size: 15px;
  line-height: 1.6;
  margin: 6px 0 0;
`;

export const Eyebrow = styled.div`
  color: ${BANNER_ART_ACCENTS[BannerArtVariant.ribbon]};
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: 0.12em;
  margin-bottom: 8px;
  text-transform: uppercase;
`;

export const Title = styled.h2`
  color: ${colors.white};
  font-size: 22px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  line-height: 1.25;
`;
