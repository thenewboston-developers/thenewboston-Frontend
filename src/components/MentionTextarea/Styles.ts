import {Field as UField} from 'formik';
import styled from 'styled-components';

import UUserLabel from 'components/UserLabel';
import {colors, formLabel, inputStyle, radii, shadows} from 'styles';

export const Container = styled.div`
  position: relative;
  width: 100%;
`;

// Drawn over the page (and over a modal), hidden until it has been placed under the text being typed
export const Dropdown = styled.div`
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.medium};
  box-shadow: ${shadows.popover};
  max-height: min(264px, calc(100vh - 16px));
  max-width: calc(100vw - 16px);
  min-width: 220px;
  overflow-y: auto;
  padding: 4px;
  position: fixed;
  visibility: hidden;
  z-index: 1102;
`;

export const DropdownItem = styled.div<{$isSelected?: boolean}>`
  background: ${({$isSelected}) => ($isSelected ? colors.palette.gray[100] : 'transparent')};
  border-radius: ${radii.small};
  cursor: pointer;
  padding: 8px 10px;

  @media (hover: hover) {
    &:hover {
      background: ${colors.palette.gray[100]};
    }
  }
`;

export const ErrorMessage = styled.div`
  color: ${colors.palette.red[400]};
  font-size: 12px;
  margin-top: 6px;
`;

export const Field = styled(UField)`
  ${inputStyle};
  border: 1px solid ${({$error}) => ($error ? colors.palette.red[400] : colors.border)};
  border-radius: 12px;
  display: block;
  height: auto;
  overflow-y: ${({$autoGrow}) => ($autoGrow ? 'hidden' : 'auto')};
  resize: ${({$autoGrow}) => ($autoGrow ? 'none' : 'vertical')};
  width: 100%;
`;

export const Label = styled.div`
  ${formLabel};
`;

export const LoaderWrapper = styled.div`
  align-items: center;
  display: flex;
  justify-content: center;
  padding: 16px;
`;

export const NoResultsMessage = styled.div`
  color: ${colors.palette.gray[600]};
  font-size: 14px;
  padding: 16px;
  text-align: center;
`;

export const SecondaryContainer = styled.div``;

export const UserLabel = styled(UUserLabel)`
  width: 100%;
`;
