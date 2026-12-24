import {type FormEvent, type KeyboardEvent, useEffect, useId, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowUpRight, Check, ChevronDown, Search, X} from 'lucide-react';

import {api, type Me} from './api';
import AsyncButton from './AsyncButton';
import {CoinIcon as Coins} from './CoinIcon';
import type {PlayerSummary} from './community';
import PlayerAvatar from './PlayerAvatar';
import {trackProductEvent} from './productAnalytics';
import {getTransferRequest, type TransferRequest} from './transferRequest';

import './send-coins.css';

const coins = (value: number) => new Intl.NumberFormat('en-US').format(value);
const shortAccount = (value: string) => `${value.slice(0, 6)}…${value.slice(-6)}`;
interface Props {
  me: Me;
  fee: number;
  initialRecipient: PlayerSummary | null;
  onClose: () => void;
  onSent: () => void;
}

export default function SendCoinsModal({me, fee, initialRecipient, onClose, onSent}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const firstInput = useRef<HTMLInputElement>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLLIElement | null)[]>([]);
  const request = useRef<TransferRequest | null>(null);
  const submitting = useRef(false);
  const id = useId();
  const [recipient, setRecipient] = useState(initialRecipient);
  const [query, setQuery] = useState('');
  const [amount, setAmount] = useState('');
  const [results, setResults] = useState<PlayerSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(-1);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const value = Number(amount);
  const total = value + fee;
  const validAmount =
    Number.isSafeInteger(value) && value > 0 && Number.isSafeInteger(total) && total <= me.account.balance;

  useEffect(() => {
    if (expanded && active >= 0) optionRefs.current[active]?.scrollIntoView({block: 'nearest'});
  }, [active, expanded]);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    (initialRecipient ? amountInput : firstInput).current?.focus();
  }, [initialRecipient]);

  useEffect(() => {
    let live = true;
    setResults([]);
    setActive(-1);
    setSearchError('');
    if (recipient || !query.trim()) {
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      void api<{results: PlayerSummary[]}>(`players?prefix=${encodeURIComponent(query.trim())}`)
        .then((data) => {
          if (live) setResults(data.results.filter((player) => player.username !== me.user.username));
        })
        .catch(() => {
          if (live) setSearchError('Could not find players. Try typing the username again.');
        })
        .finally(() => {
          if (live) setSearching(false);
        });
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query, recipient, me.user.username]);

  function choose(player: PlayerSummary) {
    setRecipient(player);
    setExpanded(false);
    setError('');
    amountInput.current?.focus();
  }
  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setExpanded(true);
      setActive((current) =>
        current < 0 && results.length
          ? event.key === 'ArrowDown'
            ? 0
            : results.length - 1
          : results.length
            ? (current + (event.key === 'ArrowDown' ? 1 : results.length - 1) + results.length) % results.length
            : -1,
      );
    } else if (event.key === 'Enter' && expanded && results.length) {
      event.preventDefault();
      if (active >= 0) choose(results[active]);
      else if (results.length === 1) choose(results[0]);
    } else if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      event.stopPropagation();
      setExpanded(false);
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    if (!recipient) {
      setError('Choose a player from the search results.');
      return;
    }
    if (!validAmount) {
      setError('Enter a whole number of coins within your available balance, including the fee.');
      return;
    }
    request.current = getTransferRequest(request.current, recipient!.account_number, value, () => crypto.randomUUID());
    submitting.current = true;
    setSending(true);
    setError('');
    try {
      await api('wallet/transfer', 'POST', {
        recipient_username: recipient!.username,
        amount: value,
        request_id: request.current.id,
      });
      trackProductEvent('wallet_transfer_completed', {
        coin_amount: value,
        currency: 'HEARTH',
      });
      onSent();
    } catch (cause) {
      setError((cause as Error).message);
      submitting.current = false;
      setSending(false);
    }
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="send-coins-dialog ph-no-capture ph-mask"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onCancel={(event) => {
        if (sending) event.preventDefault();
      }}
    >
      <form onSubmit={(event) => void submit(event)}>
        <button
          type="button"
          className="send-coins-close"
          aria-label="Close coin transfer"
          disabled={sending}
          onClick={onClose}
        >
          <X size={20} />
        </button>
        <span className="send-coins-emblem">
          <ArrowUpRight size={28} />
        </span>
        <span className="eyebrow">A LITTLE GENEROSITY GOES A LONG WAY</span>
        <h2 id={`${id}-title`}>Send coins</h2>
        <p className="send-coins-intro">
          From your keep to theirs. Choose a recipient and the number of coins to send.
        </p>
        {recipient ? (
          <div className="send-selected-player">
            <PlayerAvatar username={recipient.username} src={recipient.avatar_url} size={48} />
            <span>
              <small>YOU’RE SENDING TO</small>
              <strong>{recipient.username}</strong>
              <code title={recipient.account_number}>{shortAccount(recipient.account_number)}</code>
            </span>
            <button
              type="button"
              className="text-button"
              disabled={sending}
              onClick={() => {
                setRecipient(null);
                setQuery('');
              }}
            >
              Change
            </button>
          </div>
        ) : (
          <div
            className="player-search"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
            }}
          >
            <label htmlFor={`${id}-player`}>Find a player</label>
            <div className="player-search-input">
              <Search size={17} />
              <input
                ref={firstInput}
                id={`${id}-player`}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={expanded && !!query.trim()}
                aria-controls={`${id}-results`}
                aria-activedescendant={
                  expanded && active >= 0 && results[active] ? `${id}-option-${active}` : undefined
                }
                value={query}
                onFocus={() => setExpanded(true)}
                onKeyDown={keys}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setExpanded(true);
                  setError('');
                }}
                disabled={sending}
                autoComplete="off"
                placeholder="Start typing a username…"
                maxLength={150}
              />
              <ChevronDown size={15} />
            </div>
            {expanded && query.trim() && (
              <div className="player-search-popover">
                {searching ? (
                  <p role="status">Finding players…</p>
                ) : searchError ? (
                  <p role="alert">{searchError}</p>
                ) : !results.length ? (
                  <p role="status">No other players start with “{query.trim()}”.</p>
                ) : null}
                <ul id={`${id}-results`} role="listbox" aria-label="Matching players">
                  {results.map((player, index) => (
                    <li
                      key={player.username}
                      ref={(element) => {
                        optionRefs.current[index] = element;
                      }}
                      id={`${id}-option-${index}`}
                      role="option"
                      aria-selected={active === index}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => choose(player)}
                    >
                      <PlayerAvatar username={player.username} src={player.avatar_url} size={38} />
                      <span>
                        <strong>{player.username}</strong>
                        <code>{shortAccount(player.account_number)}</code>
                      </span>
                      <small>
                        <Coins size={12} /> {coins(player.balance)}
                      </small>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <small className="send-input-hint">Usernames beginning with your search will appear here.</small>
          </div>
        )}
        <label className="send-field">
          Amount in coins
          <input
            ref={amountInput}
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            max={Math.max(0, me.account.balance - fee)}
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              setError('');
            }}
            disabled={sending}
            placeholder="0"
            required
          />
        </label>
        <div className="send-available">
          <span>Available balance</span>
          <strong>{coins(me.account.balance)} coins</strong>
        </div>
        <div className="send-costs">
          <span>
            Transfer fee <b>{coins(fee)} coins</b>
          </span>
          <span>
            Total from your wallet <b>{coins(Number.isFinite(total) ? total : 0)} coins</b>
          </span>
        </div>
        <p className="send-public-note">Coin transfers appear in both players’ public histories.</p>
        {error && (
          <p className="send-error" role="alert">
            {error}
          </p>
        )}
        <AsyncButton
          className="button primary wide"
          type="submit"
          loading={sending}
          loadingLabel="Sending coins…"
          disabled={sending || !validAmount || !recipient}
        >
          {sending ? 'Sending…' : `Send${amount && value > 0 ? ` ${coins(value)}` : ''} coins`}{' '}
          {sending ? <Check size={16} /> : <ArrowUpRight size={16} />}
        </AsyncButton>
      </form>
    </dialog>,
    document.getElementById('hearthfront-root')!,
  );
}
