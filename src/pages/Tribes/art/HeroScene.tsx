import hero from 'assets/tribes-hero.webp';
import heroMobile from 'assets/tribes-hero-mobile.webp';
import {breakpoints} from 'styles';

import * as S from './HeroSceneStyles';

export type HeroPhase = 'upcoming' | 'active' | 'final' | 'finished';

const HeroScene = ({phase}: {phase: HeroPhase}) => (
  <S.Scene $phase={phase} aria-hidden>
    <picture>
      <source media={`(max-width: ${breakpoints.mobile})`} srcSet={heroMobile} />
      <S.Image alt="" decoding="async" draggable={false} fetchPriority="high" height={941} src={hero} width={1672} />
    </picture>
  </S.Scene>
);

export default HeroScene;
