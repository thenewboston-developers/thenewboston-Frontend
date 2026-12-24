import {ArrowRight, Sparkles} from 'lucide-react';

import {captureAnalyticsEvent} from 'utils/analytics';
import {analyticsTarget} from 'utils/analyticsAttributes';

import {STARTRAIL} from '../catalog';

import * as S from './Styles';

const DailyPuzzle = ({rewardAmount}: {rewardAmount: number | null}) => (
  <section aria-labelledby="daily-puzzle-heading">
    <S.Feature
      {...analyticsTarget('startrail')}
      aria-label="Startrail, play the daily puzzle"
      onClick={() => captureAnalyticsEvent('game_selected', {game: 'startrail', source: 'games_hub'})}
      to={STARTRAIL.path}
    >
      <S.Art
        alt={STARTRAIL.artDescription}
        decoding="async"
        height={1024}
        loading="lazy"
        src={STARTRAIL.art}
        width={1536}
      />
      <S.Body>
        <S.Eyebrow>
          <Sparkles aria-hidden size={15} /> A new daily puzzle
        </S.Eyebrow>
        <S.Title id="daily-puzzle-heading">Startrail</S.Title>
        <S.Tagline>Eight stars. Eighteen moves. Your route.</S.Tagline>
        <S.Description>
          {STARTRAIL.description} Play the same board as your friends, then compare your best routes.
        </S.Description>
        <S.Description>
          Collect all eight stars to earn {rewardAmount ? `${rewardAmount.toLocaleString()} TNB` : 'TNB'} when rewards
          are available. Sign in to claim once per account per daily puzzle.
        </S.Description>
        <S.Terms>Free to play · No account needed · Unlimited practice</S.Terms>
        <S.Action>
          Play today’s board <ArrowRight aria-hidden size={19} />
        </S.Action>
      </S.Body>
    </S.Feature>
  </section>
);

export default DailyPuzzle;
