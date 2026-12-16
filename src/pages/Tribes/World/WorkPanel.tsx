// The work a player does beside the map, in a panel over the World page: their queue, what the whole country is
// building, and the forms that gather and craft. A player who is short of timber, or whose queue is full, sees to it
// here and is back where they were on the map the moment the panel closes, with the plot, the view and the building
// they had open untouched.

import {useId, useState} from 'react';
import {X} from 'lucide-react';

import {TribesPanelProps} from 'types/tribes';

import {count} from '../common';
import Dialog from '../Market/WeaponPurchase/Dialog';
import Construction from '../Workers/Construction';
import Craft from '../Workers/Craft';
import Gather from '../Workers/Gather';
import {constructionJobs, workQueue} from '../Workers/model';
import Queue from '../Workers/Queue';

import * as W from './Styles';

export type WorkTab = 'construction' | 'craft' | 'gather' | 'queue';

// What the panel opens on, and the material a form starts with
export interface WorkAsk {
  item?: string;
  tab: WorkTab;
}

// What a link to the Work page asks for, or null for a link to anywhere else: `work`, `work?gather=timber` or
// `work?craft=lumber`
export const workAsk = (section: string): WorkAsk | null => {
  const [page, query = ''] = section.split('?');
  if (page !== 'work') return null;
  const params = new URLSearchParams(query);
  const tab = (['gather', 'craft'] as const).find((kind) => params.has(kind));
  return tab ? {item: params.get(tab) ?? undefined, tab} : {tab: 'queue'};
};

const WorkPanel = ({ask, onClose, ...props}: TribesPanelProps & {ask: WorkAsk; onClose: () => void}) => {
  const {canPlay, go, now, state} = props;
  const [shown, setShown] = useState(ask);
  const headingId = useId();
  const building = constructionJobs(state).length;
  const queued = workQueue(state, now).jobs.length;
  const tabs: {id: WorkTab; text: string; total?: number}[] = [
    {id: 'queue', text: 'Queue', total: queued},
    {id: 'construction', text: 'Construction', total: building},
    ...(canPlay
      ? [
          {id: 'gather' as const, text: 'Gather'},
          {id: 'craft' as const, text: 'Craft'},
        ]
      : []),
  ];

  // A link inside the panel that stays with the work changes what the panel shows. One that leads to the map puts the
  // panel away, and so does one that leaves the page.
  const handleGo = (section: string) => {
    const next = workAsk(section);
    if (next) {
      setShown(next);
      return;
    }
    onClose();
    if (section !== 'world') go?.(section);
  };

  const panel = {...props, go: handleGo};

  return (
    <Dialog labelledBy={headingId} onDismiss={onClose} onEscape={onClose} side>
      <W.WorkHead>
        <h2 id={headingId}>Work</h2>
        <W.WorkClose aria-label="Close and go back to the map" onClick={onClose} title="Close (Esc)" type="button">
          <X size={18} />
        </W.WorkClose>
        <W.WorkTabs aria-label="Work to show" role="group">
          {tabs.map(({id, text, total}) => (
            <W.WorkTab aria-pressed={shown.tab === id} key={id} onClick={() => setShown({tab: id})} type="button">
              {text}
              {!!total && <span>{count(total)}</span>}
            </W.WorkTab>
          ))}
        </W.WorkTabs>
      </W.WorkHead>
      <W.WorkBody key={`${shown.tab}:${shown.item ?? ''}`}>
        {shown.tab === 'queue' && <Queue {...panel} />}
        {shown.tab === 'construction' && <Construction go={handleGo} now={now} state={state} />}
        {shown.tab === 'gather' && <Gather {...panel} asked={shown.item} />}
        {shown.tab === 'craft' && <Craft {...panel} asked={shown.item} />}
      </W.WorkBody>
    </Dialog>
  );
};

export default WorkPanel;
