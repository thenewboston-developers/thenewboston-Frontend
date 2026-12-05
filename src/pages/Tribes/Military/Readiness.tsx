// Whether the country is ready for the final battle, at the top of the Military page: the attack that counts and what
// it is aimed at, what the defenses block, what other countries could send, and the one thing still to do with the
// button that does it.

import {CircleCheck, Crosshair, Info, Shield, Swords, TriangleAlert} from 'lucide-react';

import {Tribe, TribesState, TribesUnit} from 'types/tribes';

import {count, memberName, plural} from '../common';
import Flag from '../components/Flag';
import {usePickInput} from '../PlotMap/usePickInput';
import * as S from '../Styles';

import {exposure, readiness, readinessNote} from './model';
import * as M from './Styles';

// How many countries a sum is spelled out for before the rest is summed up
const NAMED = 2;

const Readiness = ({
  busy,
  commanding,
  onAim,
  onChoose,
  onMove,
  state,
  tribe,
}: {
  busy: boolean;
  // The viewer is the leader of a country in play, who moves and aims its weapons
  commanding: boolean;
  // Aim a weapon at the only country it reaches
  onAim: (unit: TribesUnit, target: Tribe) => void;
  // Bring up the choice of target of a weapon that reaches several countries
  onChoose: (unit: TribesUnit) => void;
  // Pick a weapon up, with what asked for it: 'key', 'mouse', 'pen' or 'touch'
  onMove: (unit: TribesUnit, input: string) => void;
  state: TribesState;
  tribe: Tribe;
}) => {
  // What could come in from other countries, and what the defenses would block of it
  const incoming = exposure(state, tribe);
  // Someone who cannot act is told who can
  const leader = tribe.leader_id === null ? null : memberName(state, tribe.leader_id);
  const pickInput = usePickInput();
  const ready = readiness(state, tribe);
  const note = readinessNote(ready, commanding ? undefined : leader);
  // A weapon that reaches one country only can be aimed there with one press
  const reach = note.aim && ready.idle.length === 1 ? note.aim.valid_target_ids : [];
  const only = reach.length === 1 ? state.tribes.find((entry) => entry.id === reach[0]) : undefined;
  // Everything the country's weapons could deal, whether it counts or not
  const built = ready.attack + ready.idleDamage + ready.strandedDamage + ready.listedDamage;

  const renderAttack = () => {
    if (!ready.weapons) return 'No weapons yet';
    const whole = ready.aims.length === 1 && !ready.idleDamage && !ready.listedDamage && !ready.strandedDamage;
    const parts = ready.aims.slice(0, NAMED).map(({country, damage}) => (
      <span key={country.id}>
        {whole ? 'all' : count(damage)} aimed at{' '}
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
    if (ready.idleDamage) parts.push(<span key="idle">{count(ready.idleDamage)} with no target</span>);
    if (ready.strandedDamage) parts.push(<span key="stranded">{count(ready.strandedDamage)} out of range</span>);
    if (ready.listedDamage) parts.push(<span key="listed">{count(ready.listedDamage)} for sale</span>);
    return parts.flatMap((part, index) => (index ? [' · ', part] : [part]));
  };

  const renderButton = () => {
    if (!commanding) return null;
    if (note.aim) {
      const unit = note.aim;
      return (
        <S.Button
          $size="small"
          $variant="accent"
          disabled={busy && !!only}
          onClick={() => (only ? onAim(unit, only) : onChoose(unit))}
          type="button"
        >
          {only ? `Aim at ${only.name}` : 'Choose target'}
        </S.Button>
      );
    }
    if (note.move) {
      const unit = note.move;
      return (
        <S.Button
          $size="small"
          $variant="accent"
          disabled={busy}
          onClick={(event) => onMove(unit, pickInput.inputOf(event))}
          type="button"
        >
          Move {ready.stranded.length === 1 ? 'it' : 'one'}
        </S.Button>
      );
    }
    return null;
  };

  const renderDefense = () => {
    if (!ready.defenses) return 'No defenses yet. Nothing that comes in would be blocked.';
    return `${plural(ready.defenses, 'defense')}. One number for the whole country, the same wherever ${
      ready.defenses === 1 ? 'it stands' : 'they stand'
    }.`;
  };

  const renderIcon = () => {
    if (note.tone === 'alert') return <TriangleAlert size={16} />;
    return note.tone === 'good' ? <CircleCheck size={16} /> : <Info size={16} />;
  };

  // Who could send it, and what the defenses would make of it. Other countries' targets stay hidden, so nothing here
  // says that any of it will come.
  const renderIncoming = () => {
    if (!incoming.damage) return 'No other country has a finished weapon in range of your land.';
    const [first, ...others] = incoming.countries;
    let blocked = 'You have no defenses to block it.';
    if (incoming.blocked && !incoming.through) blocked = 'Your defenses would block all of it.';
    else if (incoming.blocked) {
      blocked = `Your defenses would block ${count(incoming.blocked)}, so ${count(incoming.through)} could get through.`;
    }
    return (
      <>
        <span>
          From <Flag code={first.country_code} decorative name={first.name} size={14} /> {first.name}
        </span>
        {others.length > 0 && ` and ${count(others.length)} other ${others.length === 1 ? 'country' : 'countries'}`}.{' '}
        {blocked}
      </>
    );
  };

  // How the country's weapons divide: what counts, and what waits for a target, a move or a buyer
  const renderSplit = () => (
    <M.Split aria-hidden>
      {built > 0 &&
        (
          [
            ['counts', ready.attack, 'Aimed at a country in range'],
            ['idle', ready.idleDamage, 'No target'],
            ['stranded', ready.strandedDamage, 'Out of range'],
            ['listed', ready.listedDamage, 'For sale'],
          ] as const
        )
          .filter(([, damage]) => damage > 0)
          .map(([part, damage, text]) => (
            <M.SplitPart
              $part={part}
              key={part}
              style={{flexGrow: damage}}
              title={`${text}: ${count(damage)} damage`}
            />
          ))}
    </M.Split>
  );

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
          {renderSplit()}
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
          <M.TotalNote>{renderDefense()}</M.TotalNote>
        </M.Total>
        <M.Total>
          <M.TotalLabel>
            <Crosshair size={13} /> Could reach you
          </M.TotalLabel>
          <M.TotalValue $alert={incoming.through > 0}>
            {count(incoming.damage)}
            <span>damage</span>
          </M.TotalValue>
          <M.TotalNote>{renderIncoming()}</M.TotalNote>
        </M.Total>
      </M.Totals>
      <M.ReadyNote $tone={note.tone} onPointerDownCapture={pickInput.onPointerDownCapture}>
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
