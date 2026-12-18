import styled from 'styled-components';

export const Flag = styled.span<{$size: number}>`
  border-radius: ${({$size}) => Math.max(2, Math.round($size / 14))}px;
  box-shadow: 0 1px 2px rgba(13, 31, 26, 0.2);
  display: inline-flex;
  flex-shrink: 0;
  height: ${({$size}) => Math.round(($size * 2) / 3)}px;
  overflow: hidden;
  position: relative;
  vertical-align: middle;
  width: ${({$size}) => $size}px;

  svg {
    display: block;
    height: 100%;
    width: 100%;
  }

  &::after {
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px rgba(13, 31, 26, 0.16);
    content: '';
    inset: 0;
    pointer-events: none;
    position: absolute;
  }
`;
