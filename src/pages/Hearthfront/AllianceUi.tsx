import {type ReactNode, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';

import {type Assets, settleAllianceMutation} from './alliances';
import {api} from './api';
import {CharacterArt} from './Art';
import AsyncButton from './AsyncButton';
import {CoinIcon} from './CoinIcon';
import {liveDataStore} from './liveDataStore';

export const assetName = (id: string) =>
  ({
    herbs: 'Herbs',
    ore: 'Ore',
    essence: 'Essence',
    linen: 'Linen Scraps',
    resin: 'Amber Resin',
    moonstone: 'Moonstone Dust',
    'healing-potion': 'Healing Potion',
    'rage-brew': 'Rage Brew',
    ward: 'Ward',
  })[id] ??
  id
    .split('-')
    .map((v) => v.charAt(0).toUpperCase() + v.slice(1))
    .join(' ');
export function SupplyArt({id, className = '', sizes = '38px'}: {id: string; className?: string; sizes?: string}) {
  if (!['herbs', 'ore', 'essence', 'linen', 'resin', 'moonstone'].includes(id)) return null;
  return (
    <img
      className={`supply-art ${className}`}
      src={`/static/hearthfront/images/crafting/${id}-v1-256.webp`}
      srcSet={`/static/hearthfront/images/crafting/${id}-v1-256.webp 256w, /static/hearthfront/images/crafting/${id}-v1-512.webp 512w, /static/hearthfront/images/crafting/${id}-v1.webp 1024w`}
      sizes={sizes}
      alt=""
      width={256}
      height={256}
      loading="lazy"
      decoding="async"
    />
  );
}
export function AssetList({assets}: {assets: Assets}) {
  return (
    <span className="alliance-assets">
      {assets.coins > 0 && (
        <span>
          <CoinIcon size={15} />
          {assets.coins.toLocaleString()} coins
        </span>
      )}
      {Object.entries({...assets.materials, ...assets.items})
        .filter(([, amount]) => amount > 0)
        .map(([id, amount]) => (
          <span key={id}>
            {id in assets.materials ? (
              <SupplyArt id={id} />
            ) : (
              <span className="bank-item-art">
                <CharacterArt name={assetName(id)} item sizes="38px" />
              </span>
            )}
            {amount.toLocaleString()} {assetName(id)}
          </span>
        ))}
    </span>
  );
}
export function useClock(enabled = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!enabled) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [enabled]);
  return enabled ? now : Date.now();
}
export function useLiveData<T>(path: string) {
  const snapshot = useSyncExternalStore(
    useCallback((listener) => liveDataStore.subscribe(path, listener), [path]),
    useCallback(() => liveDataStore.snapshot<T>(path), [path]),
    useCallback(() => liveDataStore.snapshot<T>(path), [path]),
  );
  const load = useCallback(() => liveDataStore.load(path, () => api<T>(path), true), [path]);
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') void liveDataStore.load(path, () => api<T>(path)).catch(() => {});
    };
    tick();
    const timer = window.setInterval(tick, 5000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [path]);
  return {...snapshot, load};
}
/** A retry of an uncertain transaction keeps its identity until success. */
export function useAllianceAction(
  reload: () => Promise<unknown>,
  refresh: () => Promise<unknown>,
  notify: (message: string, severity: 'success' | 'error') => void,
) {
  const [busy, setBusy] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const running = useRef(false);
  const requests = useRef(new Map<string, string>());
  const run = async <T,>(
    path: string,
    body: Record<string, unknown> = {},
    message = 'Saved.',
    economic = false,
  ): Promise<T | null> => {
    if (running.current) return null;
    running.current = true;
    setBusy(true);
    setPendingPath(path);
    const key = JSON.stringify([path, body]);
    if (economic && !requests.current.has(key)) requests.current.set(key, crypto.randomUUID());
    try {
      let stale = false;
      const result = await settleAllianceMutation(
        async () => {
          const committed = await api<T>(
            path,
            'POST',
            economic ? {...body, request_id: requests.current.get(key)} : body,
          );
          requests.current.delete(key);
          return committed;
        },
        async () => {
          await Promise.all([reload(), ...(economic ? [refresh()] : [])]);
        },
        () => {
          stale = true;
        },
      );
      notify(
        stale
          ? `${message} Your transaction succeeded; refreshing your inventory failed. Reopen the page to refresh it.`
          : message,
        stale ? 'error' : 'success',
      );
      return result;
    } catch (e) {
      notify((e as Error).message, 'error');
      return null;
    } finally {
      running.current = false;
      setBusy(false);
      setPendingPath(null);
    }
  };
  return {busy, pendingPath, run};
}
export function ConfirmDialog({
  title,
  children,
  confirm,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirm: string;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    el?.showModal();
    cancelButton.current?.focus({preventScroll: true});
    return () => {
      el?.close();
      previous?.focus();
    };
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="alliance-confirm"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <button className="alliance-close" aria-label="Close dialog" onClick={onClose} disabled={busy}>
        <X />
      </button>
      <h2 id={id}>{title}</h2>
      <div className="alliance-confirm-copy">{children}</div>
      <div className="alliance-actions">
        <button className="button secondary" ref={cancelButton} onClick={onClose} disabled={busy}>
          Go back
        </button>
        <AsyncButton className="button primary" onClick={onConfirm} loading={busy}>
          {busy ? 'Saving…' : confirm}
        </AsyncButton>
      </div>
    </dialog>,
    document.getElementById('hearthfront-root')!,
  );
}
