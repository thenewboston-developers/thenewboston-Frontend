import {Check, Clock, Map as MapIcon} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, isFacility, label, memberName, ownedPlots, plotName, time} from '../common';
import EmptyState from '../components/EmptyState';

import Build from './Build';
import {gatherRate, upgradeStatus} from './rules';
import * as S from './Styles';
import {a, list, sentence} from './words';

// The tribe's plots, each with the one upgrade it can take. A land upgrade belongs to its plot, so it is built from
// the plot's own row and never asks where it should go.
const Land = ({
  onOpen,
  open,
  ...props
}: TribesPanelProps & {onOpen: (plotId: number | null) => void; open: number | null}) => {
  const {canPlay, go, state, tribe} = props;
  const {catalog} = state;
  const owned = ownedPlots(state, tribe);
  const upgrades = owned.map((plot) => upgradeStatus(state, tribe, plot));
  const upgradable = upgrades.filter((upgrade) => upgrade).length;
  const upgraded = upgrades.filter((upgrade) => upgrade?.state === 'built').length;

  return (
    <S.Card id="land">
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <MapIcon size={14} /> Plot by plot
          </S.Eyebrow>
          <h2>Your land</h2>
        </div>
        {!!upgradable && (
          <S.Badge $tone={upgraded === upgradable ? 'green' : 'neutral'}>
            {upgraded} of {upgradable} upgraded
          </S.Badge>
        )}
      </S.PanelTitle>
      <S.Muted>
        Each plot can take one upgrade. It adds +10 an hour to gathering on that plot, for every member who works there.
      </S.Muted>
      {!owned.length && (
        <EmptyState scene="land" title="No land to upgrade yet">
          Purchase land from the world map to develop your economy.
        </EmptyState>
      )}
      {owned.map((plot, index) => {
        const upgrade = upgrades[index];
        const resource = catalog.land[plot.terrain]?.resource ?? '';
        const gathered = label(resource).toLowerCase();
        const rate = gatherRate(state, tribe, plot);
        const name = upgrade ? label(upgrade.item).toLowerCase() : '';
        const standing = plot.buildings
          .filter((item) => isFacility(catalog, item))
          .map((item) => `the ${label(item).toLowerCase()}`);
        const waiting = upgrade?.state === 'none';
        const opened = waiting && canPlay && open === plot.id;
        return (
          <S.Plot data-plot={plot.id} id={`land-${plot.id}`} key={plot.id}>
            <S.PlotLine>
              <S.RowMain>
                <ItemIcon item={plot.terrain} size={32} />
                <div>
                  <strong>
                    {plotName(plot)}
                    {plot.price === 0 && <S.Tag>Home</S.Tag>}
                  </strong>
                  <small>
                    {label(resource)} · {count(rate)} an hour
                    {waiting && `, ${count(rate + 10)} with ${a(name)}`}
                  </small>
                  {!!standing.length && (
                    <small>
                      {sentence(list(standing, 'and'))} {standing.length > 1 ? 'stand' : 'stands'} here
                    </small>
                  )}
                </div>
              </S.RowMain>
              {upgrade?.state === 'built' && (
                <S.Upgrade $stage="built">
                  <ItemIcon item={upgrade.item} size={24} />
                  <span>
                    {label(upgrade.item)}
                    <small>
                      <Check size={10} strokeWidth={3.2} /> +10 an hour
                    </small>
                  </span>
                </S.Upgrade>
              )}
              {upgrade?.state === 'rising' && upgrade.job && (
                <S.Upgrade $stage="rising">
                  <ItemIcon item={upgrade.item} size={24} />
                  <span>
                    {label(upgrade.item)}
                    <small>
                      <Clock size={10} strokeWidth={2.8} />{' '}
                      {upgrade.job.user_id === state.viewer?.id ? 'You' : memberName(state, upgrade.job.user_id)} ·{' '}
                      {time(upgrade.job.end_at)}
                    </small>
                  </span>
                </S.Upgrade>
              )}
              {waiting && canPlay && (
                <S.Button
                  $secondary
                  $size="small"
                  aria-expanded={opened}
                  onClick={() => onOpen(opened ? null : plot.id)}
                  type="button"
                >
                  {opened ? 'Close' : `Add ${a(name)}`}
                </S.Button>
              )}
              {waiting && !canPlay && <S.Upgrade $stage="none">No {name}</S.Upgrade>}
              {!upgrade && <S.Upgrade $stage="none">No upgrade for this land</S.Upgrade>}
            </S.PlotLine>
            {opened && upgrade && (
              <S.BuildPanel>
                <h3>
                  Add {a(name)} to {plotName(plot)}
                </h3>
                <Build
                  {...props}
                  item={upgrade.item}
                  note={
                    <>
                      Gathering {gathered} here goes from {count(rate)} to {count(rate + 10)} an hour for you, and every
                      other member who works this plot gains the same +10. It helps only this plot.
                    </>
                  }
                  onDone={() => onOpen(null)}
                  plot={plot}
                  submit={`Build the ${name}`}
                />
              </S.BuildPanel>
            )}
          </S.Plot>
        );
      })}
      {!!owned.length && canPlay && (
        <S.Hint style={{marginTop: 12}}>
          More land means more to gather and more to upgrade.{' '}
          <S.TextButton onClick={() => go?.('world')} type="button">
            Open the world map
          </S.TextButton>
        </S.Hint>
      )}
    </S.Card>
  );
};

export default Land;
