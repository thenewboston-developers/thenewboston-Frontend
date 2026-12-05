import {FormEvent, useCallback, useEffect, useRef, useState} from 'react';
import {CircleCheck, Info, MailPlus, Send, TriangleAlert} from 'lucide-react';

import {getTribesInviteCandidates} from 'api/tribes';
import {Tribe, TribesAction, TribesInviteCandidate, TribesState} from 'types/tribes';

import {count, plural} from '../common';
import Flag from '../components/Flag';
import {prefersReducedMotion} from '../IsoMap/support';

import {feeSum, freeHouses, InvitePayer, joinFee, payerNote, tournamentFull} from './membership';
import PlayerSearch from './PlayerSearch';
import * as S from './Styles';

// A leader invites a player who is not in the tournament yet. The player is found by username, and the card says
// what the invitation costs, who pays and whether there is a free house, before anything is sent. The invited player
// never pays: the fee comes from the treasury or from the leader's own wallet.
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
  const card = useRef<HTMLElement>(null);
  const [payer, setPayer] = useState<InvitePayer>('tribe');
  const [player, setPlayer] = useState<TribesInviteCandidate | null>(null);
  // Who the last invitation went to. Said under the button while it is still waiting for their answer.
  const [sent, setSent] = useState<TribesInviteCandidate | null>(null);
  const free = freeHouses(country);
  const fee = joinFee(state, country);
  const full = tournamentFull(state);
  const funds = payerNote(payer, fee, state, country);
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

  const payers: {text: string; value: InvitePayer}[] = [
    {text: 'Treasury pays', value: 'tribe'},
    {text: 'I pay', value: 'inviter'},
  ];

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
    // The fee on screen travels with the invitation, which keeps it: accepting never costs more
    const success = await act('invite', {max_fee: fee, payer, user_id: player.id});
    if (!success) return;
    setSent(player);
    setPlayer(null);
  };

  const renderHouses = () => {
    if (full)
      return (
        <dd data-tone="warn">
          Tournament is full
          <small>
            All {plural(state.tournament.max_players, 'place')} are taken, so nobody new can accept an invitation.
          </small>
        </dd>
      );
    if (!free)
      return (
        <dd data-tone="warn">
          No free house
          <small>They can accept once {country.name} builds another.</small>
        </dd>
      );
    return (
      <dd>
        {count(free)} of {count(country.shelter)} free
        <small>A new citizen takes one house and eats from the food store.</small>
      </dd>
    );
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
        For players who are not in this tournament yet. They become a citizen of {country.name} when they accept, and
        joining costs them nothing.
      </S.Muted>
      <S.Invite aria-label="Invite a player" onSubmit={handleSubmit}>
        <fieldset disabled={busy}>
          <PlayerSearch disabled={busy} find={find} onChange={handlePick} value={player} />
          <S.FieldGroup aria-label="Who pays the fee" role="radiogroup">
            Who pays the fee
            <S.Segmented>
              {payers.map((option) => (
                <S.Segment key={option.value}>
                  <input
                    checked={payer === option.value}
                    name="payer"
                    onChange={() => setPayer(option.value)}
                    type="radio"
                    value={option.value}
                  />
                  <span>{option.text}</span>
                </S.Segment>
              ))}
            </S.Segmented>
            <S.Note $tone={funds.tone} aria-live="polite">
              {funds.tone === 'warn' ? <TriangleAlert aria-hidden size={14} /> : <Info aria-hidden size={14} />}
              <span>{funds.text}</span>
            </S.Note>
          </S.FieldGroup>
          <S.InviteSummary aria-label="What this invitation means">
            <dt>Joins</dt>
            <dd>
              <S.LeaderName>
                <Flag code={country.country_code} decorative name={country.name} size={22} />
                <span>{country.name}</span>
              </S.LeaderName>
            </dd>
            <dt>Fee now</dt>
            <dd>
              {count(fee)} TNB
              <small>{feeSum(state, country)}</small>
            </dd>
            <dt>Charged</dt>
            <dd>
              When they accept
              <small>
                Never more than {count(fee)} TNB. The invitation keeps this fee if {country.name} grows before they
                accept.
              </small>
            </dd>
            <dt>Houses</dt>
            {renderHouses()}
          </S.InviteSummary>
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
