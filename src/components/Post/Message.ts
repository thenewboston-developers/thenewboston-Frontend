import styled from 'styled-components';

import {Avatar, AvatarLink, Description, Right, Username} from 'components/UserLabel/Styles';
import {breakpoints, colors, fonts, radii} from 'styles';

import {Container as Comments} from './Comments/Styles';
import {Container as Images, Grid, SingleImage} from './PostImages/Styles';
import {
  ActionsContainer,
  ActionsLeft,
  CommentToggle,
  Content,
  DropdownMenu,
  LikeCount,
  TipAmounts,
  Top,
  UserLabel,
  VideoWrapper,
} from './Styles';

// Keep the same reading edge for every author, including the signed-in member.
const Message = styled.div`
  font-family: ${fonts.family.navigation};
  margin-inline: calc(-1 * var(--feed-padding));
  min-width: 0;
  padding: 12px var(--feed-padding) 7px calc(var(--feed-padding) + 54px);
  position: relative;

  @media (hover: hover) {
    &:hover {
      background: #f8f9fb;
    }
  }

  ${Top} {
    min-height: 22px;
    padding: 0;
  }

  ${DropdownMenu} {
    height: 28px;
    margin-block: -3px;
  }

  ${UserLabel} {
    gap: 0;

    > ${AvatarLink}, > ${Avatar} {
      left: var(--feed-padding);
      position: absolute;
      top: 14px;
    }

    ${Right} {
      align-items: baseline;
      flex-direction: row;
      gap: 9px;
    }

    ${Description} {
      color: ${colors.palette.gray[600]};
      flex-shrink: 0;
      font-size: 12px;
      margin: 0;
      white-space: nowrap;
    }

    ${Username} {
      font-size: 15px;
      font-weight: ${fonts.weight.bold};
      letter-spacing: -0.015em;
    }
  }

  ${Content} {
    line-height: 1.52;
    margin-top: 3px;
    max-width: 760px;
    padding: 0;
  }

  ${VideoWrapper}, ${Images} {
    margin-top: 10px;
    width: min(100%, 480px);
  }

  ${VideoWrapper} {
    aspect-ratio: 16 / 9;
    border-radius: ${radii.medium};
    padding: 0;
  }

  ${Grid}, ${SingleImage} {
    border-radius: ${radii.medium};
  }

  ${SingleImage} {
    max-height: 360px;
    object-fit: contain;
    width: auto;
  }

  ${ActionsContainer} {
    gap: 4px 16px;
    justify-content: flex-start;
    margin: 5px 0 0;
    padding: 0;
  }

  ${ActionsLeft} {
    flex-wrap: wrap;
    gap: 0 4px;
    margin: 0 -8px;

    button {
      font-family: inherit;
      height: 32px;
    }
  }

  ${LikeCount} {
    margin-left: -4px;
    padding: 0 9px 0 4px;
  }

  ${CommentToggle} {
    gap: 6px;
    padding: 0 9px;
  }

  ${TipAmounts} {
    margin-left: 0;
  }

  ${Comments} {
    border-left: 2px solid ${colors.borderSubtle};
    margin: 6px 0 12px;
    padding: 0 0 0 14px;
  }

  @media (max-width: ${breakpoints.mini}) {
    padding-left: calc(var(--feed-padding) + 48px);

    ${ActionsLeft} {
      gap: 0;
    }

    ${Comments} {
      margin-left: -38px;
    }
  }
`;

export default Message;
