/**
 * Colour tone for a signed score delta. Kept next to the formatters rather than
 * in a component so the full panel and the phone-sized bar can never disagree.
 * Colour is never the only signal: both call sites also print the signed number.
 */
export function deltaTone(delta: number): string {
  if (delta > 0) return 'bg-teal-100 text-teal-900';
  if (delta < 0) return 'bg-rose-100 text-rose-900';
  return 'bg-stone-100 text-stone-600';
}
