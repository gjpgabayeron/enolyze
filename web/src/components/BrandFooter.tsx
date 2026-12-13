import { FORMULATION_NOTE_DISCLAIMER } from '../lib/export-note';
import { FOCUS_RING } from '../ui/styles';

const REPOSITORY_URL = 'https://github.com/gjpgabayeron/enolyze';

const LINK_CLASS = `text-ink transition-opacity hover:opacity-60 ${FOCUS_RING}`;

/**
 * The compact close for the tool: the mandatory disclaimer and the two links
 * worth having on this route. The brand is carried by the header; the landing
 * keeps the full provenance footer and the wordmark.
 */
export function BrandFooter() {
  return (
    <footer className="relative z-10 shrink-0 border-t border-ink/10 bg-paper">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-2.5 text-xs text-ink-soft sm:flex-row sm:items-center sm:gap-6 sm:px-16">
        <p className="min-w-0 flex-1 leading-4">{FORMULATION_NOTE_DISCLAIMER}</p>
        <nav
          aria-label="Footer"
          className="flex shrink-0 items-center gap-4 text-sm font-medium tracking-[-0.01em]"
        >
          <a href="/#how-it-works" className={LINK_CLASS}>
            How it works
          </a>
          <a href={REPOSITORY_URL} target="_blank" rel="noreferrer" className={LINK_CLASS}>
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
