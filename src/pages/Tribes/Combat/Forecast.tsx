import {TribesAttackForecast} from 'types/tribes';

import {count, label} from '../common';
import * as S from '../Styles';

import {downText, targetName} from './capital';

const Forecast = ({forecast}: {forecast: TribesAttackForecast}) => (
  <div aria-label="Attack forecast">
    {forecast.nuclear && (
      <S.Hint>
        Nuclear strike: damage remaining after category defenses and the fallout shelter hits every weapon and
        production building on this plot, and the capital if it stands here. Neighboring plots are unaffected.
      </S.Hint>
    )}
    <div>
      {(
        [
          ['Sent', forecast.sent],
          ['Stopped by defenses', forecast.stopped],
          [forecast.nuclear ? 'Total damage on plot' : 'Lands on target', forecast.landed],
          ['Wasted', forecast.wasted],
          ['Attacker score', forecast.score],
        ] as const
      ).map(([name, value]) => (
        <S.Row key={name}>
          <span>{name}</span>
          <strong>{count(value)}</strong>
        </S.Row>
      ))}
    </div>
    {forecast.defenses.map((defense) => (
      <S.Hint key={defense.id}>
        {label(defense.item)}: {count(defense.damage)} stopped · {count(defense.remaining)} health left
        {defense.remaining === 0 ? ' · knocked out' : ''}
      </S.Hint>
    ))}
    {forecast.nuclear &&
      forecast.targets?.map((target) => (
        <S.Hint key={target.id}>
          {targetName(target.item)} #{target.id}: {count(target.damage)} damage · {count(target.remaining)} health left
          {target.remaining === 0 ? ` · ${downText(target.item)}` : ''}
        </S.Hint>
      ))}
    {!forecast.nuclear && (
      <S.Hint>
        {targetName(forecast.target_item)}: {count(forecast.target_remaining)} health left
        {forecast.target_remaining === 0 ? ` · ${downText(forecast.target_item)}` : ''}.
      </S.Hint>
    )}
  </div>
);

export default Forecast;
