import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import UModal from 'components/Modal';
import {breakpoints, colors, fonts, radii, shadows} from 'styles';

import {
  captionStyle,
  contentWidthStyle,
  helpTextStyle,
  pageStyle,
  panelStyle,
  panelTitleStyle,
  rewardTextStyle,
} from '../mixins';

const actionButtonStyle = css`
  align-items: center;
  border-radius: ${radii.pill};
  cursor: pointer;
  display: inline-flex;
  font-family: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  justify-content: center;
  min-height: 40px;
  padding: 8px 18px;
  text-align: center;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  &:hover {
    text-decoration: none;
  }
`;

export const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 16px;
`;

export const BackLink = styled(Link)`
  align-self: flex-start;
  color: ${colors.secondary};
  font-size: 14px;
  font-weight: ${fonts.weight.medium};

  &:hover {
    color: ${colors.primary};
  }
`;

export const Caption = styled.div`
  ${captionStyle};
`;

export const Container = styled.div`
  ${pageStyle};
`;

export const Content = styled.div`
  ${contentWidthStyle};
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const DangerButton = styled.button`
  ${actionButtonStyle};
  background: ${colors.white};
  border: 1px solid ${colors.palette.red[200]};
  color: ${colors.palette.red[600]};

  &:hover {
    background: ${colors.palette.red[50]};
  }
`;

export const Escrow = styled.div<{$isFunded: boolean}>`
  align-items: center;
  color: ${({$isFunded}) => ($isFunded ? colors.palette.green[800] : colors.secondary)};
  display: flex;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  margin: 4px 0 8px;
`;

export const ExternalLink = styled.a`
  color: ${colors.palette.blue[600]};
  overflow-wrap: anywhere;
`;

export const Facts = styled.dl`
  display: grid;
  font-size: 14px;
  gap: 10px 12px;
  grid-template-columns: auto 1fr;

  dt {
    color: ${colors.secondary};
  }

  dd {
    color: ${colors.primary};
    font-weight: ${fonts.weight.medium};
    margin: 0;
    min-width: 0;
    text-align: right;
  }
`;

export const Feedback = styled.div`
  background: ${colors.palette.orange[50]};
  border-radius: ${radii.small};
  margin-top: 12px;
  padding: 12px 14px;
`;

export const FormFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const FormModal = styled(UModal)`
  max-width: calc(100vw - 32px);
  width: 640px;
`;

export const FundingSummary = styled.dl`
  background: ${colors.palette.gray[50]};
  border-radius: ${radii.small};
  display: grid;
  font-size: 14px;
  gap: 8px 12px;
  grid-template-columns: 1fr auto;
  margin: 12px 0;
  padding: 12px 14px;

  dd {
    font-variant-numeric: tabular-nums;
    font-weight: ${fonts.weight.semiBold};
    margin: 0;
    text-align: right;
  }
`;

export const ItemActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 12px;
`;

export const ItemHeader = styled.div`
  align-items: flex-start;
  display: flex;
  gap: 12px;
  justify-content: space-between;
  margin-bottom: 10px;
`;

export const Layout = styled.div`
  align-items: start;
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr) 320px;

  @media (max-width: ${breakpoints.tablet}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const LinkList = styled.ul`
  display: flex;
  flex-direction: column;
  font-size: 14px;
  gap: 6px;
  list-style: none;
  margin: 10px 0 0;
  padding: 0;
`;

export const List = styled.ul`
  display: flex;
  flex-direction: column;
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const ListItem = styled.li`
  border-top: 1px solid ${colors.borderSubtle};
  padding: 16px 0;

  &:first-child {
    border-top: none;
    padding-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const Main = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
`;

export const Meta = styled.div`
  ${captionStyle};
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const ModalIntro = styled.p`
  ${helpTextStyle};
  margin-bottom: 16px;
`;

export const Muted = styled.p`
  ${helpTextStyle};
`;

export const Panel = styled.section`
  ${panelStyle};
`;

export const PanelTitle = styled.h2`
  ${panelTitleStyle};
`;

export const Person = styled.div`
  align-items: center;
  display: inline-flex;
  gap: 8px;
  min-width: 0;
`;

export const PersonLink = styled(Link)`
  color: ${colors.primary};
  font-weight: ${fonts.weight.semiBold};
`;

export const PrimaryButton = styled.button`
  ${actionButtonStyle};
  background: ${colors.palette.blue[600]};
  border: 1px solid ${colors.palette.blue[600]};
  color: ${colors.white};

  &:hover {
    background: ${colors.palette.blue[700]};
  }
`;

export const Reward = styled.div`
  ${rewardTextStyle};
  font-size: 30px;
  margin-top: 4px;
`;

export const SecondaryButton = styled.button`
  ${actionButtonStyle};
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  color: ${colors.primary};

  &:hover {
    background: ${colors.palette.gray[50]};
  }
`;

export const SecondaryLink = styled(Link)`
  ${actionButtonStyle};
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  color: ${colors.primary};

  &:hover {
    background: ${colors.palette.gray[50]};
  }
`;

export const Section = styled.div`
  margin-top: 24px;
`;

export const SectionTitle = styled.h2`
  color: ${colors.primary};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  margin-bottom: 8px;
`;

export const Sidebar = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: sticky;
  top: 0;

  @media (max-width: ${breakpoints.tablet}) {
    grid-row: 1;
    position: static;
  }
`;

export const StatusRow = styled.div`
  margin-bottom: 8px;
`;

export const SubHeading = styled.h3`
  color: ${colors.primary};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  margin-bottom: 6px;
`;

export const SubSection = styled.div`
  margin-top: 12px;
`;

export const Timeline = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 14px;
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const TimelineItem = styled.li`
  border-left: 2px solid ${colors.borderSubtle};
  padding-left: 12px;
`;

export const TimelineLedger = styled.div`
  color: ${colors.palette.green[800]};
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
`;

export const TimelineText = styled.div`
  color: ${colors.primary};
  font-size: 14px;
  font-weight: ${fonts.weight.medium};
`;

export const Title = styled.h1`
  color: ${colors.primary};
  font-size: 26px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
  line-height: 1.25;
  margin: 8px 0 12px;
  overflow-wrap: anywhere;

  @media (max-width: ${breakpoints.mini}) {
    font-size: 22px;
  }
`;
