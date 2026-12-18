import styled from 'styled-components';

import {breakpoints, fonts, pagePadding} from 'styles';

import {caption, hub, STACKED} from './theme';

export const About = styled.section`
  border-top: 1px solid ${hub.line};
  display: grid;
  gap: 24px 32px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 32px 0 8px;

  @container games-hub (max-width: 820px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
export const AboutItem = styled.div`
  display: flex;
  gap: 14px;

  svg {
    color: ${hub.quiet};
    flex-shrink: 0;
    margin-top: 2px;
  }
`;
export const AboutText = styled.p`
  color: ${hub.muted};
  font-size: 14px;
  line-height: 1.6;
  margin: 6px 0 0;
`;
export const AboutTitle = styled.h2`
  color: ${hub.ink};
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  margin: 0;
`;
export const BoardGrid = styled.div`
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(4, minmax(0, 1fr));

  /* Eight games make two full rows of four or four rows of two, never a row with a gap */
  @container games-hub (max-width: 900px) {
    gap: 18px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @container games-hub (max-width: 520px) {
    gap: 12px;
  }
`;
export const CasinoGrid = styled.div`
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  @container games-hub (max-width: 780px) {
    gap: 18px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @container games-hub (max-width: 520px) {
    gap: 12px;
  }
`;
// The arcade is the one page with a night sky of its own, lit softly from the top corners
export const Container = styled.div`
  ${pagePadding};
  background:
    radial-gradient(1100px 520px at 12% -8%, #23358a59 0%, transparent 62%),
    radial-gradient(900px 460px at 96% -4%, #5b2a8a40 0%, transparent 60%), ${hub.canvas};
  color: ${hub.ink};
  color-scheme: dark;
  min-height: 100%;
  padding-bottom: 56px;
  padding-top: 40px;

  @media (max-width: ${breakpoints.mobile}) {
    padding-left: 16px;
    padding-right: 16px;
    padding-top: 26px;
  }
`;
export const Content = styled.div`
  container: games-hub / inline-size;
  display: flex;
  flex-direction: column;
  gap: 44px;
  margin: 0 auto;
  max-width: 1440px;
  width: 100%;

  @media (max-width: ${breakpoints.mobile}) {
    gap: 36px;
  }
`;
export const Count = styled.span`
  color: ${hub.quiet};
  font-size: 13px;
  font-weight: ${fonts.weight.medium};
  letter-spacing: 0;
  margin-left: 8px;
  white-space: nowrap;
`;
export const Eyebrow = styled.p`
  ${caption};
  color: ${hub.quiet};
  margin: 0 0 10px;
`;
export const Header = styled.header`
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: 20px 32px;
  justify-content: space-between;
`;
export const Intro = styled.p`
  color: ${hub.muted};
  font-size: 16px;
  line-height: 1.6;
  margin: 12px 0 0;
  max-width: 620px;
`;
export const Jump = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
export const JumpLink = styled.a`
  align-items: center;
  background: #ffffff0d;
  border: 1px solid ${hub.line};
  border-radius: 999px;
  color: ${hub.ink};
  display: inline-flex;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  text-decoration: none;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;

  span {
    color: ${hub.quiet};
    font-variant-numeric: tabular-nums;
    font-weight: ${fonts.weight.medium};
  }

  &:hover {
    background: #ffffff1a;
    border-color: ${hub.lineStrong};
    text-decoration: none;
  }

  &:focus-visible {
    outline: 3px solid #ffffff;
    outline-offset: 2px;
  }
`;
export const Reward = styled.span`
  align-items: center;
  background: #3ddc9714;
  border: 1px solid #3ddc9747;
  border-radius: 999px;
  color: #bdf5da;
  display: inline-flex;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
  min-height: 34px;
  padding: 0 14px;

  svg {
    color: ${hub.green};
    flex-shrink: 0;
  }
`;
// The promise appears once the fund has answered, in room that was kept for it
export const RewardSlot = styled.div`
  display: flex;
  min-height: 34px;
`;
export const Rewards = styled.div`
  display: grid;
  gap: 22px;
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
  scroll-margin-top: 24px;

  @container games-hub (max-width: 1020px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
export const SectionDescription = styled.p`
  color: ${hub.muted};
  font-size: 15px;
  line-height: 1.5;
  margin: 6px 0 0;
`;
export const SectionHeader = styled.div`
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  justify-content: space-between;
  margin-bottom: 20px;
`;
export const SectionTitle = styled.h2`
  color: ${hub.ink};
  font-size: 26px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.035em;
  line-height: 1.2;
  margin: 0;
  scroll-margin-top: 24px;
`;
export const Spotlight = styled.div`
  display: grid;
  gap: 22px;
  grid-template-columns: minmax(0, 1fr) 356px;

  @media (max-width: ${STACKED}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
export const Title = styled.h1`
  color: ${hub.ink};
  font-size: clamp(30px, 3.5vw, 46px);
  font-weight: ${fonts.weight.extraBold};
  letter-spacing: -0.045em;
  line-height: 1.1;
  margin: 0;
`;
