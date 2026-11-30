import {useEffect, useRef, useState} from 'react';
import {Pickaxe} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, itemKind, label, ownedPlots} from '../common';
import EmptyState from '../components/EmptyState';
import {clearRequestedItem, requestedItem} from '../itemRequest';
import {clearRequestedPlot, requestedPlot, requestPlot} from '../plotRequest';

import TeammateQueues from './Queue/Teammates';
import {useBook} from './book';
import BuildOrder from './BuildOrder';
import Facilities from './Facilities';
import {Step} from './opening';
import {WorkerQueue} from './Queue';
import {gatherRate, hasTool, TOOL_GOODS, toolFor, upgradeStatus} from './rules';
import * as S from './Styles';
import {a, sentence} from './words';
import Workshop from './Workshop';

export {WorkerQueue};

const HOURS = [1, 2, 4, 8, 12];
// Where a pinned card rests: just under the section tabs, which stay at the top of the window
const PINNED_TOP = 76;

const Gather = ({
  act,
  busy,
  canPlay,
  onOpen,
  onUpgrade,
  state,
  tribe,
}: TribesPanelProps & {onOpen: (item: string) => void; onUpgrade: (plotId: number) => void}) => {
  const owned = ownedPlots(state, tribe);
  const [hours, setHours] = useState(4);
  // The world map can send the player here to gather on the plot they were looking at
  const [plotId, setPlotId] = useState<number | undefined>(() => requestedPlot('gather') ?? owned[0]?.id);
  const plot = owned.find((entry) => entry.id === plotId) ?? owned[0];
  const resource = plot ? state.catalog.land[plot.terrain]?.resource : undefined;
  const tool = resource ? toolFor(resource) : null;
  // Only said when the recipe exists in this tournament and the tribe would actually gain from it
  const missingTool = tool && state.catalog.recipes[tool] && !hasTool(state, tribe, tool) ? tool : null;
  // The plot's own upgrade is offered the same way, while the plot does not have it
  const upgrade = plot && canPlay ? upgradeStatus(state, tribe, plot) : null;
  return (
    <S.Card id="gather">
      <S.Eyebrow>
        <Pickaxe size={14} /> On your tribe’s land
      </S.Eyebrow>
      <h2>Gather resources</h2>
      <S.Muted>
        Choose one of your tribe’s plots and how long to gather there. Resources arrive a little at a time; the right
        tool, an upgrade on the plot and experience all speed it up.
      </S.Muted>
      {!owned.length && (
        <EmptyState scene="land" title="No land to work yet">
          Work is queued on land your tribe owns. Starting plots arrive when the tournament opens; settlements must
          finish before new plots can be used.
        </EmptyState>
      )}
      <ActionForm
        act={act}
        action="queue"
        disabled={busy || !canPlay || !owned.length}
        fixed={{kind: 'gather'}}
        icon={<Pickaxe size={16} />}
        resetOnSuccess={false}
        submit="Queue gathering"
      >
        {!!owned.length && (
          <S.FieldGroup aria-label="Location" role="radiogroup">
            Location
            <S.Choices $min={140} style={{maxHeight: 276, overflowY: 'auto', padding: 3}}>
              {owned.map((entry) => {
                const item = state.catalog.land[entry.terrain]?.resource ?? '';
                return (
                  <S.Choice $block key={entry.id}>
                    <input
                      checked={entry.id === plot?.id}
                      name="plot_id"
                      onChange={() => setPlotId(entry.id)}
                      required
                      type="radio"
                      value={entry.id}
                    />
                    <S.ChoiceBody>
                      <ItemIcon item={item} size={30} />
                      <span>
                        {label(item)}
                        <small>
                          {entry.x + 1}, {entry.y + 1} · {gatherRate(state, tribe, entry)}/h
                        </small>
                      </span>
                    </S.ChoiceBody>
                  </S.Choice>
                );
              })}
            </S.Choices>
          </S.FieldGroup>
        )}
        <S.InlineFields>
          <S.FieldGroup aria-label="Gather for" role="radiogroup">
            Gather for
            <S.Segmented>
              {HOURS.map((option) => (
                <S.Segment key={option}>
                  <input
                    checked={option === hours}
                    name="hours"
                    onChange={() => setHours(option)}
                    type="radio"
                    value={option}
                  />
                  <span>{option}h</span>
                </S.Segment>
              ))}
            </S.Segmented>
          </S.FieldGroup>
          <AccountField label="Deposit output into" mode="goods" name="destination" />
        </S.InlineFields>
        {plot && resource && (
          <S.Estimate>
            <ItemIcon item={resource} size={26} />
            <span>
              About <strong>{count(gatherRate(state, tribe, plot) * hours)}</strong> {label(resource).toLowerCase()}{' '}
              over {hours} hour{hours > 1 ? 's' : ''}, arriving a little at a time.
            </span>
          </S.Estimate>
        )}
      </ActionForm>
      {missingTool && (
        <S.Hint style={{marginTop: 10}}>
          Your tribe has no {label(missingTool).toLowerCase()} yet. One in the warehouse adds +5{' '}
          {TOOL_GOODS[missingTool]} an hour for every member.{' '}
          <S.TextButton onClick={() => onOpen(missingTool)} type="button">
            See the recipe
          </S.TextButton>
        </S.Hint>
      )}
      {plot && resource && upgrade?.state === 'none' && (
        <S.Hint style={{marginTop: missingTool ? 6 : 10}}>
          This plot has no {label(upgrade.item).toLowerCase()} yet. {sentence(a(label(upgrade.item).toLowerCase()))}{' '}
          adds +10 {label(resource).toLowerCase()} an hour here for every member.{' '}
          <S.TextButton onClick={() => onUpgrade(plot.id)} type="button">
            Upgrade this plot
          </S.TextButton>
        </S.Hint>
      )}
    </S.Card>
  );
};

// Brings a part of the section into view
const reveal = (id: string, block: ScrollLogicalPosition = 'start') =>
  document.getElementById(id)?.scrollIntoView?.({behavior: 'smooth', block});

const Workers = (props: TribesPanelProps) => {
  const {go, state, tribe} = props;
  const [book, setBook] = useBook(state.viewer?.id, state.tournament.id);
  // The facility whose building form is open, if any
  const [facility, setFacility] = useState<string | null>(null);
  // The overview can send the player here to build or make one thing
  const [wanted] = useState(requestedItem);
  const aside = useRef<HTMLDivElement>(null);

  // The player's own work stays in view beside the long recipe book. A queue taller than the window is pinned by
  // its foot instead of its head, so scrolling down still reaches its last job.
  useEffect(() => {
    const element = aside.current;
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const pin = () => {
      const top = Math.min(PINNED_TOP, window.innerHeight - element.offsetHeight - 16);
      element.style.setProperty('--pinned-top', `${top}px`);
    };
    const observer = new ResizeObserver(pin);
    observer.observe(element);
    window.addEventListener('resize', pin);
    pin();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', pin);
    };
  }, []);

  useEffect(() => {
    if (requestedPlot('gather') === null) return undefined;
    // The section first settles at its own top; the gathering form is brought into view after that
    const timer = window.setTimeout(() => {
      clearRequestedPlot();
      reveal('gather', 'nearest');
    }, 80);
    return () => window.clearTimeout(timer);
  }, []);

  // Opens the recipe book at a recipe, on whichever page it is listed. A facility is not in the book: it is built
  // from the tribe's facilities, so that form opens instead.
  const handleOpen = (item: string) => {
    if (state.catalog.buildings[item]) {
      setFacility(item);
      reveal('facilities');
      return;
    }
    const page = itemKind(state.catalog, item);
    setBook({items: {...book.items, [page]: item}, page});
  };

  // From elsewhere on the page the book is also brought into view
  const handleReveal = (item: string) => {
    handleOpen(item);
    if (!state.catalog.buildings[item]) reveal('recipes');
  };

  // A step of the build order opens what it is about: a facility's form, a recipe, or another section
  const handleStep = (step: Step) => {
    if (step.action.item) handleReveal(step.action.item);
    else if (step.action.section) go?.(step.action.section);
  };

  // A plot is upgraded where the land is: the world map opens on the plot with the upgrade ready to order
  const handleUpgrade = (plotId: number) => {
    requestPlot(plotId, 'upgrade');
    go?.('world');
  };

  const latestReveal = useRef(handleReveal);
  latestReveal.current = handleReveal;

  useEffect(() => {
    if (!wanted) return undefined;
    // The section first settles at its own top; what was asked for is opened and brought into view after that
    const timer = window.setTimeout(() => {
      clearRequestedItem();
      latestReveal.current(wanted);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [wanted]);

  return (
    <S.Stack>
      <BuildOrder {...props} onStep={handleStep} />
      <Facilities {...props} onOpen={setFacility} open={facility} />
      <S.Grid>
        <S.Stack>
          <Gather {...props} onOpen={handleReveal} onUpgrade={handleUpgrade} />
          <Workshop {...props} book={book} onBook={setBook} onOpen={handleOpen} />
        </S.Stack>
        <S.Aside ref={aside}>
          <WorkerQueue {...props} />
        </S.Aside>
      </S.Grid>
      <TeammateQueues state={state} tribe={tribe} />
    </S.Stack>
  );
};

export default Workers;
