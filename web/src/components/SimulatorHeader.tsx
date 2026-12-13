import type { ReactNode } from 'react';

import appIcon from '../assets/home/app-icon.svg';
import { WORDMARK_FOCUS } from '../ui/styles';
import { Wordmark } from './Wordmark';

type Props = {
  /** Desktop-only middle slot; the baseline controls live here instead of a
   *  second full-width bar. */
  center?: ReactNode;
};

/**
 * The simulator's slice of the site header: the bordered mark, the wordmark,
 * and (from `lg` up) the baseline controls. It deliberately carries no nav:
 * the wordmark is the way home, and the workspace below is the only
 * destination this page needs.
 */
export function SimulatorHeader({ center }: Props = {}) {
  return (
    <header className="relative z-40 shrink-0 border-b border-ink/10 bg-paper">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-4 px-4 sm:px-16">
        <a
          href="/"
          aria-label="Enolyzer home"
          className={`flex shrink-0 items-center gap-3 ${WORDMARK_FOCUS}`}
        >
          <span className="grid size-9 place-items-center border border-ink/20">
            <img src={appIcon} alt="" className="block size-8" />
          </span>
          <Wordmark tone="ink" className="h-4 w-[96px] sm:h-5 sm:w-[119px]" />
        </a>

        {center && <div className="hidden min-w-0 flex-1 items-center gap-4 lg:flex">{center}</div>}
      </div>
    </header>
  );
}
