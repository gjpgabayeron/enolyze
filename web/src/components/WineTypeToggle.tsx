import { WINE_LABELS, WINE_TYPES, type WineType } from '../types';

type Props = {
  value: WineType;
  onChange: (wineType: WineType) => void;
};

export function WineTypeToggle({ value, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label="Wine type"
      className="inline-flex rounded-lg border border-stone-300 bg-white p-1"
    >
      {WINE_TYPES.map((wineType) => {
        const active = value === wineType;
        return (
          <button
            key={wineType}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(wineType)}
            className={[
              'rounded-md px-3 py-1 text-sm font-medium transition-colors',
              active
                ? 'bg-stone-900 text-white'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
            ].join(' ')}
          >
            {WINE_LABELS[wineType]}
          </button>
        );
      })}
    </div>
  );
}
