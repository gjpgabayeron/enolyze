import { WINE_LABELS, WINE_TYPES, type WineType } from '../types';
import { cx } from '../ui/cx';
import { FOCUS_RING } from '../ui/styles';

type Props = {
  value: WineType;
  onChange: (wineType: WineType) => void;
};

/** Red / white. Switching reloads that type's baseline and clears `dirty` (spec §8.3). */
export function WineTypeToggle({ value, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label="Wine type"
      className="inline-flex rounded-surface border border-ink/15 bg-page p-1"
    >
      {WINE_TYPES.map((wineType) => {
        const active = value === wineType;
        return (
          <button
            key={wineType}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(wineType)}
            className={cx(
              'rounded-control px-3 py-1 text-sm font-medium transition-colors',
              active ? 'bg-bark text-paper' : 'text-ink-soft hover:bg-ink/5 hover:text-ink',
              FOCUS_RING,
            )}
          >
            {WINE_LABELS[wineType]}
          </button>
        );
      })}
    </div>
  );
}
