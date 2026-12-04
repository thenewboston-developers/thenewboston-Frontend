// Whether the country is ready for the final battle, at the top of the Military page: what its weapons add up to and
// how much of that counts, what its defenses block, and the one thing still to do with the button that does it.

import {CircleCheck, Info, Shield, Swords, TriangleAlert} from 'lucide-react';

import {Tribe, TribesState, TribesUnit} from 'types/tribes';

import {count, memberName, plural} from '../common';
import Flag from '../components/Flag';
import * as S from '../Styles';

import {readiness, readinessNote} from './model';
import * as M from './Styles';

// How many countries the attack is spelled out for before the rest is summed up
const NAMED = 2;

const Readiness = ({
  busy,
  commanding,
  onAim,
  onPlace,
  state,
  tribe,
}: {
  busy: boolean;
  // The viewer is the leader of a country in play, who places and aims
  commanding: boolean;
  // Aim a weapon. With a country, it is aimed there at once; without one, its card opens for the choice.
  onAim: (unit: TribesUnit, target?: Tribe) => void;
  // Show the armory, where weapons wait to be placed
  onPlace: () => void;
  state: TribesState;
  tribe: Tribe;
}) => {
  const ready = readiness(state, tribe);
  // Someone who cannot act is told who can
  const leader = tribe.leader_id === null ? null : memberName(state, tribe.leader_id);
  const note = readinessNote(state, ready, commanding ? undefined : leader);
  // A weapon that reaches one country only can be aimed there with one press
  const reach = note.aim && ready.unaimed.length === 1 ? note.aim.valid_target_ids : [];
  const only = reach.length === 1 ? state.tribes.find((entry) => entry.id === reach[0]) : undefined;

  const renderAttack = () => {
    if (!ready.weapons) return 'No weapons yet';
    const parts = ready.aims.slice(0, NAMED).map(({country, damage}) => (
      <span key={country.id}>
        {ready.counted === ready.attack && ready.aims.length === 1 ? 'all' : count(damage)} aimed at{' '}
        <Flag code={country.country_code} decorative name={country.name} size={14} /> {country.name}
      </span>
    ));
    const others = ready.aims.slice(NAMED);
    if (others.length) {
      const damage = others.reduce((total, entry) => total + entry.damage, 0);
      parts.push(
        <span key="others">
          {count(damage)} at {count(others.length)} other {others.length === 1 ? 'country' : 'countries'}
        </span>,
      );
    }
    if (ready.unaimedDamage) parts.push(<span key="unaimed">{count(ready.unaimedDamage)} not aimed</span>);
    if (ready.waitingDamage) parts.push(<span key="waiting">{count(ready.waitingDamage)} in the armory</span>);
    return parts.flatMap((part, index) => (index ? [' · ', part] : [part]));
  };

  const renderButton = () => {
    if (!commanding) return null;
    if (note.aim) {
      const unit = note.aim;
      return (
        <S.Button $size="small" $variant="accent" disabled={busy} onClick={() => onAim(unit, only)} type="button">
          {only ? `Aim at ${only.name}` : `Aim ${ready.unaimed.length === 1 ? 'it' : 'them'}`}
        </S.Button>
      );
    }
    if (note.place)
      return (
        <S.Button $size="small" $variant="accent" onClick={onPlace} type="button">
          Place {ready.waiting.length === 1 ? 'it' : 'them'}
        </S.Button>
      );
    return null;
  };

  const renderIcon = () => {
    if (note.tone === 'alert') return <TriangleAlert size={16} />;
    return note.tone === 'good' ? <CircleCheck size={16} /> : <Info size={16} />;
  };

  return (
    <M.Ready aria-label="Battle readiness" role="group">
      <M.Totals>
        <M.Total>
          <M.TotalLabel>
            <Swords size={13} /> Attack
          </M.TotalLabel>
          <M.TotalValue>
            {count(ready.attack)}
            <span>damage</span>
          </M.TotalValue>
          <M.TotalNote>{renderAttack()}</M.TotalNote>
        </M.Total>
        <M.Total>
          <M.TotalLabel>
            <Shield size={13} /> Defense
          </M.TotalLabel>
          <M.TotalValue>
            {count(ready.defense)}
            <span>blocked</span>
          </M.TotalValue>
          <M.TotalNote>
            {ready.defenses
              ? `${plural(ready.defenses, 'piece')} ${ready.defenses === 1 ? 'takes' : 'take'} that much off the damage aimed at you`
              : 'No defenses yet'}
          </M.TotalNote>
        </M.Total>
      </M.Totals>
      <M.ReadyNote $tone={note.tone}>
        <p role="status">
          {renderIcon()}
          <span>
            <strong>{note.lead}</strong> {note.rest}
          </span>
        </p>
        {renderButton()}
      </M.ReadyNote>
    </M.Ready>
  );
};

export default Readiness;
