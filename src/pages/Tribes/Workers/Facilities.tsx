import {Check, Clock, Landmark, X} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {label, memberName, plotName, time} from '../common';

import Build from './Build';
import {facilityItems, facilitySite, facilityStatus, Structure} from './rules';
import * as S from './Styles';
import {a, list} from './words';

// The buildings a tribe has one of. They are shown before anything else in the section because they decide which
// recipes can be made at all, and each one is built from here, where it can be seen whether the tribe has it.
const Facilities = ({
  onOpen,
  open,
  ...props
}: TribesPanelProps & {onOpen: (item: string | null) => void; open: string | null}) => {
  const {canPlay, state, tribe} = props;
  const {catalog} = state;
  const items = facilityItems(catalog);
  if (!tribe || !items.length) return null;
  const facilities = items.map((item) => facilityStatus(state, tribe, item));
  const built = facilities.filter((facility) => facility.state === 'built').length;
  // A facility can be built while the tribe has none, production is open and the game has a recipe for it
  const buildable = (facility: Structure) => facility.state === 'none' && canPlay && !!catalog.recipes[facility.item];
  const chosen = facilities.find((facility) => facility.item === open && buildable(facility));
  const site = chosen ? facilitySite(state, tribe, chosen.item) : undefined;

  const renderWhere = ({job, plot, state: stage}: Structure) => {
    if (stage === 'built') return plot ? `Stands on ${plotName(plot)}` : 'Built';
    if (stage === 'none' || !job) return 'Your tribe does not have one yet';
    const mine = job.user_id === state.viewer?.id;
    const who = mine ? 'You' : memberName(state, job.user_id);
    let doing = mine ? 'have it queued' : 'has it queued';
    if (job.status === 'working') doing = mine ? 'are building it' : 'is building it';
    return `${who} ${doing} · ready around ${time(job.end_at)}`;
  };

  return (
    <S.Card id="facilities">
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <Landmark size={14} /> Shared by the whole tribe
          </S.Eyebrow>
          <h2>Tribe facilities</h2>
        </div>
        <S.Badge $tone={built === items.length ? 'green' : 'neutral'}>
          {built} of {items.length} built
        </S.Badge>
      </S.PanelTitle>
      <S.Muted>
        Your tribe needs only one of each. It serves every member, wherever it stands, and a second one would add
        nothing.
      </S.Muted>
      <S.Facilities>
        {facilities.map((facility) => {
          const {item, state: stage} = facility;
          const name = label(item).toLowerCase();
          const made = Object.keys(catalog.recipes)
            .filter((recipe) => catalog.recipes[recipe].facility === item)
            .map((recipe) => label(recipe).toLowerCase());
          const opened = open === item && buildable(facility);
          return (
            <S.Facility $stage={stage} data-facility={item} key={item}>
              <S.FacilityArt $stage={stage}>
                <ItemIcon item={item} size={40} />
              </S.FacilityArt>
              <S.FacilityBody>
                <S.FacilityName>
                  <strong>{label(item)}</strong>
                  {stage === 'built' && (
                    <S.Badge $tone="green">
                      <Check size={11} strokeWidth={3} /> Built
                    </S.Badge>
                  )}
                  {stage === 'rising' && (
                    <S.Badge $tone="gold">
                      <Clock size={11} strokeWidth={2.6} /> On its way
                    </S.Badge>
                  )}
                  {stage === 'none' && (
                    <S.Badge $tone="neutral">
                      <X size={11} strokeWidth={3} /> Not built
                    </S.Badge>
                  )}
                </S.FacilityName>
                {!!made.length && (
                  <p>
                    {stage === 'built' ? 'Every member can make:' : 'Needed to make:'} {list(made, 'and')}.
                  </p>
                )}
                <small>{renderWhere(facility)}</small>
              </S.FacilityBody>
              {buildable(facility) && (
                <S.Button
                  $secondary={opened}
                  $size="small"
                  aria-expanded={opened}
                  onClick={() => onOpen(opened ? null : item)}
                  type="button"
                >
                  {opened ? 'Close' : `Build ${a(name)}`}
                </S.Button>
              )}
            </S.Facility>
          );
        })}
      </S.Facilities>
      {chosen && site && (
        <S.BuildPanel key={chosen.item}>
          <h3>Build {a(label(chosen.item).toLowerCase())}</h3>
          <Build
            {...props}
            item={chosen.item}
            note={
              <>
                It will stand on {site.price === 0 ? 'your home plot' : plotName(site)}. Where it stands makes no
                difference: once it is up, every member can use it.
              </>
            }
            onDone={() => onOpen(null)}
            plot={site}
            submit={`Build the ${label(chosen.item).toLowerCase()}`}
          />
        </S.BuildPanel>
      )}
    </S.Card>
  );
};

export default Facilities;
