import styled from 'styled-components';

import {Content as UContent} from 'components/Post/PostBody/Styles';
import {colors, fonts, shadows} from 'styles';

export const Action = styled.button`
  background: none;
  border: none;
  border-radius: 4px;
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};
  padding: 4px 0;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover {
      text-decoration: underline;
    }
  }
`;

export const Announcement = styled.div`
  clip-path: inset(50%);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;

export const Content = styled(UContent)<{$isSending: boolean}>`
  opacity: ${({$isSending}) => ($isSending ? 0.55 : 1)};
`;

export const Failure = styled.div`
  align-items: center;
  color: ${colors.accent};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  gap: 0 12px;
`;
