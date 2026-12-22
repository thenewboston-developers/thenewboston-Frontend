import styled from 'styled-components';

import UModal from 'components/Modal';
import {Content as ModalContent} from 'components/Modal/Styles';
import {colors, fonts, radii, shadows} from 'styles';

import {Field as UField, TextButton as UTextButton} from '../NewMessage/Styles';

export {Input, ResultName as Name, Result, TextButton} from '../NewMessage/Styles';

export const Actions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
`;

export const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
`;

export const ChannelDescription = styled.p`
  line-height: 1.5;
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
`;

export const Chip = styled.button`
  align-items: center;
  background: ${colors.palette.blue[50]};
  border: none;
  border-radius: ${radii.pill};
  color: ${colors.palette.blue[800]};
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 13px;
  font-weight: ${fonts.weight.semiBold};
  gap: 4px;
  max-width: 100%;
  padding: 7px 10px;

  &:hover {
    background: ${colors.palette.blue[100]};
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-height: 112px;
  overflow-y: auto;
  padding: 3px;
`;

export const Count = styled.span`
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 13px;
  margin-left: auto;
`;

// Apart from the actions that only put things back, at the other end of their row
export const Danger = styled(UTextButton)`
  color: ${colors.palette.red[600]};
  margin-right: auto;

  &:hover {
    background: ${colors.accentSoft};
  }
`;

export const Description = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.5;
  margin: 0;
  overflow-wrap: anywhere;
`;

export const Edit = styled(UTextButton)`
  margin: -4px 0 -4px auto;
`;

export const EditForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const Error = styled(Description)`
  color: ${colors.palette.red[600]};
`;

export const Field = styled(UField)`
  margin: 0;
`;

export const ImageControls = styled.div`
  display: flex;
  flex-wrap: wrap;
  margin-left: -8px;
  min-width: 0;

  > button {
    margin-left: 0;
  }

  > p {
    font-size: 13px;
    padding-left: 8px;
    width: 100%;
  }
`;

export const ImageRow = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
`;

export const Label = styled.div`
  align-items: center;
  display: flex;
  font-weight: ${fonts.weight.semiBold};
  gap: 8px;
`;

export const List = styled.div`
  max-height: min(40dvh, 320px);
  overflow-y: auto;
  overscroll-behavior: contain;
`;

export const Member = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  min-height: 48px;
  padding: 4px 0;
`;

export const Modal = styled(UModal)`
  color: ${colors.primary};
  font-size: 14px;
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  width: 460px;

  ${ModalContent} {
    overflow-y: auto;
    overscroll-behavior: contain;
  }
`;

// As tall for one tab as for the other, so the dialog stays where it is when a moderator goes between them
export const Pane = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: min(420px, calc(100vh - 210px));
  height: min(420px, calc(100dvh - 210px));
  overflow-y: auto;
  overscroll-behavior: contain;

  /* What is done with the channel itself stays at the foot of the dialog, however little there is to say about it */
  > ${Actions}:last-child {
    margin-top: auto;
  }
`;

export const Remove = styled(UTextButton)`
  color: ${colors.palette.red[600]};
  margin-left: auto;

  &:hover {
    background: ${colors.accentSoft};
  }
`;

export const Role = styled.span`
  color: ${colors.secondary};
  flex-shrink: 0;
  font-size: 13px;
`;

export const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
`;
