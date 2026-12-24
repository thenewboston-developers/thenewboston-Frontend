import type {CardData} from './api';

/** Mirrors game/catalog.py; these are cumulative XP thresholds for levels 1–10. */
export const LEVEL_THRESHOLDS = [0, 3, 8, 15, 24, 35, 48, 63, 80, 99] as const;
export const MAX_LEVEL = LEVEL_THRESHOLDS.length;
/** Cumulative [max health, attack] bonuses from game/catalog.py. */
export const LEVEL_BONUSES = [
  [0, 0],
  [1, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [3, 1],
  [3, 2],
  [4, 2],
  [5, 2],
  [5, 3],
] as const;

/** Permanent stats only: current wounds and battle attack boosts do not carry over. */
export function cardLevelStats(card: CardData) {
  if (card.type !== 'character') return [];
  const progress = levelProgress(card.xp, card.level);
  const [healthBonus, attackBonus] = LEVEL_BONUSES[progress.level - 1];
  const baseHealth = card.base_health ?? card.max_health - healthBonus;
  const baseAttack = card.base_attack ?? card.attack - attackBonus;
  // Catalog previews may supply level 1 / 0 XP to render a card, but are not copies.
  const hasCurrentLevel = !card.id?.startsWith('catalog-') && (Number.isFinite(card.level) || Number.isFinite(card.xp));
  return LEVEL_THRESHOLDS.map((xp, index) => {
    const [health, attack] = LEVEL_BONUSES[index];
    const [previousHealth, previousAttack] = LEVEL_BONUSES[index - 1] ?? [0, 0];
    return {
      level: index + 1,
      xp,
      maxHealth: baseHealth + health,
      attack: baseAttack + attack,
      healthGain: health - previousHealth,
      attackGain: attack - previousAttack,
      current: hasCurrentLevel && progress.level === index + 1,
    };
  });
}

export function levelProgress(xp: number = 0, currentLevel?: number) {
  const total = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  const derivedLevel = LEVEL_THRESHOLDS.filter((threshold) => total >= threshold).length;
  const level = Number.isFinite(currentLevel)
    ? Math.max(1, Math.min(MAX_LEVEL, Math.floor(currentLevel!)))
    : derivedLevel;
  const maxed = level === MAX_LEVEL;
  const required = maxed ? 0 : LEVEL_THRESHOLDS[level] - LEVEL_THRESHOLDS[level - 1];
  const earned = maxed ? 0 : Math.min(required, Math.max(0, total - LEVEL_THRESHOLDS[level - 1]));
  const remaining = required - earned;
  return {
    level,
    maxed,
    earned,
    required,
    remaining,
    percent: maxed ? 100 : (earned / required) * 100,
    description: maxed
      ? `Level ${level} — maximum level reached.`
      : `Level ${level}: ${earned} of ${required} XP earned toward level ${level + 1}; ${remaining} XP needed.`,
  };
}
