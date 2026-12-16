import {useEffect, useRef} from 'react';
import {ArrowRight, Flame, Hammer, Info, LoaderCircle, Undo2, Users} from 'lucide-react';

import {Tribe, TribesInventory, TribesMember, TribesRemoval, TribesRemovalWork, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, label, plural, storesOf} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';
import {jobIcon, jobTitle, KIND_WORDS} from '../Workers/model';

import {goodsList, removalEffects, removalTotals, workFate, workOutcome} from './removal';
import * as S from './Styles';

interface RemovalDialogProps {
  busy: boolean;
  // What the server said the removal changes. Null when it could not be asked.
  check: TribesRemoval | null;
  country: Tribe;
  member: TribesMember;
  onClose: () => void;
  onConfirm: () => void;
  state: TribesState;
}

// Put to a leader before a citizen is removed: the work that stops, what comes back to the country, what is lost for
// good and what else changes. Nothing happens until the leader confirms.
const RemovalDialog = ({busy, check, country, member, onClose, onConfirm, state}: RemovalDialogProps) => {
  const keepButton = useRef<HTMLButtonElement>(null);
  const name = member.username;

  // The safe answer has the keyboard focus, so Enter never removes anyone by accident
  useEffect(() => {
    keepButton.current?.focus();
  }, []);

  const handleClose = () => {
    if (!busy) onClose();
  };

  const renderEffects = () => (
    <section>
      <S.RemovalHeading>
        <Users aria-hidden size={14} />
        Also changes for {country.name}
      </S.RemovalHeading>
      <S.RemovalEffects>
        {removalEffects(state, country).map((effect) => (
          <div key={effect.label}>
            <dt>{effect.label}</dt>
            <dd>
              <span>{effect.before}</span>
              <ArrowRight aria-label="becomes" role="img" size={13} />
              <strong>{effect.after}</strong>
            </dd>
          </div>
        ))}
      </S.RemovalEffects>
    </section>
  );

  const renderGoods = (goods: TribesInventory, tnb = 0) => (
    <S.RemovalGoods>
      {goodsList(state.catalog, goods).map(({amount, item}) => (
        <li key={item}>
          <ItemIcon item={item} size={22} />
          <strong>{count(amount)}</strong> {label(item)}
        </li>
      ))}
      {tnb > 0 && (
        <li>
          <ItemIcon item="tnb" size={22} />
          <strong>{count(tnb)}</strong> TNB
        </li>
      )}
    </S.RemovalGoods>
  );

  const renderJob = (job: TribesRemovalWork) => {
    const fate = workFate(job);
    return (
      <S.RemovalJob key={job.id}>
        <ItemIcon item={jobIcon(state, job)} size={30} />
        <div>
          <strong>
            {jobTitle(state, job)}
            <S.RemovalKind>{KIND_WORDS[job.kind].todo}</S.RemovalKind>
          </strong>
          <small>{workOutcome(state, job)}</small>
        </div>
        {fate && <S.RemovalFate $tone={fate.tone}>{fate.text}</S.RemovalFate>}
      </S.RemovalJob>
    );
  };

  const renderLedger = (removal: TribesRemoval) => {
    const totals = removalTotals(removal);
    return (
      <S.RemovalLedgers>
        <S.RemovalLedger $tone="green">
          <S.RemovalHeading $tone="green">
            <Undo2 aria-hidden size={14} />
            Returns to {country.name}
          </S.RemovalHeading>
          {totals.returned > 0 ? (
            <>
              {renderGoods(removal.returned, removal.returned_tnb)}
              <p>
                Unused materials go back to the {storesOf(state.catalog, Object.keys(removal.returned))}
                {removal.returned_tnb > 0 ? ', and the TNB set aside for land goes back to the treasury.' : '.'}
              </p>
            </>
          ) : (
            <p>Nothing. None of that work was holding country materials or TNB.</p>
          )}
        </S.RemovalLedger>
        <S.RemovalLedger $tone="ember">
          <S.RemovalHeading $tone="ember">
            <Flame aria-hidden size={14} />
            Lost for good
          </S.RemovalHeading>
          {totals.lost > 0 ? (
            <>
              {renderGoods(removal.lost)}
              <p>
                Materials from {name}’s own pack that were set aside for that work. Nobody gets them back, not even{' '}
                {name}.
              </p>
            </>
          ) : (
            <p>Nothing. None of that work was using materials from {name}’s own pack.</p>
          )}
        </S.RemovalLedger>
      </S.RemovalLedgers>
    );
  };

  const renderRules = () => (
    <S.RemovalRules>
      <Info aria-hidden size={16} />
      <div>
        <strong>The exact amounts could not be worked out right now.</strong> These are the rules. All of {name}’s
        unfinished work stops. Unused materials that came from the warehouse or the food store, and TNB set aside for
        land, return to {country.name}. Materials from {name}’s own pack that were set aside for that work are lost for
        good.
      </div>
    </S.RemovalRules>
  );

  const renderWork = (removal: TribesRemoval) => (
    <section>
      <S.RemovalHeading>
        <Hammer aria-hidden size={14} />
        {removal.work.length
          ? `${plural(removal.work.length, 'job')} that ${removal.work.length === 1 ? 'stops' : 'stop'}`
          : 'Work that stops'}
      </S.RemovalHeading>
      {removal.work.length ? (
        <S.RemovalWork>{removal.work.map(renderJob)}</S.RemovalWork>
      ) : (
        <S.RemovalEmpty>
          {name} has no unfinished work, so nothing is returned to {country.name} and nothing is lost.
        </S.RemovalEmpty>
      )}
    </section>
  );

  return (
    <S.RemovalModal close={handleClose} disableOverlayClick={busy} header={`Remove ${name}?`}>
      <S.RemovalBody>
        <S.RemovalLead>
          <PlayerAvatar avatar={member.avatar} name={name} size={40} />
          <p>
            <strong>{name}</strong> stops being a citizen of {country.name} right away. To come back, {name} must apply
            again and pay the joining fee from their wallet on approval.
          </p>
        </S.RemovalLead>
        {check ? (
          <>
            {renderWork(check)}
            {check.work.length > 0 && renderLedger(check)}
          </>
        ) : (
          renderRules()
        )}
        {renderEffects()}
        <S.RemovalNote>
          {name} keeps their wallet, pack and own market listings, and can no longer use the warehouse, food store,
          treasury or chat. Everything {name} already finished stays with {country.name}.
        </S.RemovalNote>
      </S.RemovalBody>
      <S.RemovalFooter>
        <S.Button $secondary disabled={busy} onClick={handleClose} ref={keepButton} type="button">
          Keep {name}
        </S.Button>
        <S.RemovalConfirm disabled={busy} onClick={onConfirm} type="button">
          {busy && (
            <S.RemovalSpinner aria-hidden>
              <LoaderCircle size={16} />
            </S.RemovalSpinner>
          )}
          Remove {name}
        </S.RemovalConfirm>
      </S.RemovalFooter>
    </S.RemovalModal>
  );
};

export default RemovalDialog;
