import styled from 'styled-components';

import {fonts} from 'styles';

export const Container = styled.div`
  display: flex;
  height: fit-content;
  position: relative;
`;

export const Img = styled.img<{$size: string}>`
  border-radius: 50%;
  height: ${({$size}) => $size};
  object-fit: cover;
  width: ${({$size}) => $size};
`;

export const Initial = styled.span<{$hue: number; $size: string}>`
  align-items: center;
  background: hsl(${({$hue}) => $hue} 55% 91%);
  border-radius: 50%;
  color: hsl(${({$hue}) => $hue} 42% 32%);
  display: flex;
  font-family: ${fonts.family.navigation};
  font-size: calc(${({$size}) => $size} * 0.42);
  font-weight: ${fonts.weight.semiBold};
  height: ${({$size}) => $size};
  justify-content: center;
  width: ${({$size}) => $size};

  &::before {
    content: attr(data-initial);
  }
`;
