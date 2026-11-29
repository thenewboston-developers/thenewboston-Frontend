import styled, {css, keyframes} from 'styled-components';

import {easing, fadeUp, fonts, palette} from '../theme';

export * from '../Styles';

export const Crest = styled.div<{$color: string}>`
  align-items: center;
  background:
    linear-gradient(110deg, ${({$color}) => $color}d9 0%, ${({$color}) => $color}40 34%, transparent 64%),
    linear-gradient(160deg, ${palette.forest} 0%, ${palette.ink} 100%);
  color: ${palette.white};
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  padding: 24px 22px;

  > div {
    min-width: 0;
  }

  h2 {
    color: ${palette.white};
    font-family: ${fonts.display};
    font-size: 30px;
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.1;
    margin: 0;
    overflow-wrap: anywhere;
  }

  em {
    color: rgba(255, 255, 255, 0.78);
    display: block;
    font-size: 14px;
    margin-top: 6px;
    overflow-wrap: anywhere;
  }
`;

export const CrestAction = styled.div`
  flex-shrink: 0;
  margin-left: auto;
  max-width: 260px;

  button {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 255, 255, 0.3);
    box-shadow: none;
    color: ${palette.white};
  }
`;

export const CrestBody = styled.div`
  padding: 18px 22px 20px;
`;

export const CrestStats = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  margin-bottom: 14px;

  div {
    background: #faf7ee;
    border: 1px solid ${palette.line};
    border-radius: 12px;
    padding: 10px 12px;
  }

  span {
    color: ${palette.faint};
    display: block;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  strong {
    font-feature-settings: 'tnum';
    font-size: 19px;
    letter-spacing: -0.02em;
  }
`;

// A project that has just been started lights up once, so it is easy to see where it landed
const arrive = keyframes`
  from {
    background: ${palette.goldWash};
    border-color: ${palette.gold};
    box-shadow: 0 0 0 3px rgba(230, 170, 60, 0.3);
  }

  to {
    background: #faf7ee;
    border-color: ${palette.line};
    box-shadow: 0 0 0 3px rgba(230, 170, 60, 0);
  }
`;

export const Project = styled.div<{$closed?: boolean; $fresh?: boolean}>`
  background: #faf7ee;
  border: 1px solid ${palette.line};
  border-radius: 14px;
  margin-top: 12px;
  padding: 16px;

  h3 {
    font-size: 15px;
    margin: 0;
    overflow-wrap: anywhere;
  }

  ${({$closed}) =>
    $closed &&
    css`
      background: transparent;

      h3 {
        color: ${palette.muted};
      }
    `}

  ${({$fresh}) =>
    $fresh &&
    css`
      animation: ${arrive} 1.8s ${easing.out} both;

      @media (prefers-reduced-motion: reduce) {
        animation: none;
      }
    `}
`;

// The form for a new project opens inside the card, where the project itself will appear
export const ProjectForm = styled.div`
  animation: ${fadeUp} 0.3s ${easing.out} both;
  background: ${palette.goldWash};
  border: 1px solid #efdcae;
  border-radius: 14px;
  margin-top: 12px;
  padding: 16px;
  /* Clear of the pinned section navigation when the form is scrolled into view */
  scroll-margin: 78px 0 16px;

  h3 {
    font-size: 15px;
    margin: 0;
  }

  form {
    margin-top: 4px;
  }

  /* The explanation under the goal is part of the decision, so it is as dark as body text on the tinted panel */
  form p {
    color: ${palette.muted};
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const ProjectGoal = styled.div`
  align-items: center;
  display: flex;
  gap: 10px;
  justify-content: space-between;

  strong {
    font-feature-settings: 'tnum';
  }
`;
