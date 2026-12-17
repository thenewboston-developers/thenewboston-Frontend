import {FormEvent, useCallback, useEffect, useRef, useState} from 'react';
import {CircleCheck, MailPlus, Send} from 'lucide-react';

import {getTribesInviteCandidates} from 'api/tribes';
import {Tribe, TribesAction, TribesInviteCandidate, TribesState} from 'types/tribes';

import {prefersReducedMotion} from '../IsoMap/support';

import PlayerSearch from './PlayerSearch';
import * as S from './Styles';

// Invitations let a leader send a direct way into their country.
const Invite = ({
  act,
  busy,
  country,
  reveal,
  state,
}: {
  act: TribesAction;
  busy: boolean;
  country: Tribe;
  // A link asked for this card, such as the overview's "Invite a player": it comes into view with the focus on the
  // field a name is typed in
  reveal?: boolean;
  state: TribesState;
}) => {
  const [player, setPlayer] = useState<TribesInviteCandidate | null>(null);
  // Who the last invitation went to. Said under the button while it is still waiting for their answer.
  const [sent, setSent] = useState<TribesInviteCandidate | null>(null);
  const card = useRef<HTMLElement>(null);
  const tournamentId = state.tournament.id;
  const waiting =
    !!sent &&
    (state.applications ?? []).some(
      (entry) => entry.kind === 'invitation' && entry.status === 'pending' && entry.user_id === sent.id,
    );
  const find = useCallback(
    (query: string, signal: AbortSignal) => getTribesInviteCandidates(tournamentId, query, signal),
    [tournamentId],
  );

  useEffect(() => {
    if (!reveal) return undefined;
    // After the page has put its own top in view, which it does when a section opens
    const frame = window.requestAnimationFrame(() => {
      card.current?.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start'});
      card.current?.querySelector('input')?.focus({preventScroll: true});
    });
    return () => window.cancelAnimationFrame(frame);
  }, [reveal]);

  const handlePick = (picked: TribesInviteCandidate | null) => {
    if (picked) setSent(null);
    setPlayer(picked);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !player?.eligible) return;
    const success = await act('invite', {user_id: player.id});
    if (!success) return;
    setSent(player);
    setPlayer(null);
  };

  return (
    <S.Card ref={card} style={{scrollMarginTop: 88}}>
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <MailPlus aria-hidden size={14} /> Invitations
          </S.Eyebrow>
          <h2>Invite a player</h2>
        </div>
      </S.PanelTitle>
      <S.Muted>
        Invite players you trust. When they join {country.name}, they get access to shared goods, treasury funds and the
        final payout. Joining is free.
      </S.Muted>
      <S.Invite aria-label="Invite a player" onSubmit={handleSubmit}>
        <fieldset disabled={busy}>
          <PlayerSearch disabled={busy} find={find} onChange={handlePick} value={player} />
          <S.Button $block disabled={busy || !player?.eligible} type="submit">
            <Send aria-hidden size={15} />
            {player ? `Invite ${player.username}` : 'Send invitation'}
          </S.Button>
          {/* Always there, so the confirmation swaps words in place instead of moving the page */}
          <S.Note aria-live="polite" role="status">
            {sent && waiting ? (
              <>
                <CircleCheck aria-hidden color="#2a6248" size={14} />
                <span>{sent.username} is invited. They answer on this tournament’s Countries page.</span>
              </>
            ) : (
              <span>The invited player answers on this tournament’s Countries page.</span>
            )}
          </S.Note>
        </fieldset>
      </S.Invite>
    </S.Card>
  );
};

export default Invite;
