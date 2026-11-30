const COMPACT_AMOUNT_THRESHOLD = 1_000_000;
const NEW_CURRENCY_DAYS = 30;

// Large amounts are rounded ("1.5M"), everything a card has room for is written out
export const formatAmount = (value: number): string => {
  if (value < COMPACT_AMOUNT_THRESHOLD) return value.toLocaleString();
  return new Intl.NumberFormat(undefined, {maximumFractionDigits: 1, notation: 'compact'}).format(value);
};

export const isNewCurrency = (createdDate: Date | string, now: Date = new Date()): boolean => {
  const days = (now.getTime() - new Date(createdDate).getTime()) / (24 * 60 * 60 * 1000);
  return days < NEW_CURRENCY_DAYS;
};
