import {TribesAttackForecast} from 'types/tribes';

import {count, label} from '../common';
import * as S from '../Styles';

const Forecast = ({forecast}: {forecast: TribesAttackForecast}) => (
  <div aria-label="Attack forecast">
    <div>
      {(
        [
          ['Sent', forecast.sent],
          ['Stopped by defenses', forecast.stopped],
          ['Lands on target', forecast.landed],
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
    <S.Hint>
      {label(forecast.target_item)}: {count(forecast.target_remaining)} health left
      {forecast.target_remaining === 0 ? ' · knocked out' : ''}.
    </S.Hint>
  </div>
);

export default Forecast;
