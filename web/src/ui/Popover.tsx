import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { cx } from './cx';
import { FOCUS_RING } from './styles';

type PopoverProps = {
  /** Names both the trigger and the panel. */
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  /** Optional id for a hash destination such as `/simulator#about`. */
  triggerId?: string;
  /**
   * Controlled mode. The uncontrolled mode is enough for the warning icon;
   * About uses it so the `#about` hash can open the panel.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  panelClassName?: string;
  /**
   * The amber treatment the realism notes use: the trigger reads as a caution,
   * not as neutral chrome. `attention` adds the one-shot ring pulse.
   */
  tone?: 'default' | 'caution';
  attention?: boolean;
};

/**
 * The little information surfaces on the score card: hover to read, click to
 * pin, Escape or a click outside to dismiss. The panel is a disclosure, not a
 * modal dialog, so focus stays on the trigger and the page remains usable.
 */
export function Popover({
  label,
  trigger,
  children,
  triggerId,
  open: controlledOpen,
  onOpenChange,
  panelClassName,
  tone = 'default',
  attention = false,
}: PopoverProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange],
  );

  const close = useCallback(() => {
    setPinned(false);
    setOpen(false);
  }, [setOpen]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, close]);

  return (
    <div
      id={triggerId}
      ref={rootRef}
      className="relative scroll-mt-24"
      onMouseEnter={() => {
        if (!open) setOpen(true);
      }}
      onMouseLeave={() => {
        if (!pinned) close();
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (open && pinned) {
            close();
            return;
          }
          setPinned(true);
          setOpen(true);
        }}
        className={cx(
          'grid size-6 place-items-center rounded-full border transition-colors',
          tone === 'caution'
            ? 'border-caution/60 bg-caution/15 text-caution-ink hover:bg-caution/25 hover:text-caution-ink'
            : 'border-ink/20 text-ink-soft hover:bg-ink/5 hover:text-ink',
          open && (tone === 'caution' ? 'bg-caution/25' : 'bg-ink/5 text-ink'),
          attention && 'attention-pulse',
          FOCUS_RING,
        )}
      >
        {trigger}
      </button>

      {open && (
        <div
          id={panelId}
          role="group"
          aria-label={label}
          className={cx(
            'absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-surface border border-ink/10 bg-page p-4 text-sm',
            panelClassName,
          )}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className={cx(
              'absolute right-2 top-2 grid size-6 place-items-center rounded-control text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink',
              FOCUS_RING,
            )}
          >
            <svg aria-hidden viewBox="0 0 16 16" fill="none" className="size-3.5">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
          {children}
        </div>
      )}
    </div>
  );
}
