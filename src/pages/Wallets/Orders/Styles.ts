import {Link as ULink} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints, cardStyle, colors, fonts, pagePadding, radii, shadows} from 'styles';

const buttonMixin = css`
  background: ${colors.white};
  border: 1px solid ${colors.borderDarker};
  border-radius: ${radii.medium};
  color: ${colors.primary};
  cursor: pointer;
  font-family: ${fonts.family.default};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  height: 40px;
  outline: none;
  padding: 0 18px;
  transition: background 0.15s ease;

  &:disabled {
    color: ${colors.secondary};
    cursor: default;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
  }

  &:hover:not(:disabled) {
    background: ${colors.whiteHover};
  }
`;

export const BrowseLink = styled(ULink)`
  ${buttonMixin};
  align-items: center;
  display: inline-flex;
  margin-top: 16px;

  &:hover {
    text-decoration: none;
  }
`;

export const Container = styled.div`
  ${pagePadding};
`;

export const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin: 0 auto;
  max-width: 880px;
  width: 100%;
`;

export const Count = styled.span`
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.pill};
  color: ${colors.palette.blue[600]};
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: 0;
  margin-left: 8px;
  padding: 2px 8px;
  vertical-align: 2px;
`;

export const Description = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  margin: 6px 0 0;

  a {
    border-radius: 2px;
    color: ${colors.palette.blue[600]};
    font-weight: ${fonts.weight.semiBold};
    outline: none;
  }

  a:focus-visible {
    box-shadow: ${shadows.focusRing};
  }
`;

export const Empty = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  padding: 28px 16px 32px;
  text-align: center;
`;

export const EmptyText = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  margin: 0;
  max-width: 440px;
`;

export const EmptyTitle = styled.h3`
  color: ${colors.primary};
  font-size: 16px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: -0.01em;
  margin: 0 0 4px;
`;

export const Footer = styled.div`
  border-top: 1px solid ${colors.borderSubtle};
  display: flex;
  justify-content: center;
  padding: 16px 0 8px;
`;

export const Introduction = styled.header``;

export const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  li:not(:last-child) {
    border-bottom: 1px solid ${colors.borderSubtle};
  }
`;

export const PageTitle = styled.h1`
  color: ${colors.primary};
  font-size: 28px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.04em;
  line-height: 1.25;
`;

export const Section = styled.section`
  ${cardStyle};
  min-width: 0;
  padding: 20px 24px 8px;

  @media (max-width: ${breakpoints.mini}) {
    padding: 20px 16px 8px;
  }
`;

export const SectionHeader = styled.div`
  border-bottom: 1px solid ${colors.borderSubtle};
  padding-bottom: 12px;
`;

export const SectionNote = styled.p`
  color: ${colors.secondary};
  font-size: 13px;
  line-height: 1.5;
  margin: 2px 0 0;
`;

export const SectionTitle = styled.h2`
  color: ${colors.primary};
  font-size: 18px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.3;
  margin: 0;
`;

export const ShowMoreButton = styled.button`
  ${buttonMixin};
`;

export const SkeletonLines = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
`;

export const SkeletonRow = styled.li`
  align-items: center;
  display: flex;
  gap: 12px;
  padding: 14px 0;
`;
