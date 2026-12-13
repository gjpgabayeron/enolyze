import type { ComponentProps } from 'react';

import { cx } from './cx';

export type NoteTone = 'warn' | 'info' | 'ok';
export type NoteSize = 'xs' | 'sm';

/* Advisory copy, never a blocker (AGENTS.md §3: warnings never block). `warn`
   and the slider's amber tail share one hue on purpose — both mean "outside
   normal, keep going". */
const TONE: Record<NoteTone, string> = {
  warn: 'bg-caution/15 text-caution-ink',
  info: 'bg-ink/5 text-ink-soft',
  ok: 'bg-ok/15 text-ok-ink',
};

const SIZE: Record<NoteSize, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
};

/** A full-width tinted advisory: realism warnings, the mock-build notice, the
 *  within-noise explanation. Distinct from `Chip`, which is inline. */
export function Note({
  tone = 'info',
  size = 'xs',
  className,
  ...rest
}: ComponentProps<'p'> & { tone?: NoteTone; size?: NoteSize }) {
  return (
    <p className={cx('rounded-control px-3 py-2', SIZE[size], TONE[tone], className)} {...rest} />
  );
}
