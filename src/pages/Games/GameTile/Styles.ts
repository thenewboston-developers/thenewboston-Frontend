import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {fonts} from 'styles';

import {caption, hub} from '../theme';

// Two tiles share a phone's width. There the cover and the name do the work, and the rest steps back.
const COMPACT = '210px';

export const Art = styled.div`
  aspect-ratio: 3 / 2;
  overflow: hidden;
  position: relative;

  /* The cover melts into the card under it instead of ending at a hard edge */
  &::after {
    background: linear-gradient(180deg, transparent 58%, var(--tint) 100%);
    content: '';
    inset: 0;
    pointer-events: none;
    position: absolute;
  }
`;
export const Badge = styled.span<{$tone: 'calm' | 'go'}>`
  ${caption};
  align-items: center;
  backdrop-filter: ${({$tone}) => ($tone === 'go' ? 'none' : 'blur(10px)')};
  background: ${({$tone}) => ($tone === 'go' ? hub.green : hub.glass)};
  border: 1px solid ${({$tone}) => ($tone === 'go' ? 'transparent' : hub.lineStrong)};
  border-radius: 999px;
  color: ${({$tone}) => ($tone === 'go' ? hub.greenInk : hub.ink)};
  display: inline-flex;
  font-size: 10px;
  gap: 5px;
  left: 12px;
  max-width: calc(100% - 24px);
  padding: 5px 10px;
  position: absolute;
  top: 12px;
  white-space: nowrap;
  z-index: 1;

  @container (max-width: ${COMPACT}) {
    font-size: 9px;
    left: 8px;
    letter-spacing: 0.08em;
    max-width: calc(100% - 16px);
    padding: 4px 8px;
    top: 8px;
  }
`;
export const Body = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 2px 18px 18px;

  @container (max-width: ${COMPACT}) {
    padding: 0 12px 12px;
  }
`;
export const Category = styled.p`
  ${caption};
  color: var(--accent);
  font-size: 10px;
  margin: 0 0 6px;

  @container (max-width: ${COMPACT}) {
    font-size: 9px;
    letter-spacing: 0.08em;
    margin-bottom: 4px;
  }
`;
export const Cover = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  transition: transform 0.45s ease;
  width: 100%;
`;
export const Description = styled.p`
  color: #ffffffb8;
  flex: 1;
  font-size: 14px;
  line-height: 1.55;
  margin: 8px 0 0;

  @container (max-width: ${COMPACT}) {
    display: none;
  }
`;
export const Footer = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  justify-content: space-between;
  margin-top: 16px;

  @container (max-width: ${COMPACT}) {
    flex: 1;
    gap: 8px;
    margin-top: 8px;
  }
`;
export const Name = styled.h3`
  color: #ffffff;
  font-size: 22px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.03em;
  line-height: 1.2;
  margin: 0;

  @container (max-width: ${COMPACT}) {
    font-size: 17px;
  }
`;
export const Play = styled.span<{$wide: boolean}>`
  align-items: center;
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  border-radius: 999px;
  color: var(--accent);
  display: inline-flex;
  flex: ${({$wide}) => ($wide ? '1' : '0 0 auto')};
  font-size: 14px;
  font-weight: ${fonts.weight.bold};
  gap: 6px;
  justify-content: center;
  min-height: 40px;
  padding: 0 14px 0 16px;
  transition:
    background 0.2s ease,
    color 0.2s ease;

  svg {
    transition: transform 0.2s ease;
  }

  @container (max-width: ${COMPACT}) {
    align-self: end;
    min-height: 34px;
    padding: ${({$wide}) => ($wide ? '0 12px' : '0')};
    width: ${({$wide}) => ($wide ? 'auto' : '34px')};
  }
`;
export const PlayLabel = styled.span<{$wide: boolean}>`
  @container (max-width: ${COMPACT}) {
    display: ${({$wide}) => ($wide ? 'inline' : 'none')};
  }
`;
export const Terms = styled.span`
  color: #ffffffe0;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  line-height: 1.4;
  min-width: 0;

  @container (max-width: ${COMPACT}) {
    font-size: 12px;
  }
`;
export const TermsNote = styled.span`
  color: #ffffff99;
  display: block;
  font-size: 12px;
  font-weight: ${fonts.weight.regular};
  margin-top: 2px;

  @container (max-width: ${COMPACT}) {
    display: none;
  }
`;
export const Tile = styled(Link)<{$accent: string; $tint: string}>`
  --accent: ${({$accent}) => $accent};
  --tint: ${({$tint}) => $tint};
  background: var(--tint);
  border: 1px solid ${hub.line};
  border-radius: 20px;
  color: inherit;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  text-decoration: none;
  transition:
    border-color 0.25s ease,
    box-shadow 0.25s ease,
    transform 0.25s ease;

  &:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  &:hover {
    text-decoration: none;
  }

  &:hover,
  &:focus-visible {
    border-color: color-mix(in srgb, var(--accent) 60%, transparent);
    box-shadow: 0 22px 44px -22px color-mix(in srgb, var(--accent) 65%, transparent);

    ${Play} {
      background: var(--accent);
      color: ${hub.canvas};
    }
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:hover {
      transform: translateY(-4px);

      ${Cover} {
        transform: scale(1.045);
      }

      ${Play} svg {
        transform: translateX(3px);
      }
    }
  }
`;
