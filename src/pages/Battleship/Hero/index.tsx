import {mdiPlay} from '@mdi/js';
import Icon from '@mdi/react';

import shoalSurvey from './shoal-survey.svg';
import * as S from './Styles';

interface Props {
  isCreating: boolean;
  onPlay: () => void;
}

const Hero = ({isCreating, onPlay}: Props) => (
  <S.Hero aria-label="Shoal Survey overview">
    <S.Artwork>
      <S.Image
        alt="Golden reef fish swimming through a turquoise sonar pulse"
        fetchPriority="high"
        height={960}
        src={shoalSurvey}
        width={1440}
      />
    </S.Artwork>
    <S.Content>
      <S.Eyebrow>
        <S.RadarMark aria-hidden="true" />
        Reef expedition
      </S.Eyebrow>
      <S.Title>Shoal Survey</S.Title>
      <S.Tagline>Find all 17 fish before your rival does.</S.Tagline>
      <S.Description>
        Every fifth scan sends out a pulse. Use the count of nearby fish to track down five hidden shoals.
      </S.Description>
      <S.Actions>
        <S.PlayButton disabled={isCreating} onClick={onPlay} type="button">
          <Icon aria-hidden path={mdiPlay} size={0.85} />
          {isCreating ? 'Preparing your game…' : 'Play free'}
        </S.PlayButton>
        <S.ChallengeLink href="#shoal-survey-challenge">Challenge a player</S.ChallengeLink>
      </S.Actions>
      <S.Note>No account needed for computer play</S.Note>
      <S.Facts aria-label="Game features">
        <li>Sonar clues</li>
        <li>Turn-based strategy</li>
        <li>Computer &amp; multiplayer</li>
      </S.Facts>
    </S.Content>
  </S.Hero>
);

export default Hero;
