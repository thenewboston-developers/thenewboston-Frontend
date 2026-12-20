import styled, {css} from 'styled-components';

import {Content as UContent} from 'components/Post/PostBody/Styles';
import {CAN_HOVER} from 'pages/Feed/Message/Styles';
import {colors, fonts, radii, shadows} from 'styles';

export const Content = styled(UContent)<{$isPending?: boolean}>`
  opacity: ${({$isPending}) => ($isPending ? 0.55 : 1)};
  overflow-wrap: anywhere;
`;

// The images of a message that is still on its way
export const Pending = styled.div<{$isPending: boolean}>`
  opacity: ${({$isPending}) => ($isPending ? 0.55 : 1)};
`;

export const Failed = styled.span`
  color: ${colors.accent};
`;

// What is said under a message: that it is on its way, did not get there, or was seen
export const Status = styled.div<{$isQuiet?: boolean}>`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  gap: 0 10px;
  line-height: 16px;

  /* As tall as the actions that share its row, or that take its place once the message has arrived */
  @media not all and ${CAN_HOVER} {
    min-height: 32px;
  }

  /* Nothing is written under the message once it has arrived, so this takes no room either */
  ${({$isQuiet}) =>
    $isQuiet &&
    css`
      @media ${CAN_HOVER} {
        clip-path: inset(50%);
        height: 1px;
        overflow: hidden;
        position: absolute;
        white-space: nowrap;
        width: 1px;
      }
    `}
`;

export const StatusButton = styled.button`
  background: transparent;
  border: none;
  border-radius: ${radii.small};
  color: ${colors.palette.blue[600]};
  cursor: pointer;
  font: inherit;
  font-weight: ${fonts.weight.semiBold};
  padding: 4px 0;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

// Coins that were sent along, as a receipt above the note that came with them
export const Transfer = styled.div<{$isPending?: boolean}>`
  align-items: center;
  background: ${colors.white};
  border: 1px solid ${colors.borderSubtle};
  border-radius: ${radii.pill};
  color: ${colors.primary};
  display: flex;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  gap: 7px;
  margin: 3px 0;
  opacity: ${({$isPending}) => ($isPending ? 0.55 : 1)};
  padding: 5px 13px 5px 10px;
  width: fit-content;

  svg {
    color: ${colors.secondary};
    flex-shrink: 0;
  }
`;
