/**
 * Colour tone for a signed score delta. Kept next to the formatters rather than
 * in a component so the full panel and the phone-sized bar can never disagree.
 * Colour is never the only signal: both call sites also print the signed number.
 */
export function deltaTone(delta: number): string {
  if (delta > 0) return 'bg-[#15803d]/15 text-[#0f5c2c]';
  if (delta < 0) return 'bg-burgundy/10 text-burgundy';
  return 'bg-ink/5 text-ink-soft';
}
