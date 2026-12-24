import {ArrowRight, Swords} from 'lucide-react';

import AsyncButton from './AsyncButton';
import {CoinIcon} from './CoinIcon';

import './coin-earning.css';

export function CoinEarningPrompt({winReward, onEarnCoins}: {winReward: number; onEarnCoins: () => void}) {
  if (winReward <= 0) return null;
  return (
    <div className="coin-earning-prompt">
      <p>
        <CoinIcon size={18} aria-hidden="true" />
        Win an AI skirmish or chapter battle to earn <strong>{winReward.toLocaleString('en-US')} coins.</strong>
      </p>
      <AsyncButton className="text-button" type="button" onClick={onEarnCoins}>
        Play to earn coins <ArrowRight size={16} aria-hidden="true" />
      </AsyncButton>
    </div>
  );
}

export default function CoinEarningPanel({
  balance,
  packCost,
  winReward,
  onEarnCoins,
  compact = false,
}: {
  balance: number;
  packCost: number;
  winReward: number;
  onEarnCoins: () => void;
  compact?: boolean;
}) {
  const remaining = Math.max(0, packCost - balance);
  const wins = winReward > 0 ? Math.ceil(remaining / winReward) : null;
  const number = (value: number) => value.toLocaleString('en-US');

  return (
    <section className={`coin-earning-panel${compact ? ' is-compact' : ''}`} aria-label="How to earn coins">
      <div className="coin-earning-heading">
        <span className="coin-earning-icon" aria-hidden="true">
          <CoinIcon size={23} />
        </span>
        <div>
          <h3>
            {winReward > 0 ? `Win an AI battle. Earn ${number(winReward)} coins.` : 'More coins, more possibilities.'}
          </h3>
          <p>
            {winReward > 0
              ? 'Skirmish and chapter victories add coins straight to your pouch. Save them for packs, marketplace cards, or crafting supplies.'
              : 'Receive coins from another keeper or sell eligible cards on the marketplace to grow your balance.'}
          </p>
        </div>
      </div>
      <div className="coin-earning-progress">
        <div>
          <strong>Your next card pack</strong>
          <span>
            {number(balance)} / {number(packCost)} coins
          </span>
        </div>
        <progress
          value={Math.min(Math.max(0, balance), packCost)}
          max={Math.max(1, packCost)}
          aria-label="Coins saved toward a card pack"
        />
        <p>
          {remaining === 0
            ? 'You have enough coins for a pack from an unlocked edition.'
            : `${number(remaining)} more coins${wins !== null ? ` · ${number(wins)} more AI ${wins === 1 ? 'victory' : 'victories'} if you save your rewards` : ' to go'}.`}
        </p>
      </div>
      {winReward > 0 && (
        <AsyncButton className="button secondary coin-earning-action" type="button" onClick={onEarnCoins}>
          <Swords size={17} aria-hidden="true" /> Play to earn coins
          <ArrowRight size={16} aria-hidden="true" />
        </AsyncButton>
      )}
    </section>
  );
}
