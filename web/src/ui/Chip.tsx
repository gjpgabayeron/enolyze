import type { ComponentProps } from 'react';

import { cx } from './cx';

export type ChipTone = 'up' | 'down' | 'flat';
export type ChipSize = 'xs' | 'sm';

const TONE: Record<ChipTone, string> = {
  up: 'bg-ok/15 text-ok-ink',
  down: 'bg-burgundy/10 text-burgundy',
  flat: 'bg-ink/5 text-ink-soft',
};

const SIZE: Record<ChipSize, string> = {
  xs: 'px-1.5 text-xs',
  sm: 'px-2 text-sm',
};

/**
 * The one place a delta's direction becomes a colour.
 *
 * It lives beside the component rather than in `lib/`, so `ScorePanel` and
 * `MobileScoreBar` cannot drift apart. Colour is never the only signal: the
 * sign is always printed next to it (spec §8.6).
 */
export function deltaTone(delta: number): ChipTone {
  if (delta > 0) return 'up';
  if (delta < 0) return 'down';
  return 'flat';
}

/** An inline pill: the delta badge, and nothing else so far. */
export function Chip({
  tone = 'flat',
  size = 'sm',
  className,
  ...rest
}: ComponentProps<'span'> & { tone?: ChipTone; size?: ChipSize }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-control py-0.5 font-medium tabular-nums',
        SIZE[size],
        TONE[tone],
        className,
      )}
      {...rest}
    />
  );
}
