import styled from 'styled-components';

import {easing, palette, shadows} from '../theme';

export * from '../Styles';

export const Member = styled.li`
  align-items: center;
  border-bottom: 1px solid ${palette.lineSoft};
  display: flex;
  font-size: 13.5px;
  gap: 8px;
  padding: 8px 0;

  &:last-child {
    border-bottom: 0;
  }

  > div:first-child {
    flex: 1;
    min-width: 0;
  }

  strong {
    overflow-wrap: anywhere;
  }
`;

export const Members = styled.ul`
  border-top: 1px solid ${palette.lineSoft};
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const TribeCard = styled.article<{$color: string; $own?: boolean}>`
  background: ${palette.white};
  border: 1px solid ${({$own}) => ($own ? palette.gold : palette.line)};
  border-radius: 16px;
  box-shadow: ${({$own}) => ($own ? shadows.glow : shadows.card)};
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  overflow: hidden;
  padding: 18px;
  position: relative;
  transition:
    box-shadow 0.2s ease,
    transform 0.2s ${easing.out};

  &::before {
    background: linear-gradient(90deg, ${({$color}) => $color}, ${({$color}) => $color}88);
    content: '';
    height: 5px;
    inset: 0 0 auto;
    position: absolute;
  }

  &:hover {
    box-shadow: ${({$own}) => ($own ? shadows.glow : shadows.lifted)};
    transform: translateY(-2px);
  }

  h3 {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.015em;
    margin: 0;
    overflow-wrap: anywhere;
  }

  p {
    color: ${palette.muted};
    font-size: 13px;
    line-height: 1.55;
    margin: 0;
    overflow-wrap: anywhere;
  }

  em {
    color: ${palette.goldDeep};
    display: block;
    font-size: 12.5px;
    margin-top: 2px;
    overflow-wrap: anywhere;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const TribeFooter = styled.div`
  align-items: center;
  color: ${palette.faint};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 600;
  gap: 10px;
  justify-content: space-between;
  margin-top: auto;
  min-height: 34px;
`;

export const TribeHead = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  margin-top: 4px;

  > div {
    flex: 1;
    min-width: 0;
  }
`;

// Tribes share the width evenly, however many there are
export const Tribes = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
`;

export const TribeStats = styled.div`
  color: ${palette.muted};
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 600;
  gap: 6px 12px;

  span {
    align-items: center;
    display: inline-flex;
    gap: 5px;
  }
`;

export const Vacant = styled.li`
  color: ${palette.faint};
  font-size: 13px;
  padding: 10px 0 2px;
`;
