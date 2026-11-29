import {KeyboardEvent, useEffect, useRef, useState} from 'react';
import {Flag, Plus} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, label, NumberField} from '../common';
import Progress from '../components/Progress';

import * as S from './Styles';

const ORDER_TONES = {cancelled: 'neutral', completed: 'green', open: 'gold'} as const;

// What the tribe needs and how the count goes up. Supplies are handed in by members; everything that is built or
// trained is counted by the game as the tribe's workers finish it.
const GROUPS = [
  {id: 'supplies', text: 'Supplies members hand in'},
  {id: 'made', text: 'Counted as the tribe makes it'},
] as const;

// The tribe's shared goals, on the overview and on the tribe's own page. Starting one happens right here: the card
// carries its own button and opens the form in place, so no one has to know which other page holds it.
const Projects = ({act, busy, canPlay, state, tribe}: TribesPanelProps) => {
  const items = state.catalog.work_order_items ?? state.catalog.trade_items;
  const [item, setItem] = useState(items[0]);
  // Projects that arrive while the card is on screen are pointed out; the ones already there are not
  const [known] = useState(() => new Set(state.work_orders.map((order) => order.id)));
  const [open, setOpen] = useState(false);
  // A form left open when the tournament closes goes away with the chance to use it
  const creating = open && canPlay;
  const form = useRef<HTMLDivElement>(null);
  const handedIn = (entry: string) => state.catalog.trade_items.includes(entry);
  const opener = useRef<HTMLButtonElement>(null);
  const projects = [...state.work_orders].sort(
    (a, b) => Number(b.status === 'open') - Number(a.status === 'open') || b.id - a.id,
  );
  const openCount = projects.filter((order) => order.status === 'open').length;
  const returnFocus = useRef(false);

  // Opening the form brings all of it into view and starts the player in its first field; closing it puts the
  // keyboard back on the button that opened it
  useEffect(() => {
    if (creating) {
      form.current?.querySelector('input')?.focus({preventScroll: true});
      form.current?.scrollIntoView?.({behavior: 'smooth', block: 'nearest'});
    } else if (returnFocus.current) {
      returnFocus.current = false;
      opener.current?.focus();
    }
  }, [creating]);

  const handleClose = () => {
    returnFocus.current = true;
    setItem(items[0]);
    setOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') handleClose();
  };

  const renderEmpty = () => {
    if (canPlay)
      return (
        <S.Empty>
          <ItemIcon item="crates" size={44} />
          <div>
            <strong>No projects yet</strong>
            Name something your tribe needs and how much of it. Everyone sees the goal and can help reach it.
          </div>
          <S.Button onClick={() => setOpen(true)} ref={opener} type="button">
            <Plus size={16} /> Start a project
          </S.Button>
        </S.Empty>
      );
    let text = 'No projects were started in this tournament.';
    if (!tribe) text = 'A tribe’s projects are shown to its own members only.';
    if (state.tournament.status === 'upcoming') text = 'Projects can be started once the tournament begins.';
    return <S.Empty>{text}</S.Empty>;
  };

  return (
    <S.Card>
      <S.PanelTitle>
        <div>
          <S.Eyebrow>
            <Flag size={14} /> Rally the tribe
          </S.Eyebrow>
          <h2>Shared projects</h2>
        </div>
        <S.Actions>
          {!!projects.length && <S.Badge $tone="gold">{openCount} open</S.Badge>}
          {canPlay && !creating && !!projects.length && (
            <S.Button $secondary $size="small" onClick={() => setOpen(true)} ref={opener} type="button">
              <Plus size={14} /> New project
            </S.Button>
          )}
        </S.Actions>
      </S.PanelTitle>
      {!!projects.length && <S.Muted>See what the tribe needs and contribute supplies toward a common goal.</S.Muted>}
      {creating && (
        <S.ProjectForm aria-label="Start a project" onKeyDown={handleKeyDown} ref={form} role="group">
          <S.PanelTitle>
            <h3>Start a project</h3>
            <S.Button $size="small" $variant="ghost" onClick={handleClose} type="button">
              Cancel
            </S.Button>
          </S.PanelTitle>
          <ActionForm
            act={act}
            action="create_work_order"
            disabled={busy}
            onSuccess={handleClose}
            submit="Start project"
          >
            <S.Field>
              Project name
              <input maxLength={120} name="title" placeholder="Prepare our northern defenses" required />
            </S.Field>
            <S.InlineFields>
              <S.Field>
                What the tribe needs
                <S.IconControl>
                  <ItemIcon item={item} size={24} />
                  <select name="item" onChange={(event) => setItem(event.target.value)} required value={item}>
                    {GROUPS.map((group) => (
                      <optgroup key={group.id} label={group.text}>
                        {items
                          .filter((entry) => handedIn(entry) === (group.id === 'supplies'))
                          .map((entry) => (
                            <option key={entry} value={entry}>
                              {label(entry)}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </S.IconControl>
              </S.Field>
              <NumberField label="Amount needed" name="quantity" />
            </S.InlineFields>
            <S.Hint aria-live="polite">
              {handedIn(item)
                ? 'Members hand this in from their pack or the warehouse. It is set aside for the project and goes to the warehouse once the goal is met.'
                : 'Nothing to hand in: the count goes up by itself each time your tribe finishes making this.'}
            </S.Hint>
            <S.Field>
              Note for your team (optional)
              <textarea maxLength={500} name="description" placeholder="Tell your team why this matters." />
            </S.Field>
          </ActionForm>
        </S.ProjectForm>
      )}
      {!projects.length && !creating && renderEmpty()}
      {projects.map((order) => (
        <S.Project $closed={order.status !== 'open'} $fresh={!known.has(order.id)} key={order.id}>
          <S.PanelTitle>
            <h3>{order.title}</h3>
            <S.Badge $tone={ORDER_TONES[order.status]}>{label(order.status)}</S.Badge>
          </S.PanelTitle>
          {order.description && <S.Muted>{order.description}</S.Muted>}
          <S.ProjectGoal>
            <S.RowMain>
              <ItemIcon item={order.item} size={30} />
              <span>{label(order.item)}</span>
            </S.RowMain>
            <strong>
              {count(order.contributed)} / {count(order.quantity)}
            </strong>
          </S.ProjectGoal>
          <Progress
            color={order.status === 'completed' ? '#4f9a6d' : '#e6aa3c'}
            label={`${order.title} progress`}
            max={order.quantity}
            thick
            value={order.contributed}
          />
          {order.status === 'open' && !handedIn(order.item) && (
            <S.Hint style={{marginTop: 8}}>Tracked automatically as tribe production completes.</S.Hint>
          )}
          {order.status === 'open' && handedIn(order.item) && (
            <ActionForm
              act={act}
              action="contribute_work_order"
              disabled={busy || !canPlay}
              fixed={{work_order_id: order.id}}
              submit="Contribute supplies"
            >
              <S.InlineFields>
                <NumberField label="Quantity" max={Math.max(1, order.quantity - order.contributed)} name="quantity" />
                <AccountField initial="personal" label="Contribute from" mode="goods" name="source" />
              </S.InlineFields>
            </ActionForm>
          )}
          {order.status === 'open' && (
            <S.Button
              $size="small"
              $variant="danger"
              disabled={busy || !canPlay}
              onClick={() => act('cancel_work_order', {work_order_id: order.id})}
              style={{marginTop: 12}}
            >
              Cancel project & release supplies
            </S.Button>
          )}
        </S.Project>
      ))}
    </S.Card>
  );
};

export default Projects;
