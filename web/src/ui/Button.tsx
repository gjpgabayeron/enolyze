import type { ComponentProps } from 'react';

import { cx } from './cx';
import { FOCUS_RING } from './styles';

/**
 * The only button in the product: an outline action.
 *
 * There is deliberately no filled primary. The sliders are the primary action
 * of the simulator, and telling the user otherwise would be a lie about what
 * the screen is for. Burgundy fill lives on the landing CTA's hover state.
 */
export function Button({ className, type = 'button', ...rest }: ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={cx(
        'rounded-control border border-ink/20 px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-50',
        FOCUS_RING,
        className,
      )}
      {...rest}
    />
  );
}
