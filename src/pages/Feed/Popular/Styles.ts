import {Link as ULink} from 'react-router-dom';
import styled from 'styled-components';

import {colors, eyebrowStyle, fonts, radii, shadows} from 'styles';

export const Author = styled.div`
  align-items: center;
  display: flex;
  gap: 6px;
  min-width: 0;
`;

export const Container = styled.section`
  border-top: 1px solid ${colors.borderSubtle};
  padding: 16px 10px;
`;

export const Cover = styled.img`
  border-radius: ${radii.small};
  flex-shrink: 0;
  height: 52px;
  object-fit: cover;
  width: 52px;
`;

export const Details = styled.div`
  flex: 1;
  min-width: 0;
`;

export const Excerpt = styled.div`
  color: ${colors.primary};
  -webkit-box-orient: vertical;
  display: -webkit-box;
  font-size: 13px;
  -webkit-line-clamp: 2;
  line-height: 1.45;
  margin-top: 3px;
  overflow: hidden;
  overflow-wrap: anywhere;
`;

export const Heading = styled.h2`
  ${eyebrowStyle};
  margin: 0 10px 8px;
`;

export const Item = styled(ULink)`
  align-items: flex-start;
  border-radius: ${radii.small};
  display: flex;
  gap: 12px;
  padding: 8px 10px;

  &:hover {
    background: ${colors.whiteHover};
    text-decoration: none;
  }

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }
`;

export const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const Response = styled.span<{$isLiked?: boolean}>`
  align-items: center;
  color: ${({$isLiked}) => ($isLiked ? colors.accent : 'inherit')};
  display: inline-flex;
  gap: 4px;
`;

export const Responses = styled.div`
  color: ${colors.secondary};
  display: flex;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  gap: 10px;
  margin-top: 4px;
`;

export const Username = styled.span`
  color: ${colors.secondary};
  font-size: 12px;
  font-weight: ${fonts.weight.semiBold};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
