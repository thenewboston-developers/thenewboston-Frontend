import styled from 'styled-components';

import UModal from 'components/Modal';
import {colors, fonts} from 'styles';

export const Body = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr);
  max-height: calc(100vh - 84px);
  max-height: calc(100dvh - 84px);
  overflow-y: auto;
  padding: 16px;
`;

export const Choice = styled.label`
  cursor: pointer;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  position: relative;

  input {
    opacity: 0;
    position: absolute;
  }

  span {
    align-content: start;
    background: ${colors.background};
    border: 2px solid transparent;
    border-radius: 12px;
    display: grid;
    font-size: 13px;
    font-weight: ${fonts.weight.semiBold};
    gap: 6px;
    grid-template-columns: minmax(0, 1fr);
    line-height: 1.25;
    overflow-wrap: anywhere;
    padding: 3px 3px 7px;
    text-align: center;
  }

  img {
    aspect-ratio: 2 / 1;
    border-radius: 8px;
    object-fit: cover;
    width: 100%;
  }

  &:hover span {
    border-color: ${colors.borderDarker};
  }

  input:checked + span {
    background: #e1fbef;
    border-color: #107850;
    color: #085738;
  }

  input:focus-visible + span {
    outline: 2px solid #5082ee;
    outline-offset: 2px;
  }
`;

export const Dialog = styled(UModal)`
  color: ${colors.primary};
  color-scheme: light;
  width: 440px;
`;

export const Error = styled.p`
  color: ${colors.accentHover};
  font-size: 14px;
  margin: 0;
`;

export const Games = styled.fieldset`
  border: 0;
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
  min-width: 0;
  padding: 0;

  legend {
    font-size: 14px;
    font-weight: ${fonts.weight.semiBold};
    margin-bottom: 12px;
    padding: 0;
  }
`;

export const Note = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.55;
  margin: 0;

  strong {
    color: ${colors.primary};
    display: block;
    margin-bottom: 4px;
  }
`;
