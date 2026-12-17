import {Link} from 'react-router-dom';
import styled, {css} from 'styled-components';

import {breakpoints, colors, fonts, radii, shadows} from 'styles';

import {contentWidthStyle, fieldControlStyle, helpTextStyle, pageStyle, panelStyle, panelTitleStyle} from '../mixins';

const actionButtonStyle = css`
  align-items: center;
  border-radius: ${radii.pill};
  cursor: pointer;
  display: inline-flex;
  font-family: inherit;
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
  justify-content: center;
  min-height: 44px;
  padding: 10px 20px;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  &:hover {
    text-decoration: none;
  }
`;

const controlErrorStyle = css<{$hasError: boolean}>`
  border-color: ${({$hasError}) => ($hasError ? colors.palette.red[400] : colors.borderSubtle)};
`;

export const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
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

export const Counter = styled.span`
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
`;

export const Error = styled.span`
  color: ${colors.palette.red[600]};
  font-size: 12px;
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

export const FieldFooter = styled.div`
  display: flex;
  gap: 12px;
  justify-content: space-between;
`;

export const FieldGrid = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-bottom: 16px;

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const Header = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

export const Help = styled.p`
  ${helpTextStyle};
`;

export const Input = styled.input<{$hasError: boolean}>`
  ${fieldControlStyle};
  ${controlErrorStyle};
`;

export const Label = styled.label`
  color: ${colors.primary};
  font-size: 14px;
  font-weight: ${fonts.weight.semiBold};
`;

export const LabelRow = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  justify-content: space-between;
`;

export const Layout = styled.div`
  align-items: start;
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr) 340px;

  @media (max-width: ${breakpoints.tablet}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Main = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
`;

export const ModeButton = styled.button<{$isActive: boolean}>`
  background: ${({$isActive}) => ($isActive ? colors.white : 'transparent')};
  border: none;
  border-radius: 6px;
  box-shadow: ${({$isActive}) => ($isActive ? shadows.card : 'none')};
  color: ${({$isActive}) => ($isActive ? colors.primary : colors.secondary)};
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  padding: 4px 10px;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const ModeToggle = styled.div`
  background: ${colors.palette.gray[100]};
  border-radius: ${radii.small};
  display: flex;
  gap: 2px;
  padding: 2px;
`;

export const Panel = styled.section`
  ${panelStyle};
`;

export const PanelTitle = styled.h2`
  ${panelTitleStyle};
`;

export const Preview = styled.div`
  border: 1px dashed ${colors.borderSubtle};
  border-radius: ${radii.medium};
  min-height: 120px;
  padding: 12px 14px;
`;

export const PrimaryButton = styled.button`
  ${actionButtonStyle};
  background: ${colors.palette.blue[600]};
  border: 1px solid ${colors.palette.blue[600]};
  color: ${colors.white};

  &:hover:not(:disabled) {
    background: ${colors.palette.blue[700]};
  }
`;

export const Required = styled.span`
  color: ${colors.palette.red[600]};
  margin-left: 2px;
`;

export const SecondaryButton = styled.button`
  ${actionButtonStyle};
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  color: ${colors.primary};

  &:hover:not(:disabled) {
    background: ${colors.palette.gray[50]};
  }
`;

export const SecondaryLink = styled(Link)`
  ${actionButtonStyle};
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  color: ${colors.primary};
`;

export const Select = styled.select<{$hasError: boolean}>`
  ${fieldControlStyle};
  ${controlErrorStyle};
  cursor: pointer;
`;

export const Sidebar = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: sticky;
  top: 0;

  @media (max-width: ${breakpoints.tablet}) {
    position: static;
  }
`;

export const Summary = styled.dl`
  display: grid;
  font-size: 14px;
  gap: 8px 12px;
  grid-template-columns: 1fr auto;
  margin-bottom: 12px;

  dt {
    color: ${colors.secondary};
  }

  dd {
    color: ${colors.primary};
    font-variant-numeric: tabular-nums;
    font-weight: ${fonts.weight.semiBold};
    margin: 0;
    text-align: right;
  }
`;

export const Textarea = styled.textarea<{$hasError: boolean}>`
  ${fieldControlStyle};
  ${controlErrorStyle};
  line-height: 1.5;
  resize: vertical;
`;

export const Title = styled.h1`
  color: ${colors.primary};
  font-size: 26px;
  font-weight: ${fonts.weight.bold};
  letter-spacing: -0.02em;
`;
