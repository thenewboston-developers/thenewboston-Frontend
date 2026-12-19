import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {Container as Images} from 'components/Post/PostImages/Styles';
import {Container as Video} from 'components/Post/PostVideo/Styles';
import {colors, fonts, radii} from 'styles';

export const Action = styled.div`
  flex-shrink: 0;
`;

export const Amount = styled.div`
  align-items: center;
  display: flex;
  font-weight: ${fonts.weight.semiBold};
  gap: 6px;
  margin-top: 8px;
`;

export const Author = styled.strong`
  color: ${colors.primary};
  font-family: ${fonts.family.navigation};
  font-size: 15px;
  font-weight: ${fonts.weight.semiBold};
  overflow-wrap: anywhere;
`;

export const Body = styled.div`
  --post-image-max-height: 320px;

  flex: 1;
  min-width: 0;

  ${Images}, ${Video} {
    margin-top: 10px;
    max-width: 460px;
  }
`;

export const Byline = styled.div`
  align-items: baseline;
  color: ${colors.secondary};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 2px 8px;
`;

export const Content = styled.div`
  font-size: 15px;
  line-height: 1.45;
  margin-top: 8px;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
`;

export const Hint = styled.div`
  max-width: 320px;
`;

export const Item = styled.article`
  display: flex;
  gap: 12px;
  padding: 20px 0;

  & + & {
    border-top: 1px solid ${colors.borderSubtle};
  }
`;

export const List = styled.div`
  margin: 0 auto;
  max-width: 800px;
  padding: 0 var(--thread-padding) 24px;
`;

export const Mark = styled.span`
  align-items: center;
  background: ${colors.palette.blue[50]};
  border-radius: ${radii.medium};
  color: ${colors.palette.blue[600]};
  display: flex;
  height: 40px;
  justify-content: center;
  margin-right: 4px;
  width: 40px;
`;

export const Pages = styled.nav`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  gap: 12px;
  justify-content: center;

  button:disabled {
    cursor: default;
    opacity: 0.5;
  }
`;

export const Privacy = styled.span`
  align-items: center;
  color: ${colors.secondary};
  display: flex;
  font-size: 12px;
  gap: 4px;
  margin-top: 2px;
`;

export const Scroll = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-color: ${colors.borderDarker} transparent;
  scrollbar-width: thin;
`;

export const Source = styled(Link)`
  color: ${colors.palette.blue[600]};
  font-size: 13px;
  overflow-wrap: anywhere;

  svg {
    vertical-align: middle;
  }
`;
