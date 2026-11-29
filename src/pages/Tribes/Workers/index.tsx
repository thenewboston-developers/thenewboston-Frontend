import {useEffect, useState} from 'react';
import {Pickaxe} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, itemKind, label, ownedPlots} from '../common';
import EmptyState from '../components/EmptyState';

import {useBook} from './book';
import Facilities from './Facilities';
import Land from './Land';
import {WorkerQueue} from './Queue';
import {gatherRate, hasTool, TOOL_GOODS, toolFor, upgradeStatus} from './rules';
import {clearRequestedSite, requestedSite, Site} from './site';
import * as S from './Styles';
import {a, sentence} from './words';
import Workshop from './Workshop';

export {WorkerQueue};

const HOURS = [1, 2, 4, 8, 12];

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
  const [plotId, setPlotId] = useState<number | undefined>(owned[0]?.id);
  const plot = owned.find((entry) => entry.id === plotId) ?? owned[0];
  const resource = plot ? state.catalog.land[plot.terrain]?.resource : undefined;
  const tool = resource ? toolFor(resource) : null;
  // Only said when the recipe exists in this tournament and the tribe would actually gain from it
  const missingTool = tool && state.catalog.recipes[tool] && !hasTool(state, tribe, tool) ? tool : null;
  // The plot's own upgrade is offered the same way, while the plot does not have it
  const upgrade = plot && canPlay ? upgradeStatus(state, tribe, plot) : null;
  return (
    <S.Card>
      <S.Eyebrow>
        <Pickaxe size={14} /> Put your worker to work
      </S.Eyebrow>
      <h2>Gather resources</h2>
      <S.Muted>
        Choose one of your tribe’s plots and an assignment length. Resources arrive a little at a time; the right tool,
        an upgrade on the plot and experience all speed it up.
      </S.Muted>
      {!owned.length && (
        <EmptyState scene="land" title="No land to work yet">
          Work is queued on land your tribe owns. Buy a plot from the world map to get started.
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
          <S.FieldGroup aria-label="Assignment length" role="radiogroup">
            Assignment length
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

const siteId = (site: Site) => ('facility' in site ? 'facilities' : `land-${site.plotId}`);

const Workers = (props: TribesPanelProps) => {
  const {state} = props;
  const [book, setBook] = useBook(state.viewer?.id, state.tournament.id);
  // The building form that is open, if any. Another section can ask for one before sending the player here.
  const [site, setSite] = useState<Site | null>(requestedSite);

  useEffect(() => {
    const asked = requestedSite();
    if (!asked) return undefined;
    // The section first settles at its own top; the form is brought into view after that
    const timer = window.setTimeout(() => {
      clearRequestedSite();
      reveal(siteId(asked), 'center');
    }, 80);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSite = (next: Site) => {
    setSite(next);
    reveal(siteId(next), 'facility' in next ? 'start' : 'center');
  };

  // Opens the recipe book at a recipe, on whichever page it is listed. A facility is not in the book: it is built
  // from the tribe's facilities, so that form opens instead.
  const handleOpen = (item: string) => {
    if (state.catalog.buildings[item]) {
      handleSite({facility: item});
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

  return (
    <S.Stack>
      <Facilities
        {...props}
        onOpen={(item) => setSite(item ? {facility: item} : null)}
        open={site && 'facility' in site ? site.facility : null}
      />
      <S.Grid>
        <S.Stack>
          <Gather {...props} onOpen={handleReveal} onUpgrade={(plotId) => handleSite({plotId})} />
          <Workshop {...props} book={book} onBook={setBook} onOpen={handleOpen} />
        </S.Stack>
        <S.Stack>
          <WorkerQueue {...props} />
          <Land
            {...props}
            onOpen={(plotId) => setSite(plotId === null ? null : {plotId})}
            open={site && 'plotId' in site ? site.plotId : null}
          />
        </S.Stack>
      </S.Grid>
    </S.Stack>
  );
};

export default Workers;
