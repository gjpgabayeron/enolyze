/**
 * One number, one place. The server rounds to the contract; the UI only chooses
 * how many of those digits to *show*.
 *
 * NOTE: spec §6.3/§10.9 ("never present beyond 0.1") and §8.2 ("2 decimals")
 * contradict each other. This constant follows §6.3 — with RMSE ~0.65, the
 * second decimal is fake precision. Flip it here and nowhere else.
 */
export const SCORE_DECIMALS = 1;

export function formatScore(value: number): string {
  return value.toFixed(SCORE_DECIMALS);
}

export function formatFeature(value: number, decimals: number): string {
  return value.toFixed(decimals);
}

export function formatSigned(value: number, decimals = SCORE_DECIMALS): string {
  const rounded = Number(value.toFixed(decimals));
  if (rounded === 0) return (0).toFixed(decimals);
  return `${rounded > 0 ? '+' : ''}${rounded.toFixed(decimals)}`;
}

/** The contract uses an em dash for "unitless". */
export function formatUnit(unit: string): string {
  return unit === '\u2014' ? '' : unit;
}
