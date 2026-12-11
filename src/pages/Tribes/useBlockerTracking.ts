import {useEffect, useRef} from 'react';

import {captureGameplayEvent} from 'utils/gameplayAnalytics';

export type BlockerReason =
  | 'pack_full'
  | 'queue_full'
  | 'insufficient_materials'
  | 'missing_facility'
  | 'permission_denied';
export type BlockerRemedy =
  | 'open_storage'
  | 'open_queue'
  | 'gather_materials'
  | 'craft_materials'
  | 'build_facility'
  | 'switch_material_source'
  | 'upgrade_pack'
  | 'upgrade_storage'
  | 'open_market'
  | 'sign_in'
  | 'join_country';

type BlockerScreen =
  | 'home'
  | 'guide'
  | 'rosters'
  | 'world'
  | 'work'
  | 'inventory'
  | 'pack'
  | 'market'
  | 'military'
  | 'history'
  | 'messages';
interface Options {
  action: string;
  conditions: Partial<Record<BlockerReason, boolean>>;
  screen: BlockerScreen;
  // Local identity only; never sent. Changing the selected recipe or building is not a resolution.
  scope?: string | number;
  tournamentId: number;
  visible?: boolean;
  workKind?: 'gather' | 'craft' | 'build' | 'upgrade' | 'claim';
}

/** A visible control owns its episodes. Only explicit evidence that the same condition cleared resolves one. */
const useBlockerTracking = ({
  action,
  conditions,
  screen,
  scope = '',
  tournamentId,
  visible = true,
  workKind,
}: Options) => {
  const episodes = useRef(new Map<BlockerReason, Set<BlockerRemedy>>());
  const identity = `${tournamentId}:${screen}:${action}:${workKind ?? ''}:${scope}`;
  const previousIdentity = useRef(identity);

  useEffect(() => {
    if (previousIdentity.current !== identity || !visible) {
      episodes.current.clear();
      previousIdentity.current = identity;
    }
    if (!visible) return;
    const properties = {action, screen, tournament_id: tournamentId, ...(workKind ? {work_kind: workKind} : {})};
    Object.entries(conditions).forEach(([key, blocked]) => {
      const reason = key as BlockerReason;
      if (blocked && !episodes.current.has(reason)) {
        episodes.current.set(reason, new Set());
        captureGameplayEvent('game_blocker_presented', 'tribes', {...properties, reason});
      } else if (blocked === false && episodes.current.has(reason)) {
        episodes.current.delete(reason);
        captureGameplayEvent('game_blocker_resolved', 'tribes', {...properties, reason});
      }
    });
    // No cleanup event: navigation, hiding a control, and StrictMode effect replay are not resolutions.
  }, [action, conditions, identity, screen, tournamentId, visible, workKind]);

  return (reason: BlockerReason, remedy: BlockerRemedy) => {
    const selected = episodes.current.get(reason);
    if (!visible || previousIdentity.current !== identity || !conditions[reason] || !selected || selected.has(remedy))
      return;
    selected.add(remedy);
    captureGameplayEvent('game_blocker_remedy_clicked', 'tribes', {
      action,
      screen,
      tournament_id: tournamentId,
      reason,
      remedy,
      ...(workKind ? {work_kind: workKind} : {}),
    });
  };
};

export default useBlockerTracking;
