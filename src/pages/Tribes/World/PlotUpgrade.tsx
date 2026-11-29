import {useEffect, useRef, useState} from 'react';
import {Check, Hammer, X} from 'lucide-react';

import {TribesPanelProps, TribesPlot} from 'types/tribes';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import {count, label, plotName} from '../common';
import Build from '../Workers/Build';
import {gatherRate, Structure} from '../Workers/rules';
import {a} from '../Workers/words';

import * as S from './Styles';

/** The parent keys this component by tournament, viewer and plot so a selection never reuses another order. */
const PlotUpgrade = ({
  plot,
  startOpen = false,
  upgrade,
  ...props
}: TribesPanelProps & {plot: TribesPlot; startOpen?: boolean; upgrade: Structure}) => {
  // Open from the start when the player was sent here to order this very upgrade
  const [opened, setOpened] = useState(startOpen && upgrade.state === 'none');
  const [queued, setQueued] = useState(false);
  const {busy, canPlay, state, tribe} = props;
  const name = label(upgrade.item).toLowerCase();
  const panelId = `world-upgrade-${plot.id}`;
  const queuedSnapshot = useRef<TribesPanelProps['state'] | null>(null);
  // Preserve immediate feedback until fresh server state arrives; subsequent polls own the job's lifecycle.
  const confirmationIsCurrent =
    upgrade.state === 'rising' || (upgrade.state === 'none' && state === queuedSnapshot.current);
  const rate = gatherRate(state, tribe, plot);
  const resource = label(state.catalog.land[plot.terrain]?.resource ?? '').toLowerCase();

  useEffect(() => {
    if (!canPlay || upgrade.state !== 'none') setOpened(false);
  }, [canPlay, upgrade.state]);

  useEffect(() => {
    if (queued && !confirmationIsCurrent) setQueued(false);
  }, [confirmationIsCurrent, queued]);

  const handleCancel = () => {
    captureGameplayEvent('game_upgrade_cancelled', 'tribes', {action: 'queue', section: 'world'});
    setOpened(false);
  };

  const handleOpen = () => {
    captureGameplayEvent('game_upgrade_opened', 'tribes', {action: 'queue', section: 'world'});
    setOpened(true);
  };

  const handleQueued = () => {
    queuedSnapshot.current = state;
    setOpened(false);
    setQueued(true);
  };

  if (queued && confirmationIsCurrent)
    return (
      <S.UpgradeSuccess role="status">
        <Check aria-hidden size={20} />
        <div>
          <strong>{label(upgrade.item)} queued</strong>
          You will build it on {plotName(plot)}. Follow its progress in Production.
        </div>
      </S.UpgradeSuccess>
    );

  if (upgrade.state !== 'none') return null;

  return (
    <>
      {!opened && (
        <S.Button
          $block
          $secondary
          aria-controls={panelId}
          aria-expanded={false}
          disabled={busy || !canPlay}
          onClick={handleOpen}
          style={{marginTop: 14}}
          type="button"
        >
          <Hammer aria-hidden size={16} /> Add {a(name)}
        </S.Button>
      )}
      {opened && canPlay && (
        <S.UpgradePanel aria-label={`Add ${a(name)} to ${plotName(plot)}`} id={panelId}>
          <S.UpgradeHead>
            <div>
              <h3>Add {a(name)}</h3>
              <small>{plotName(plot)}</small>
            </div>
            <S.Button $secondary $size="small" disabled={busy} onClick={handleCancel} type="button">
              <X aria-hidden size={14} /> Cancel
            </S.Button>
          </S.UpgradeHead>
          <Build
            {...props}
            item={upgrade.item}
            note={
              <>
                Gather {resource} here at {count(rate + 10)} an hour instead of {count(rate)}. Every tribe member gains
                +10 an hour on this plot.
              </>
            }
            onDone={handleQueued}
            plot={plot}
            submit={`Build the ${name}`}
          />
        </S.UpgradePanel>
      )}
    </>
  );
};

export default PlotUpgrade;
