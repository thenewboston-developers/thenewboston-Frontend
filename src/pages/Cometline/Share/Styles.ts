import styled from 'styled-components';

import {Action, Body as UBody, Modal as UModal} from 'components/GameShare/Styles';
import {colors} from 'styles';

export const Body = UBody;

export const Modal = UModal;

export const Preview = styled.div`
  align-items: center;
  display: flex;
  gap: 16px;
  min-height: 190px;

  img {
    border-radius: 14px;
    flex-shrink: 0;
    height: 190px;
    width: 152px;
  }
`;

export const Save = styled(Action).attrs({as: 'a'})<{download: string; href: string}>`
  text-decoration: none;
`;

export const Text = styled.p`
  color: ${colors.primary};
  font-size: 14px;
  line-height: 1.6;
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-line;
`;
