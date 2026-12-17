import styled from 'styled-components';

import UModal from 'components/Modal';
import {colors, fonts} from 'styles';

import {fieldControlStyle} from '../../mixins';

export const Label = styled.label`
  color: ${colors.primary};
  display: block;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  margin-bottom: 8px;
`;

export const Message = styled.div`
  color: ${colors.palette.gray[800]};
  font-size: 14px;
  line-height: 1.6;

  p + p {
    margin-top: 8px;
  }
`;

export const Modal = styled(UModal)`
  max-width: calc(100vw - 32px);
  width: 520px;
`;

export const ReasonField = styled.div`
  margin-top: 16px;
`;

export const Required = styled.span`
  color: ${colors.palette.red[600]};
  margin-left: 2px;
`;

export const Textarea = styled.textarea`
  ${fieldControlStyle};
  line-height: 1.5;
  resize: vertical;
`;
