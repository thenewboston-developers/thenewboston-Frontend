import styled, {css} from 'styled-components';

import UAuthButtons from 'components/AuthButtons';
import UUserSearchInput from 'components/UserSearchInput';
import {fonts} from 'styles';

import {Button as UButton} from '../Styles';
import {caption, chess} from '../theme';

export {Detail, Error} from '../Styles';

const field = css`
  background: ${chess.night}ca;
  border: 1px solid ${chess.edgeBright};
  border-radius: 10px;
  color: ${chess.text};
  font-family: inherit;
  font-size: 16px;
  font-weight: ${fonts.weight.regular};
  letter-spacing: normal;
  min-height: 44px;
  padding: 10px 14px;
  text-transform: none;
  width: 100%;

  &:focus-visible {
    outline: 2px solid ${chess.gold};
    outline-offset: 2px;
  }
`;

export const AuthButtons = styled(UAuthButtons)`
  button {
    min-height: 44px;
  }

  button:first-child {
    background: ${chess.night};
    border-color: ${chess.edgeBright};
    color: ${chess.text};
  }
`;

export const Choice = styled.label`
  cursor: pointer;
  display: flex;
  position: relative;

  input {
    height: 1px;
    margin: 0;
    opacity: 0;
    position: absolute;
    width: 1px;
  }

  span {
    align-items: center;
    background: ${chess.night}d9;
    border: 1px solid ${chess.edge};
    border-radius: 10px;
    color: ${chess.mist};
    display: flex;
    font-size: 14px;
    font-weight: ${fonts.weight.semiBold};
    gap: 6px;
    justify-content: center;
    min-height: 44px;
    padding: 6px 3px;
    text-align: center;
    width: 100%;
  }

  input[name='time_limit_seconds'] + span {
    flex-direction: column;
    gap: 2px;
    line-height: 1.35;
  }

  small {
    color: ${chess.quiet};
    font-size: 11px;
    font-weight: ${fonts.weight.regular};
  }

  input:checked + span small {
    color: ${chess.mintLight};
  }

  svg {
    flex-shrink: 0;
    width: 22px;
  }

  &:hover span {
    border-color: ${chess.mint};
  }

  input:checked + span {
    background: #204d4a;
    border-color: ${chess.mint};
    color: ${chess.text};
  }

  input:focus-visible + span {
    outline: 2px solid ${chess.gold};
    outline-offset: 3px;
  }

  @container chess-setup (max-width: 365px) {
    span {
      font-size: 13px;
      gap: 3px;
    }

    svg {
      display: none;
    }
  }
`;

export const Choices = styled.div`
  display: grid;
  gap: 6px;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
`;

export const Controls = styled.fieldset`
  border: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin: 0;
  min-width: 0;
  padding: 0;
`;

export const Fieldset = styled.fieldset`
  border: 0;
  margin: 0;
  min-width: 0;
  padding: 0;

  legend {
    ${caption};
    color: ${chess.mist};
    margin-bottom: 7px;
    padding: 0;
  }
`;

export const Form = styled.form`
  container: chess-setup / inline-size;
`;

export const Hero = styled.section`
  background: radial-gradient(ellipse at 10% 0, ${chess.panel}, ${chess.ink} 70%);
  border: 1px solid ${chess.edge};
  border-radius: 20px;
  color: ${chess.text};
  color-scheme: dark;
  isolation: isolate;
  position: relative;
`;

// What the chosen level means, in a line that never changes height
export const Hint = styled.p`
  color: ${chess.mist};
  font-size: 13px;
  line-height: 1.45;
  margin: 7px 0 0;
  min-height: 38px;
`;

export const Image = styled.img`
  border-radius: inherit;
  height: 100%;
  mask-image: linear-gradient(90deg, transparent 6%, black 48%);
  object-fit: cover;
  object-position: 65% top;
  pointer-events: none;
  position: absolute;
  right: 0;
  top: 0;
  width: 65%;
  z-index: -1;

  @container chess-content (max-width: 710px) {
    height: 190px;
    mask-image: linear-gradient(180deg, black 25%, transparent);
    object-position: center 16%;
    width: 100%;
  }
`;

export const MemberSearch = styled(UUserSearchInput)`
  > div:first-child {
    ${caption};
    color: ${chess.mist};
    margin-bottom: 7px;
  }

  input {
    ${field};
    padding-right: 44px;
  }

  input::placeholder,
  button {
    color: ${chess.mist};
  }
`;

export const Note = styled.p`
  color: ${chess.mist};
  font-size: 13px;
  line-height: 1.45;
  margin: -5px 0 0;
  text-align: center;
`;

export const PlayButton = styled(UButton)`
  box-shadow: 0 4px 18px #0003;
  font-size: 16px;
  font-weight: ${fonts.weight.bold};
  margin-top: 4px;
  min-height: 50px;
`;

export const Setup = styled.div`
  max-width: 512px;
  padding: 32px 0 32px 36px;
  width: 49%;

  @container chess-content (max-width: 710px) {
    margin: auto;
    padding: 95px 18px 24px;
    width: 100%;
  }
`;

export const Stake = styled.label`
  ${caption};
  color: ${chess.mist};

  input {
    ${field};
    margin-top: 7px;
  }
`;

export const Tagline = styled.p`
  color: ${chess.mist};
  font-size: 15px;
  line-height: 1.5;
  margin: 0 0 22px;
  max-width: 34ch;
  text-shadow: 0 1px 8px #000a;
`;

export const Title = styled.h1`
  color: ${chess.ivory};
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(54px, 7cqi, 72px);
  font-weight: normal;
  letter-spacing: -0.04em;
  line-height: 1;
  margin: 0 0 10px;
  text-shadow: 0 2px 12px #0006;
`;
