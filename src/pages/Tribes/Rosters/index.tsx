import {Check, Crown, MapPin, Shield, Swords, Users} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import {count, Player, plural} from '../common';
import Emblem from '../components/Emblem';
import EmblemPicker, {PickedEmblem} from '../components/EmblemPicker';
import EmptyState from '../components/EmptyState';

import * as S from './Styles';

const Rosters = ({busy, state, tribe, uploadEmblem}: TribesPanelProps) => {
  // The captain can change the emblem until the tournament is over, long after the rest of the identity is locked
  const canChangeEmblem =
    !!tribe && !!uploadEmblem && tribe.founder_id === state.viewer?.id && state.tournament.status !== 'finished';
  const maximum = state.catalog.max_members;
  const participantMessage =
    state.tournament.status === 'upcoming'
      ? 'You are enrolled. Your organizer will assign your tribe before the tournament starts.'
      : 'You are enrolled without an assigned tribe. Rosters are locked, so you can view this tournament as a spectator.';
  const players = state.tribes.reduce((total, team) => total + team.members.length, 0);
  const spectatorMessage =
    state.tournament.status === 'upcoming'
      ? 'You can explore this tournament as a spectator. Contact the organizer to request a place.'
      : 'You are viewing this tournament as a spectator. Rosters are locked.';
  const started = state.tournament.status !== 'upcoming';
  const teams = [...state.tribes].sort((a, b) => Number(b.id === tribe?.id) - Number(a.id === tribe?.id));

  const handlePick = ({file, preview}: PickedEmblem) => {
    URL.revokeObjectURL(preview);
    uploadEmblem?.(file);
  };

  // What a tribe's army adds up to, from the units everyone can see
  const strength = (teamId: number, power: (item: string) => number) =>
    state.units
      .filter((unit) => unit.tribe_id === teamId)
      .reduce((total, unit) => total + power(unit.item) * unit.quantity, 0);

  return (
    <S.Card>
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <Users size={14} /> Tournament teams
          </S.Eyebrow>
          <h2>The tribes of this tournament</h2>
        </div>
        <S.Actions>
          <S.Badge $tone="gold">{plural(teams.length, 'tribe')}</S.Badge>
          <S.Badge $tone="neutral">{plural(players, 'player')}</S.Badge>
        </S.Actions>
      </S.PanelTitle>
      <S.Muted>
        The organizer enrolls players and assigns tribes. Each player belongs to one tribe in this tournament.
      </S.Muted>
      {!tribe && (
        <S.Banner $tone="gold" style={{marginBottom: 16}}>
          <Users size={18} />
          <div>
            <strong>Your participation.</strong> {state.viewer?.is_participant ? participantMessage : spectatorMessage}
          </div>
        </S.Banner>
      )}
      {!teams.length && (
        <EmptyState scene="banners" title="The banners are still blank">
          Teams have not been assigned yet. Check back for the tournament roster.
        </EmptyState>
      )}
      <S.Tribes>
        {teams.map((team) => {
          const own = team.id === tribe?.id;
          return (
            <S.TribeCard $color={team.color} $own={own} key={team.id}>
              <S.TribeHead>
                <Emblem color={team.color} emblem={team.emblem} image={team.emblem_image} size={48} />
                <div>
                  <h3>{team.name}</h3>
                  <em>{team.motto || 'A new story begins'}</em>
                </div>
                {own && (
                  <S.Badge $tone="gold">
                    <Check size={12} /> Your tribe
                  </S.Badge>
                )}
              </S.TribeHead>
              {team.description && <p>{team.description}</p>}
              {started && (
                <S.TribeStats>
                  <span>
                    <MapPin size={13} />{' '}
                    {plural(state.plots.filter((plot) => plot.tribe_id === team.id).length, 'plot')}
                  </span>
                  <span>
                    <Swords size={13} /> {count(strength(team.id, (item) => state.catalog.units[item]?.damage ?? 0))}{' '}
                    attack
                  </span>
                  <span>
                    <Shield size={13} /> {count(strength(team.id, (item) => state.catalog.defenses[item] ?? 0))} defense
                  </span>
                </S.TribeStats>
              )}
              <S.Members aria-label={`${team.name}: ${team.members.length} of ${maximum} members`}>
                {team.members.map((member) => (
                  <S.Member key={member.id}>
                    <Player avatar={member.avatar} id={member.id} name={member.username} />
                    {member.id === state.viewer?.id && <S.Badge $tone="neutral">You</S.Badge>}
                    {member.id === team.founder_id && (
                      <S.Badge $tone="gold">
                        <Crown size={11} /> Captain
                      </S.Badge>
                    )}
                  </S.Member>
                ))}
                {!team.members.length && <S.Vacant>No players assigned yet</S.Vacant>}
              </S.Members>
              <S.TribeFooter>
                <span>
                  {team.members.length} of {maximum} places filled
                </span>
                {own && canChangeEmblem && (
                  <EmblemPicker
                    disabled={busy}
                    onPick={handlePick}
                    text={team.emblem_image ? 'Change emblem' : 'Upload emblem'}
                  />
                )}
              </S.TribeFooter>
              {own && <S.Hint>Every member has an equal say over the warehouse and the treasury.</S.Hint>}
            </S.TribeCard>
          );
        })}
      </S.Tribes>
      <S.Hint style={{marginTop: 16}}>
        You can take part in several tournaments. Each has its own tribes, world, goods and final battle.
      </S.Hint>
    </S.Card>
  );
};

export default Rosters;
