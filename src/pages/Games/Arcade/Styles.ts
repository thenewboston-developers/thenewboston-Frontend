import styled from 'styled-components';

import {
  Action as UAction,
  Art as UArt,
  Body as UBody,
  Description as UDescription,
  Eyebrow as UEyebrow,
  Feature as UFeature,
  Tagline as UTagline,
  Terms as UTerms,
  Title as UTitle,
} from '../DailyPuzzle/Styles';

export const Action = styled(UAction)`
  background: #74dc9f;
  color: #06281a;
`;

/* The picture sits on the other side of the daily puzzle's, so the two features do not read as one list */
export const Art = styled(UArt)`
  order: 1;

  @container games-hub (max-width: 620px) {
    order: 0;
  }
`;

export const Body = UBody;

export const Description = UDescription;

export const Eyebrow = styled(UEyebrow)`
  color: #a9c4ff;
`;

export const Feature = styled(UFeature)`
  background: linear-gradient(120deg, #131a45, #0b1030);
  border-color: #8fb4ff40;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);

  &:hover {
    border-color: #8fb4ff99;
  }

  @container games-hub (max-width: 620px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Tagline = UTagline;

export const Terms = UTerms;

export const Title = UTitle;
