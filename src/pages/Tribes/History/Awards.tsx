import {Award as AwardIcon} from 'lucide-react';

import {TribesAward, TribesAwardRow, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, memberAvatar, memberName} from '../common';
import Flag from '../components/Flag';
import PlayerAvatar from '../components/PlayerAvatar';

import {AWARD_KINDS, awardView, knownAwards, ordinal} from './awardKinds';
import * as S from './Styles';

const Citizen = ({
  first,
  row,
  state,
  unit,
}: {
  first?: boolean;
  row: TribesAwardRow;
  state: TribesState;
  unit: (value: number) => string;
}) => {
  const country = state.tribes.find((entry) => entry.id === row.tribe_id);
  const name = memberName(state, row.user_id);
  const own = row.user_id === state.viewer?.id;
  return (
    <S.AwardRow $first={first} $own={own}>
      <S.Place $rank={row.rank} aria-label={`${ordinal(row.rank)} place`}>
        {row.rank}
      </S.Place>
      <S.AvatarLink aria-hidden="true" tabIndex={-1} to={`/profile/${row.user_id}`}>
        <PlayerAvatar avatar={memberAvatar(state, row.user_id)} name={name} size={first ? 36 : 28} />
      </S.AvatarLink>
      <S.Holder>
        <S.ProfileLink title={name} to={`/profile/${row.user_id}`}>
          <strong>{name}</strong>
        </S.ProfileLink>
        <small>
          {own && <S.You>You</S.You>}
          <Flag code={country?.country_code} decorative name={country?.name} size={15} />
          <span>{country?.name ?? 'No country'}</span>
        </small>
      </S.Holder>
      <S.Figure>
        <strong>{count(row.value)}</strong>
        <small>{unit(row.value)}</small>
      </S.Figure>
    </S.AwardRow>
  );
};

const Award = ({award, state}: {award: TribesAward; state: TribesState}) => {
  const kind = AWARD_KINDS[award.key];
  const view = awardView(award, state.viewer?.id);
  const won = award.you?.rank === 1;
  return (
    <S.Award $won={won} aria-label={kind.title}>
      <S.AwardHead>
        <S.Medallion>
          <ItemIcon item={kind.icon} size={34} />
        </S.Medallion>
        <div>
          <h3>{kind.title}</h3>
          <p>{kind.deed}</p>
        </div>
      </S.AwardHead>
      {view.winners.length ? (
        <S.AwardRows>
          {view.winners.map((row) => (
            <Citizen first key={row.user_id} row={row} state={state} unit={kind.unit} />
          ))}
          {view.moreWinners > 0 && (
            <S.AwardNote as="li">
              and {count(view.moreWinners)} more {view.moreWinners === 1 ? 'shares' : 'share'} first place
            </S.AwardNote>
          )}
          {view.others.map((row) => (
            <Citizen key={row.user_id} row={row} state={state} unit={kind.unit} />
          ))}
        </S.AwardRows>
      ) : (
        <S.AwardNote>Nobody earned this one. No citizen has anything to show for it.</S.AwardNote>
      )}
      {view.you && (
        <S.AwardYou>
          You placed <strong>{ordinal(view.you.rank)}</strong> of {count(award.contenders)} with{' '}
          <strong>{count(view.you.value)}</strong> {kind.unit(view.you.value)}
        </S.AwardYou>
      )}
    </S.Award>
  );
};

// The citizens a finished tournament recognizes: who did the most of each kind of work, in any country
const Awards = ({state}: {state: TribesState}) => {
  const awards = knownAwards(state.awards);
  if (!awards.length) return null;
  return (
    <S.Card>
      <S.Eyebrow>
        <AwardIcon size={14} /> Citizens of the tournament
      </S.Eyebrow>
      <h2>The awards</h2>
      <S.Muted>
        One award for each kind of work a country lives on, given to the citizen who did the most of it in any country.
        Equal figures share a place.
      </S.Muted>
      <S.AwardGrid>
        {awards.map((award) => (
          <Award award={award} key={award.key} state={state} />
        ))}
      </S.AwardGrid>
    </S.Card>
  );
};

export default Awards;
