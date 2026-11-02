import type { CompletionAmount } from '@/models/types';

export const MAX_COMPLETION_AMOUNT = 99999999.99;

/** Shared by completion writes and backup imports; never infer actual spending. */
export function validateCompletionAmount(
  input: CompletionAmount,
): CompletionAmount {
  const { amount } = input;
  if (amount === undefined) {
    if (input.currency !== undefined)
      throw new Error('A currency requires a recorded amount.');
    return {};
  }
  if (
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    Math.abs(amount) > MAX_COMPLETION_AMOUNT ||
    Math.round(amount * 100) / 100 !== amount
  )
    throw new Error(
      'Enter an amount from -99,999,999.99 to 99,999,999.99 with at most two decimal places.',
    );
  const currency = input.currency?.trim().toUpperCase();
  if (!currency || !/^[A-Z]{3}$/.test(currency))
    throw new Error('Enter a three-letter currency code, such as PKR or USD.');
  return { amount: Object.is(amount, -0) ? 0 : amount, currency };
}

export function parseCompletionAmount(
  text: string,
  currency: string,
): CompletionAmount {
  const value = text.trim();
  if (!value) return {};
  if (!/^[+-]?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value))
    throw new Error(
      'Use a number with at most two decimal places, such as 2500 or -5000.',
    );
  return validateCompletionAmount({ amount: Number(value), currency });
}

export function formatAmount(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
