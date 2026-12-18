import {preload} from 'react-dom';

import hero from 'assets/tribes-hero.webp';
import heroMobile from 'assets/tribes-hero-mobile.webp';
import {breakpoints} from 'styles';

import * as S from './HeroSceneStyles';

export type HeroPhase = 'upcoming' | 'active' | 'final' | 'finished';

const mobileMedia = `(max-width: ${breakpoints.mobile})`;

// The lobby can fetch its picture alongside the route chunk. Starting it in the HTML competes with the entry script.
export const preloadLobbyHero = () => {
  const src = window.matchMedia(mobileMedia).matches ? heroMobile : hero;
  preload(src, {as: 'image', fetchPriority: 'high'});
};

const HeroScene = ({phase}: {phase: HeroPhase}) => (
  <S.Scene $phase={phase} aria-hidden>
    <picture>
      <source media={mobileMedia} srcSet={heroMobile} />
      <S.Image alt="" decoding="async" draggable={false} fetchPriority="high" height={941} src={hero} width={1672} />
    </picture>
  </S.Scene>
);

export default HeroScene;
