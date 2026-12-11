import {useState} from 'react';
import styled from 'styled-components';

import {breakpoints} from 'styles';

import HeroScene, {HeroPhase} from './HeroScene';

// Keep in step with the playable countries in the backend's tribes/countries.py.
export const COUNTRY_BANNER_CODES = [
  'AU',
  'BR',
  'CA',
  'CD',
  'CL',
  'CN',
  'DE',
  'EG',
  'GB',
  'GN',
  'IL',
  'IN',
  'KZ',
  'NE',
  'NG',
  'PH',
  'PS',
  'RU',
  'UA',
  'US',
  'VE',
] as const;

const Image = styled.img`
  height: 100%;
  inset: 0;
  object-fit: cover;
  object-position: 70% center;
  pointer-events: none;
  position: absolute;
  width: 100%;

  @media (max-width: ${breakpoints.mobile}) {
    object-position: center;
  }
`;

const CountryImage = ({code, phase}: {code: string; phase: HeroPhase}) => {
  const [failed, setFailed] = useState(false);
  const source = `${process.env.PUBLIC_URL || ''}/tribes/country-banners/${code.toLowerCase()}`;

  if (failed) return <HeroScene phase={phase} />;

  return (
    <picture>
      <source media={`(max-width: ${breakpoints.mobile})`} srcSet={`${source}-mobile.webp`} />
      <Image
        alt=""
        aria-hidden
        decoding="async"
        draggable={false}
        fetchPriority="high"
        loading="eager"
        onError={() => setFailed(true)}
        src={`${source}.webp`}
      />
    </picture>
  );
};

// The country comes from tournament membership, never the viewer's location or profile. Guests and new countries
// retain the phase-aware scene. A new membership also resets any previous image failure.
const CountryHero = ({countryCode, phase}: {countryCode?: string | null; phase: HeroPhase}) => {
  const code = COUNTRY_BANNER_CODES.find((entry) => entry === countryCode?.toUpperCase());
  return code ? <CountryImage code={code} key={code} phase={phase} /> : <HeroScene phase={phase} />;
};

export default CountryHero;
