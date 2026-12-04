// The country's defenses, kind by kind, and what they add up to. A defense stays where it was built and counts the
// same wherever that is, so the card names no plot's share. The plots are listed only as the way to the plot map in
// World, where the leader can demolish a defense.

import {Hammer} from 'lucide-react';

import {Tribe, TribesPanelProps, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, memberName} from '../common';
import {placeName} from '../places';
import * as S from '../Styles';

import {defenseGroups} from './model';
import * as M from './Styles';

const Defenses = ({
  canPlay,
  go,
  state,
  tribe,
}: Pick<TribesPanelProps, 'canPlay' | 'go'> & {
  state: TribesState;
  tribe: Tribe;
}) => {
  const groups = defenseGroups(state, tribe);
  const leading = tribe.leader_id === state.viewer?.id;
  const plotIds = Array.from(new Set(groups.flatMap((group) => group.plotIds))).sort((a, b) => a - b);
  const total = groups.reduce((sum, group) => sum + group.total, 0);

  // Who can demolish a defense, and for the leader the plots to do it on
  const renderDemolish = () => {
    if (!leading) {
      const leader = tribe.leader_id === null ? 'the leader' : `the leader, ${memberName(state, tribe.leader_id)},`;
      return <S.Hint>Only {leader} can demolish a defense.</S.Hint>;
    }
    if (!go || !canPlay) return null;
    return (
      <>
        <S.Hint>Only you, as the leader, can demolish one. Open the plot it stands on in World.</S.Hint>
        <M.CardActions>
          {plotIds.map((id) => {
            const plot = state.plots.find((entry) => entry.id === id);
            const name = plot ? placeName(state, plot) : `Plot #${id}`;
            return (
              <S.Button
                $secondary
                $size="small"
                aria-label={`Open ${name} in World`}
                key={id}
                onClick={() => go(`world?plot=${id}`)}
                type="button"
              >
                {name}
              </S.Button>
            );
          })}
        </M.CardActions>
      </>
    );
  };

  return (
    <S.Card>
      <S.PanelTitle>
        <h2>Defenses</h2>
        {go && canPlay && (
          <S.Button $secondary $size="small" onClick={() => go('world?build=defense')} type="button">
            <Hammer size={14} /> Build a defense
          </S.Button>
        )}
      </S.PanelTitle>
      <S.Muted>
        A defense stays where it was built. It cannot be moved or sold, and it counts the same wherever it stands.
      </S.Muted>
      {groups.length ? (
        <>
          {groups.map((group) => (
            <S.Row data-defense={group.item} key={group.item}>
              <S.RowMain>
                <ItemIcon item={group.item} size={26} />
                <div>
                  <strong>
                    {label(group.item)} × {count(group.count)}
                  </strong>
                  <small>{count(group.each)} defense each</small>
                </div>
              </S.RowMain>
              <S.Badge>{count(group.total)} defense</S.Badge>
            </S.Row>
          ))}
          <M.Sum>
            Together they block <strong>{count(total)} damage</strong> in the final battle.
          </M.Sum>
          {renderDemolish()}
        </>
      ) : (
        <S.Hint>No defenses yet. Any citizen can build one on the country&apos;s land.</S.Hint>
      )}
    </S.Card>
  );
};

export default Defenses;
