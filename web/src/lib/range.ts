import type { FeatureRange } from '../types';

/**
 * Where a value sits on a track that spans the feature's **physical** bounds
 * (spec §8.2). The slider and the label plate paint the same bands, so they must
 * agree on this arithmetic; it lives here rather than in either component.
 */
export function percentOf(value: number, range: FeatureRange): number {
  const span = range.physical_max - range.physical_min;
  if (span <= 0) return 0;
  return Math.min(100, Math.max(0, ((value - range.physical_min) / span) * 100));
}
