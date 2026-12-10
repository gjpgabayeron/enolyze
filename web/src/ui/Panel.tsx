import type { ComponentProps } from 'react';

import { cx } from './cx';

export type PanelTone = 'default' | 'danger';

/* A card is the paper surface lifted by a hairline, never by a shadow: the
   system has no shadow utilities at all. `danger` is the one card that carries
   a status, and it is still the same geometry. */
const TONE: Record<PanelTone, string> = {
  default: 'border-ink/10 bg-white/85',
  danger: 'border-danger/30 bg-danger/5',
};

/** The card's class string, for the one element that cannot be a `Panel`
 *  (`AboutModel` is a `<details>`, not a `<div>`). */
export function panelClass(tone: PanelTone = 'default'): string {
  return cx('rounded-surface border p-4', TONE[tone]);
}

/** The result card, the loading card, the error card, the About panel. */
export function Panel({
  tone = 'default',
  className,
  ...rest
}: ComponentProps<'div'> & { tone?: PanelTone }) {
  return <div className={cx(panelClass(tone), className)} {...rest} />;
}
