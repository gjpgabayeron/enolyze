# Tailwind's `@theme` block is the only place a token is declared

`web/src/index.css` opens with `@import 'tailwindcss'` and a single `@theme`
block. There is no `tailwind.config.js`, and the design system's colours, type
steps, radii and faces are declared exactly once, there. Every other file —
components, primitives, the three.js label — consumes a utility that resolves to
one of those declarations.

**Status:** accepted (2026-12-10)

## Why

The app had a token block and no token discipline. Six tokens existed in
`@theme`; `#15803d`, `#f59e0b`, `#dc2626`, `#7c4a03`, `#0b100e` and `#fffdf9`
were also written literally in JSX, Tailwind's stock `rose-*` scale had crept in
for the error surface, and three radii described two roles. Nothing was broken
enough to notice in a screenshot and everything was broken enough that the third
screen would have needed a fourth red.

The decision is not "use tokens". It is **where a token lives**, and that is hard
to reverse because every component depends on the answer: moving the source of
truth later means touching every class string in the app, twice.

The alternatives were all defensible and all worse here:

- **A `tailwind.config.ts`.** This is what a reader expects, and it is how
  Tailwind v3 worked. It would work — but it splits the system across two files
  (the config for colours, the CSS for `@utility` and the hand-written half),
  and it puts tokens in a JavaScript object where they cannot see the CSS that
  uses them. It also invites `theme.extend`, which is the habit that produced the
  leak in the first place.
- **A hand-written `tokens.css` of custom properties, with hand-written
  utilities.** One source of truth, but then every `bg-ink/5`, `sm:`, `hover:`
  and `has-[:focus-visible]` has to be re-implemented. The utilities are the
  reason Tailwind is here.
- **A component library.** `cva`, `clsx`, `tailwind-merge`, Radix. Spec §8.1 says
  the opposite: "No component library required; keep it small." The app has six
  screens' worth of surface and five primitives; the library would be larger than
  the thing it styles.

`@theme` is the only option where a token is declared in CSS, generates a
utility, and supports variants, opacity modifiers and a companion line height —
with no second file to keep in sync.

The decision is cheap to live with because it is *unforgiving*, which was the
point. `--text-*: initial` and `--radius-*: initial` delete Tailwind's defaults,
so `text-3xl` stops compiling instead of quietly rendering at 30px that belongs
to no scale. The type scale is then a closed set of seven steps, and a size that
is not in it is a compile error, not a review comment.

## Decisions folded in

These are consequences of the same trade-off and are recorded here rather than in
three more ADRs, each of which would have failed the "hard to reverse" test on
its own:

1. **Two faces, strict roles.** Cal Sans is display only and ships **weight 400
   only** — the package has no 600 or 700, so `font-bold` beside it was always a
   browser smear. IBM Plex Sans carries all text and all numbers, including the
   score, with `font-medium` as its ceiling. Nunito Sans, which arrived with the
   Figma file as a third display face, is removed: it had no role that the other
   two did not already cover.
2. **One type scale for both surfaces.** The scale has to serve a dense tool and
   a poster, so it has nine steps rather than five: the five the interface uses,
   plus `display` and two that only the landing's headlines reach (`poster`,
   `hero`). Landing headlines were renamed onto it step by step — `text-5xl` →
   `text-poster`, `text-6xl` → `text-hero` — so that deleting the stock namespace
   did not change their rendering.
3. **Three status families.** `ok` / `caution` / `danger`, each a fill plus an
   ink for text on that fill. Burgundy is identity, not status. There is no
   fourth family and no `info` colour.
4. **`--color-*` is deliberately not reset yet.** The landing page is not
   migrated and still needs `white` and `black`; resetting the namespace now
   would be a compile error in a file this change does not touch.
5. **Dark mode is a non-goal.** Stated in `docs/design-system.md` so that a
   future dark theme is a second `@theme` block behind an attribute, not a
   scattering of `dark:` variants.
6. **Enforcement is lint, not prose.** `eslint-plugin-better-tailwindcss` reads
   `src/index.css` and fails the build on a hex, an arbitrary size or radius, a
   stock palette family, or a bold weight. A documented rule that nothing checks
   is a suggestion.

## Consequences

- `web/` gains four dev dependencies (`eslint`, `typescript-eslint`,
  `eslint-plugin-better-tailwindcss`, and nothing at runtime). CI gains one step,
  `pnpm lint:web`, in the existing `frontend` job.
- Adding a colour, a size step or a radius is now a two-file change: `@theme`,
  and the table in `docs/design-system.md`. That friction is the feature — a
  token that costs nothing to add is a token that gets added for one call site.
- The seven-step scale has one visible cost on the landing: `text-sm` is 13px
  instead of 14px, and the hero eyebrow is 20px instead of 18px. Both are inside
  the artwork's tolerance, and both are recorded in ticket 0006 rather than
  papered over with an arbitrary value.
- The landing keeps its `white`/`black` utilities until ticket 0006 lands, so the
  lint config carries an exemption for exactly those two files, with the ticket
  number in the comment. Deleting the exemption is the last line of that ticket.
- `three/bottle.ts` still hardcodes burgundy and paper for the label material:
  a WebGL material cannot read a CSS variable. The values are listed against
  their tokens in `docs/design-system.md` so a token change has one place to
  check.
- If Tailwind ever ships a breaking `@theme` change, the blast radius is one file
  plus the lint config — which is the property that made this the reversible
  choice among the three.
