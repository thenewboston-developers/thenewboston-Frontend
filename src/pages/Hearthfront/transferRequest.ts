export interface TransferRequest {
  id: string;
  target: string;
  amount: number;
}

/**
 * Keep an uncertain transfer's retry key while its effective payment is the
 * same. Call only when submitting validated input, and use the selected
 * player's actual account number for username-addressed payments too.
 */
export function getTransferRequest(
  previous: TransferRequest | null,
  accountNumber: string,
  amount: number | string,
  createId: () => string,
): TransferRequest {
  const target = accountNumber.trim().toLowerCase();
  const value = Number(amount);
  if (previous?.target === target && previous.amount === value) return previous;
  return {id: createId(), target, amount: value};
}
