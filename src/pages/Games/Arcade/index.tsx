import {ArrowRight, Rocket} from 'lucide-react';

import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsTarget} from 'utils/analyticsAttributes';

import {COMETLINE} from '../catalog';

import * as S from './Styles';

// A count of flights only says something once there are enough of them
const PLAYS_WORTH_SHOWING = 100;

const Arcade = ({plays}: {plays: number}) => (
  <section aria-labelledby="arcade-heading">
    <S.Feature
      {...analyticsTarget(COMETLINE.id)}
      aria-label={`${COMETLINE.name}, play now`}
      onClick={() => captureAnalyticsEvent('game_selected', {game: COMETLINE.id, source: 'games_hub'})}
      to={COMETLINE.path}
    >
      <S.Art
        alt={COMETLINE.artDescription}
        decoding="async"
        height={COMETLINE.artSize[1]}
        loading="lazy"
        src={COMETLINE.art}
        width={COMETLINE.artSize[0]}
      />
      <S.Body>
        <S.Eyebrow>
          <Rocket aria-hidden="true" size={15} /> {COMETLINE.category}
        </S.Eyebrow>
        <S.Title id="arcade-heading">{COMETLINE.name}</S.Title>
        <S.Tagline>One button. One sky a day, the same for everyone.</S.Tagline>
        <S.Description>{COMETLINE.description}</S.Description>
        <S.Description>
          Every coin you pick up is 1 TNB, up to 100 a day. Sign in to keep them and take a place on today’s
          leaderboard.
        </S.Description>
        <S.Terms>
          {['Free to play', 'No account needed', plays >= PLAYS_WORTH_SHOWING && `${plays.toLocaleString()} flights`]
            .filter(Boolean)
            .join(' · ')}
        </S.Terms>
        <S.Action>
          Fly today’s sky <ArrowRight aria-hidden="true" size={19} />
        </S.Action>
      </S.Body>
    </S.Feature>
  </section>
);

export default Arcade;
