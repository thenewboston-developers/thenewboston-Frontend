import {useState} from 'react';
import {BookOpen, Check, Clock, Lock} from 'lucide-react';

import {TribesAccount, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, count, duration, label} from '../common';
import * as S from '../Styles';
import {clock} from '../Workers/model';
import {schedule} from '../World/Build';

import {knowsRecipe, researchLevel} from './model';

const Research = ({act, busy, canPlay, go, now, state, tribe}: TribesPanelProps) => {
  const [era, setEra] = useState(1);
  const [source, setSource] = useState<TribesAccount>('tribe');
  const {catalog} = state;
  const research = tribe?.research;
  if (!research) return null;
  const {job, next_upgrade: nextUpgrade, school} = research;
  const stock = (source === 'tribe' ? tribe?.inventory : state.viewer?.inventory) ?? {};
  const items = Object.keys(catalog.recipes).filter((item) => catalog.recipes[item].research_level === era);
  const missing = (inputs: Record<string, number>) =>
    Object.entries(inputs)
      .filter(([item, amount]) => (stock[item] ?? 0) < amount)
      .map(([item]) => label(item));
  const upgradePrerequisites = Object.keys(nextUpgrade?.inputs ?? {}).filter(
    (item) => catalog.recipes[item] && !knowsRecipe(catalog, tribe, item),
  );
  const upgradeTiming = nextUpgrade ? schedule(state, now, nextUpgrade.seconds).problem : null;
  const queueResearch = (item: string) => act('queue_job', {item, kind: 'research', source});
  const upgrade = () =>
    school && act('queue_job', {building_id: school.id, kind: 'upgrade', plot_id: school.plot_id, source});
  const renderCost = (inputs: Record<string, number>) =>
    Object.entries(inputs)
      .map(([item, amount]) => `${count(amount)} ${label(item).toLowerCase()}`)
      .join(' + ');

  return (
    <S.Card aria-label="Country research">
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <BookOpen size={14} /> Country research
          </S.Eyebrow>
          <h2>{school ? researchLevel(school.level, catalog) : 'Build a school'}</h2>
        </div>
        {go && (
          <S.Button
            $secondary
            onClick={() => go(school ? `world?plot=${school.plot_id}&place=school` : 'world?build=crafting')}
            type="button"
          >
            {school ? 'Open school' : 'Build school'}
          </S.Button>
        )}
      </S.PanelTitle>
      <S.Hint>
        Any citizen can choose the next discovery. One research runs at a time for the country, using one prototype’s
        ingredients. Finished research is public and unlocks the recipe for everyone for this tournament.
      </S.Hint>
      {!school && (
        <S.Hint>
          A permanent school is needed before research can begin. It grows through three school levels and three
          university levels.
        </S.Hint>
      )}
      {school?.status === 'constructing' && <S.Hint role="status">The school is being built.</S.Hint>}
      {job && (
        <S.Card aria-label="Research in progress">
          <strong>
            <Clock size={15} /> Researching {label(job.item)}
          </strong>
          <S.Hint>
            Ready {clock(Date.parse(job.end_at), now)}. The country can research another recipe once this finishes.
          </S.Hint>
          {canPlay && job.user_id === state.viewer?.id && (
            <S.Button $secondary disabled={busy} onClick={() => act('cancel_job', {job_id: job.id})} type="button">
              Cancel research
            </S.Button>
          )}
        </S.Card>
      )}
      <AccountField
        label="Prototype and upgrade materials from"
        mode="goods"
        name="research-source"
        onChange={setSource}
        value={source}
      />
      {nextUpgrade && school && (
        <S.Card aria-label="School upgrade">
          <h3>Upgrade to {researchLevel(nextUpgrade.level, catalog)}</h3>
          <S.Hint>
            {renderCost(nextUpgrade.inputs)} · {duration(nextUpgrade.seconds)}
          </S.Hint>
          {missing(nextUpgrade.inputs).length > 0 && (
            <S.Hint>Short of {missing(nextUpgrade.inputs).join(', ')}.</S.Hint>
          )}
          {upgradePrerequisites.length > 0 && (
            <S.Hint>First research upgrade ingredients: {upgradePrerequisites.map(label).join(', ')}.</S.Hint>
          )}
          {upgradeTiming && <S.Hint>This upgrade does not fit in your work queue before the tournament ends.</S.Hint>}
          <S.Button
            disabled={
              !canPlay ||
              busy ||
              !!job ||
              school.status !== 'ready' ||
              missing(nextUpgrade.inputs).length > 0 ||
              upgradePrerequisites.length > 0 ||
              !!upgradeTiming
            }
            onClick={upgrade}
            type="button"
          >
            Upgrade to {researchLevel(nextUpgrade.level, catalog)}
          </S.Button>
          {school.status === 'upgrading' && <S.Hint role="status">School upgrade in progress.</S.Hint>}
        </S.Card>
      )}
      <S.Field>
        Research era
        <select onChange={(event) => setEra(Number(event.target.value))} value={era}>
          {[1, 2, 3, 4, 5, 6].map((level) => (
            <option key={level} value={level}>
              {researchLevel(level, catalog)}
            </option>
          ))}
        </select>
      </S.Field>
      <S.Cards $min={250}>
        {items.map((item) => {
          const recipe = catalog.recipes[item];
          const known = knowsRecipe(catalog, tribe, item);
          const requirements = research.requirements[item];
          const prerequisites = requirements?.missing_prerequisites ?? [];
          const available = research.available.includes(item);
          const short = missing(recipe.inputs);
          const seconds = catalog.balance?.research_seconds?.[era - 1] ?? [1, 2, 4, 6, 8, 12][era - 1] * 3600;
          const timing = schedule(state, now, seconds).problem;
          return (
            <S.Card aria-label={`Research ${label(item)}`} key={item}>
              <S.Row>
                <ItemIcon item={item} size={30} />
                <strong>{label(item)}</strong>
                {known && <Check aria-label="Researched" size={18} />}
              </S.Row>
              <S.Hint>
                Research at {researchLevel(era, catalog)} · {duration(seconds)}
              </S.Hint>
              <S.Hint>Prototype: {renderCost(recipe.inputs)}</S.Hint>
              {!known && prerequisites.length > 0 && (
                <S.Hint>
                  <Lock size={13} /> First research: {prerequisites.map(label).join(', ')}.
                </S.Hint>
              )}
              {!known && (!school || school.level < era) && <S.Hint>Requires {researchLevel(era, catalog)}.</S.Hint>}
              {!known && timing && (
                <S.Hint>This research does not fit in your work queue before the tournament ends.</S.Hint>
              )}
              {!known && short.length > 0 && <S.Hint>Short of {short.join(', ')}.</S.Hint>}
              {known ? (
                <S.Badge $tone="green">Known by your country</S.Badge>
              ) : (
                <S.Button
                  disabled={
                    !canPlay ||
                    busy ||
                    !!job ||
                    !available ||
                    !school ||
                    school.status === 'constructing' ||
                    short.length > 0 ||
                    !!timing
                  }
                  onClick={() => queueResearch(item)}
                  type="button"
                >
                  Research {label(item)}
                </S.Button>
              )}
            </S.Card>
          );
        })}
      </S.Cards>
    </S.Card>
  );
};

export default Research;
