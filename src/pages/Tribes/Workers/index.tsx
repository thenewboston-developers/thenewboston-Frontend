import {useState} from 'react';
import {Pickaxe} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {
  AccountField,
  ActionForm,
  count,
  duration,
  itemKind,
  label,
  ownedPlots,
  plotName,
  plural,
  time,
} from '../common';

import {useBook} from './book';
import Infrastructure from './Infrastructure';
import {WorkerQueue} from './Queue';
import {gatherRate, hasTool, TOOL_GOODS, toolFor} from './rules';
import * as S from './Styles';
import Workshop from './Workshop';

export {WorkerQueue};

const HOURS = [1, 2, 4, 8, 12];

const Gather = ({act, busy, canPlay, onOpen, state, tribe}: TribesPanelProps & {onOpen: (item: string) => void}) => {
  const owned = ownedPlots(state, tribe);
  const [hours, setHours] = useState(4);
  const [plotId, setPlotId] = useState<number | undefined>(owned[0]?.id);
  const plot = owned.find((entry) => entry.id === plotId) ?? owned[0];
  const resource = plot ? state.catalog.land[plot.terrain]?.resource : undefined;
  const tool = resource ? toolFor(resource) : null;
  // Only said when the recipe exists in this tournament and the tribe would actually gain from it
  const missingTool = tool && state.catalog.recipes[tool] && !hasTool(state, tribe, tool) ? tool : null;
  return (
    <S.Card>
      <S.Eyebrow>
        <Pickaxe size={14} /> Put your worker to work
      </S.Eyebrow>
      <h2>Gather resources</h2>
      <S.Muted>
        Choose a tribal plot and an assignment length. Resources arrive progressively; tools, facilities, and experience
        improve production.
      </S.Muted>
      {!owned.length && <S.Empty>Your tribe has no land to work yet.</S.Empty>}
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
    </S.Card>
  );
};

const Workers = (props: TribesPanelProps) => {
  const {state} = props;
  const [book, setBook] = useBook(state.viewer?.id, state.tournament.id);

  // Opens the recipe book at a recipe, on whichever page it is listed
  const handleOpen = (item: string) => {
    const page = itemKind(state.catalog, item);
    setBook({items: {...book.items, [page]: item}, page});
  };

  // From elsewhere on the page the book is also brought into view
  const handleReveal = (item: string) => {
    handleOpen(item);
    document.getElementById('workshop')?.scrollIntoView?.({behavior: 'smooth', block: 'start'});
  };

  return (
    <S.Grid>
      <S.Stack>
        <Gather {...props} onOpen={handleReveal} />
        <Workshop {...props} book={book} onBook={setBook} onOpen={handleOpen} />
      </S.Stack>
      <S.Stack>
        <WorkerQueue {...props} />
        <Infrastructure {...props} />
      </S.Stack>
    </S.Grid>
  );
};

export default Workers;
