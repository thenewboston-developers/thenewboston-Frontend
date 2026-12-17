// Posting a job: the goods wanted, the TNB each kind pays, and whether the player or their country stands behind it.
// The whole reward is set aside when the job is posted, so the form says what that comes to and whether the wallet or
// the treasury can cover it.

import {useRef, useState} from 'react';
import {ClipboardList, Plus, Trash2} from 'lucide-react';

import {TribesAccount, TribesPanelProps} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, ActionForm, count, goodsPlace, label, wholeNumber} from '../common';
import {ListingDialog} from '../Market/Create';
import {funds, PLACES} from '../Market/market';

import {checkPost, Draft, limits, orders, total} from './model';
import * as S from './Styles';

interface PostProps extends TribesPanelProps {
  onClose: () => void;
  // Where the focus goes afterwards when the button that opened the form has left the page
  returnTo?: () => HTMLElement | null;
}

const PostJob = ({act, busy, canPlay, onClose, returnTo, state, tribe}: PostProps) => {
  const [choice, setAccount] = useState<TribesAccount>('personal');
  const [drafts, setDrafts] = useState<Draft[]>([
    {item: state.catalog.trade_items[0], key: 0, quantity: '', reward: ''},
  ]);
  const [title, setTitle] = useState('');
  const sequence = useRef(0);
  const shared = state.viewer?.has_asset_access !== false;
  const account = shared ? choice : 'personal';
  const available = funds(state, tribe, account);
  const items = state.catalog.trade_items;
  const {max_lines: mostLines, title_length: titleLength} = limits(state);
  const problem = checkPost(state, tribe, account, drafts);
  const reward = total(drafts);
  // A job lists each kind of goods once
  const unused = items.filter((item) => !drafts.some((draft) => draft.item === item));

  const handleAdd = () => {
    sequence.current += 1;
    setDrafts((value) => [...value, {item: unused[0], key: sequence.current, quantity: '', reward: ''}]);
  };

  const handleChange = (key: number, change: Partial<Draft>) =>
    setDrafts((value) => value.map((draft) => (draft.key === key ? {...draft, ...change} : draft)));

  const handleRemove = (key: number) => setDrafts((value) => value.filter((draft) => draft.key !== key));

  const renderDraft = (draft: Draft) => {
    const name = label(draft.item).toLowerCase();
    return (
      <S.Draft key={draft.key}>
        <S.Field>
          Goods
          <S.IconControl>
            <ItemIcon item={draft.item} size={24} />
            <select
              name={`item-${draft.key}`}
              onChange={(event) => handleChange(draft.key, {item: event.target.value})}
              required
              value={draft.item}
            >
              {items
                .filter((item) => item === draft.item || unused.includes(item))
                .map((item) => (
                  <option key={item} value={item}>
                    {label(item)}
                  </option>
                ))}
            </select>
          </S.IconControl>
        </S.Field>
        <S.Field>
          Quantity
          <input
            aria-label={`Quantity of ${name}`}
            inputMode="numeric"
            max={1000000}
            min={1}
            onChange={(event) => handleChange(draft.key, {quantity: wholeNumber(event.target.value, 1000000)})}
            required
            step="1"
            type="number"
            value={draft.quantity}
          />
        </S.Field>
        <S.Field>
          Reward in TNB
          <input
            aria-label={`Reward in TNB for the ${name}`}
            inputMode="numeric"
            min={1}
            onChange={(event) => handleChange(draft.key, {reward: wholeNumber(event.target.value)})}
            required
            step="1"
            type="number"
            value={draft.reward}
          />
        </S.Field>
        {drafts.length > 1 ? (
          <S.Remove aria-label={`Remove the ${name}`} onClick={() => handleRemove(draft.key)} type="button">
            <Trash2 aria-hidden size={16} />
          </S.Remove>
        ) : (
          <span />
        )}
      </S.Draft>
    );
  };

  const renderNote = () => {
    if (problem) return <S.OrderNote $tone="problem">{problem}</S.OrderNote>;
    return (
      <S.Hint>
        {count(available)} TNB in {PLACES.tnb[account]}. Delivered goods arrive in{' '}
        {goodsPlace(
          state.catalog,
          account,
          drafts.map((draft) => draft.item),
        )}
        , so keep room for them.
      </S.Hint>
    );
  };

  return (
    <ListingDialog
      busy={busy}
      first="select"
      icon={<ClipboardList size={20} />}
      lead="Name the goods you need and the TNB you pay for them. Anyone in the tournament can deliver."
      onClose={onClose}
      returnTo={returnTo}
      title="Post a job"
      titleId="jobs-post-title"
    >
      <ActionForm
        act={act}
        action="post_contract"
        disabled={busy || !canPlay}
        onSuccess={onClose}
        submit="Post job"
        submitDisabled={!!problem}
        transform={() => ({account, lines: orders(drafts), title: title.trim()})}
      >
        <S.Drafts>
          {drafts.map(renderDraft)}
          {drafts.length < mostLines && !!unused.length && (
            <S.AddLine onClick={handleAdd} type="button">
              <Plus aria-hidden size={15} />
              Add another kind of goods
            </S.AddLine>
          )}
        </S.Drafts>
        {shared && <AccountField label="Pay from" mode="tnb" onChange={setAccount} value={account} />}
        <S.Field>
          Name of the job (optional)
          <input
            maxLength={titleLength}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Left empty, the job is named after its goods"
            type="text"
            value={title}
          />
        </S.Field>
        <S.Total>
          <span>Set aside now</span>
          <strong>{reward ? `${count(reward)} TNB` : '—'}</strong>
        </S.Total>
        {renderNote()}
      </ActionForm>
    </ListingDialog>
  );
};

export default PostJob;
