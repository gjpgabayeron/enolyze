import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import tseslint from 'typescript-eslint';

/**
 * Lint exists here for one reason: to keep every colour, size and radius
 * flowing through the design system in `src/index.css`. It is not a formatter
 * and it does not own style preferences — Prettier does.
 *
 * If a value is not in `@theme`, add it there (see docs/design-system.md)
 * instead of writing a raw value in a class string.
 */
const BANNED_CLASSES = [
  {
    pattern: '#',
    message:
      'Hex colours are not allowed in class strings. Use a colour token: page, paper, ink, ink-soft, bark, track, burgundy, ok, caution, danger (plus -ink pairs), with an opacity modifier if you need a tint.',
  },
  {
    pattern: '(^|:)text-\\[',
    message:
      'Arbitrary font sizes are not allowed. Use a step from the type scale: text-xs, text-sm, text-base, text-lg, text-xl, text-2xl, text-display, text-poster, text-hero.',
  },
  {
    pattern: '(^|:)rounded(-[a-z0-9]+)?-\\[',
    message:
      'Arbitrary radii are not allowed. Use rounded-none, rounded-control (2px, controls), rounded-surface (8px, panels) or rounded-full.',
  },
  {
    pattern:
      '(^|:)(bg|text|border|fill|stroke|ring|outline|divide|from|via|to|decoration|accent|caret)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}',
    message:
      'Stock Tailwind palette colours are not allowed. The design system has three status families (ok, caution, danger) and a fixed greyscale.',
  },
  {
    pattern: '(^|:)font-(bold|semibold|extrabold|black)',
    message:
      'Cal Sans ships weight 400 only, so any heavier weight is synthesised by the browser. Use font-medium, or text-lg and up.',
  },
];

export default tseslint.config(
  { ignores: ['dist', 'src/api/schema.d.ts'] },

  ...tseslint.configs.recommended,

  // Correctness only: unknown, conflicting and concatenated classes. The
  // stylistic presets are deliberately off — they reformat, and Prettier owns
  // formatting.
  betterTailwindcss.configs['correctness-error'],

  {
    settings: {
      'better-tailwindcss': {
        cwd: './',
        entryPoint: './src/index.css',
      },
    },
    rules: {
      'better-tailwindcss/no-restricted-classes': ['error', { restrict: BANNED_CLASSES }],
      // The handful of classes that are not utilities at all: they live in the
      // hand-written half of index.css because Tailwind cannot express them —
      // canvas sizing that has to follow the viewport, the native range input's
      // thumb pseudo-elements, and the scrollbar. Everything else must be a
      // utility or a token.
      'better-tailwindcss/no-unknown-classes': [
        'error',
        {
          ignore: [
            '^(home-page|sandbox-page|scroll-area|scrubber|hero-bottle|hero-bottle-canvas|bottle-fallback|process-bottle|label-plate|label-plate-scrub|label-track-band|attention-pulse)$',
          ],
        },
      ],
    },
  },

  {
    // Ticket 0006: the landing page predates the token layer and is being
    // rewritten by hand. Both class rules are off for it — it still reaches for
    // the deleted numeric sizes and writes `black`/`white` — because a lint
    // error in someone else's in-flight file teaches nobody anything. The
    // exemption dies with that ticket; do not widen it.
    files: ['src/components/HomePage.tsx', 'src/components/ProcessSection.tsx'],
    rules: {
      'better-tailwindcss/no-restricted-classes': 'off',
      'better-tailwindcss/no-unknown-classes': 'off',
    },
  },
);
