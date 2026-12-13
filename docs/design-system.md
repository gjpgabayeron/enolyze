# Design system

One system, one register: a paper-and-ink product sheet, not a dashboard. Every
colour, type size, radius and face in `web/` comes from the token block in
`web/src/index.css`. Nothing else is allowed to declare one.

- **Why the theme block and not a config file** — [ADR-0006](adr/0006-tailwind-theme-is-the-token-source.md).
- **Why one face for numbers, one for headings** — [ADR-0006](adr/0006-tailwind-theme-is-the-token-source.md), Decisions.
- **What is still unmigrated** — ticket [0006](tickets/0006-migrate-the-landing-page.md).

| You want to…                        | Do this                                                |
| ----------------------------------- | ------------------------------------------------------ |
| Use a colour that exists            | the token utility: `bg-ink/5`, `text-ok-ink`           |
| Use a colour that does not exist    | add it to `@theme`, then write `docs/design-system.md` |
| Set a font size                     | a step from the scale, `text-sm` … `text-hero`          |
| Set a radius                        | `rounded-control`, `rounded-surface`, `rounded-full`   |
| Build a button, panel, chip or note | the primitive in `web/src/ui/`                         |
| Write a long class string           | `cx(...)` from `web/src/ui/cx.ts`                      |

---

## Where it lives

| File                     | Owns                                                                       |
| ------------------------ | -------------------------------------------------------------------------- |
| `web/src/index.css`      | `@theme` tokens, the `label` utility, and the CSS Tailwind cannot express  |
| `web/src/ui/`            | `cx`, `FOCUS_RING`, `Button`, `Panel`, `Chip`, `Note`, `Popover`            |
| `web/eslint.config.js`   | the bans that keep tokens from being bypassed                              |
| this file                | the rules the linter cannot check                                           |

The hand-written half of `index.css` is exactly four things, and each has a
comment saying so: the range input's thumb, the thin scroll area, the landing
bottle's viewport-relative sizing, and the reduced-motion override. Everything
else is a utility.

## Faces

Two faces, strict roles.

| Token       | Face          | Weights loaded | Role                                      |
| ----------- | ------------- | -------------- | ----------------------------------------- |
| `font-cal`  | Cal Sans      | **400 only**   | display: wordmark line, headings, CTAs     |
| `font-sans` | IBM Plex Sans | 400, 500       | every word of text and **every number**    |

**Cal Sans has no bold.** The package ships weight 400 and nothing else, so
`font-bold` beside it is synthesized by the browser — a smear, not a weight. The
linter bans `font-bold`/`font-semibold`/`font-extrabold`/`font-black` outright.

**Cal Sans is 20px and up in the simulator** (`text-lg` or larger). Below that
the tight display spacing stops reading as a heading and starts reading as a
rendering mistake. The landing page is a poster and may set it smaller.

**Numbers are never in the display face.** The score, deltas, slider values and
tables use `font-sans` with `tabular-nums`, because a figure that shifts width
while you drag a slider is not a figure you can compare.

Nunito Sans was removed from the project: it was a third face with no role of
its own, left over from the Figma file.

## Type scale

Nine steps. The stock Tailwind scale is deleted (`--text-*: initial`), so a size
that is not in this table does not compile.

| Step           | Size / line height | Used for                                              |
| -------------- | ------------------ | ----------------------------------------------------- |
| `text-xs`      | 11 / 16            | the `label` utility, footnotes, scale rows, citations  |
| `text-sm`      | 13 / 20            | body copy, control labels, notes, buttons              |
| `text-base`    | 16 / 24            | slider values, small headings in Plex                  |
| `text-lg`      | 20 / 28            | group summaries (the smallest Cal Sans in the app)     |
| `text-xl`      | 24 / 32            | the mobile score, the load-error/loading title, step headings |
| `text-2xl`     | 30 / 34            | step headings at `sm`, the landing's section headings  |
| `text-display` | 36 / 40            | the simulator score and page title, the landing's section titles |
| `text-poster`  | 48 / 52            | landing only: the process heading                      |
| `text-hero`    | 60 / 64            | landing only: the process heading at `xl`              |

The last two exist because the landing is a poster: its headlines are artwork and
have to be larger than any interface text. They are not a licence to reach for
48px in the simulator — nothing there is set above `text-display`.

Line height travels with the step (`--text-*--line-height`), so a size is never
a size without a leading. Override it only when the artwork demands it
(`leading-none` on the landing, `leading-[0.95]` on a headline), and never to
recover a stock Tailwind pairing.

### The `label` utility

The uppercase micro-label — scale names, field-group captions, status words,
mock notices — is a utility, not a component:

```html
<h2 class="label text-ink-soft">Expected quality score</h2>
```

It sets size, leading, weight 500, `letter-spacing: 0.88px` and uppercase. The
element stays the call site's decision, which is why it is not a component: the
same label is an `h2`, a `dt`, a `span` and a `p`.

## Colour

Twelve tokens. Colour is never the only signal (spec §8.6) — every tinted state
also carries a word.

| Token        | Hex       | Role                                                       |
| ------------ | --------- | ---------------------------------------------------------- |
| `page`       | `#ffffff` | the card surface: panels, the toggle shell                  |
| `paper`      | `#fffcf7` | the warm shell: page background, header, score bar, footer  |
| `ink`        | `#111111` | text, and borders at `/10` … `/25`                          |
| `ink-soft`   | `#6a655f` | secondary text, labels, footer                              |
| `bark`       | `#17251e` | the selected toggle segment                                 |
| `burgundy`   | `#800020` | identity: wordmark rule, focus ring, negative delta, closing block, hero field, label plate's printed livery |
| `ok`         | `#15803d` | typical: the p05–p95 band, a positive delta                 |
| `caution`    | `#f59e0b` | unusual but observed: the extreme tail, a realism warning    |
| `danger`     | `#dc2626` | wrong or unavailable: out-of-range zone, load failure        |

### Three status families, each a fill and an ink

A status is always a **pair**: a fill for the tint and an ink for the text on
that tint. Pairing a fill with itself is a contrast bug.

| Family    | Fill      | Ink           | Tint (`/15`, `/5`) | Meaning                         |
| --------- | --------- | ------------- | ------------------ | ------------------------------- |
| `ok`      | `ok`      | `ok-ink`      | `bg-ok/15`         | typical, inside the band        |
| `caution` | `caution` | `caution-ink` | `bg-caution/15`    | unusual, extreme tail, warning  |
| `danger`  | `danger`  | `danger-ink`  | `bg-danger/5`      | out of range, failed, invalid   |

`ok`, `caution` and `danger` are fills: the slider zones, badges, the band. `*-ink` is text.
Burgundy is not a status — it is identity, and it doubles as the negative delta
because a drop in score reads as the brand's own colour rather than as an error.

There is no fourth family and no `info` colour. Informational notes are
`bg-ink/5 text-ink-soft`; they are not a state, they are a quieter paragraph.

**Stock Tailwind palettes are banned** (`rose-*`, `slate-*`, `gray-*`, …) so that
"the red one" cannot mean two different reds in two files.

## Radius, spacing, elevation

| Token             | Value    | Applies to                                    |
| ----------------- | -------- | --------------------------------------------- |
| `rounded-none`    | 0        | the wordmark box                              |
| `rounded-control` | 2px      | anything you press: buttons, chips, badges     |
| `rounded-surface` | 8px      | anything that holds content: panels, the track |
| `rounded-full`    | 9999px   | progress bars and legend dots                 |

Radius is a function of the element, not of taste: if a person clicks it, 2px; if
it contains a block of content, 8px. `rounded-[10px]` on the slider track is gone
— an 8px surface beside an 8px panel is the point.

**Spacing is Tailwind's 4px scale, unchanged** (`gap-4`, `p-4`, `px-3 py-1.5`).
It is not tokenised because it needs no vocabulary: pixels are the vocabulary.
Artwork-derived distances (`px-[15.5vw]`, `gap-[76px]`, `pt-[15vh]`) stay
arbitrary and stay on the landing, where they are geometry rather than rhythm.

**No shadows.** The only shadow in the app is the scrubber thumb's grip
(`0 0 0 2px` ring plus a 2px offset), and it exists so the thumb reads against
green, amber and the light base alike. Elevation is expressed by the border.

Borders are 1px, `border-ink/10` for a surface and `border-ink/20` … `/25` for a
control. The landing's 2px and 4px burgundy CTA borders are artwork.

The landing marks a new section with a chapter rule: a 2px `ink` line across the
viewport with a 64px `burgundy` tick on the content column (`SectionRule`). A
section that changes surface is its own boundary and does not take the rule: the
hero is a full-bleed `burgundy` field carrying `paper` type and `paper`-filled
controls (the header wears the field's colour while it sits on it), the model
sheet sits on `ink/5`, the closing block is a full `burgundy` surface, and the
footer returns to `paper`. Burgundy at that size is identity, not a status, and
the page takes it exactly twice: the opening field and the closing block. Surfaces
run edge to edge; only the content stops at 1440px, so a section's colour reaches
the viewport edge on a wide screen while its copy and rules keep the same column
as every other section.

## Primitives

`web/src/ui/` holds five files and no dependency. Each is a function, not a
framework: a variant is a lookup table, a class string is a `cx()` call.

| Export                                    | Contract                                                                                  |
| ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| `cx(...values)`                           | joins the truthy ones. No merging, no ordering.                                            |
| `FOCUS_RING`                              | `focus-visible:outline-2 focus-visible:outline-offset-2…` — see below                      |
| `WORDMARK_FOCUS`                          | the same ring at offset 4, for the small wordmark links                                    |
| `<Button>`                                | one variant (outline). `type` defaults to `button`. Accepts every button prop.             |
| `<Panel tone="default" \| "danger">`       | the 8px card: `border-ink/10 bg-page`, or the failure surface. `panelClass()` for a non-div. |
| `<Chip tone={deltaTone(n)} size="xs" \| "sm">` | a delta badge. `deltaTone()` maps a number to `up` / `down` / `flat`.               |
| `<Note tone="warn" \| "info" \| "ok" size>` | the advisory strip. Warnings never block, so this never carries an action.               |
| `<Popover label trigger open?>`            | hover-to-read, click-to-pin info surface. The panel is a disclosure group, not a modal.    |

**There is exactly one button variant.** No filled primary. The filled burgundy
rectangle exists only as the landing CTA's hover, because burgundy is the
wordmark's colour and a page of filled burgundy buttons would read as a second
brand. If a future screen needs emphasis, it needs a design conversation, not a
`variant="solid"`.

Focus: `FOCUS_RING` is `focus-visible:outline-2 focus-visible:outline-offset-2
focus-visible:outline-burgundy`. The wordmark links use offset 4, because a 32px
box needs the ring pushed further out to read as belonging to it. On the burgundy
closing block the ring switches to `paper`, so it stays visible against the
surface. There is no other focus treatment in the app; `outline: none` appears
nowhere.

## What the linter enforces

`pnpm lint:web` (wired into CI) runs ESLint with
`eslint-plugin-better-tailwindcss`, configured against `src/index.css`. It fails
on:

| Ban                       | Because                                                       |
| ------------------------- | ------------------------------------------------------------- |
| `#` in a class string     | the token is the only place a colour is decided                |
| `text-[…]`                | the scale is a closed set; a 14px that is "close to 13px" is drift |
| `rounded-[…]`             | radius follows the element, not the mood                       |
| `bg-rose-300` and friends | one red, not five                                              |
| `font-bold` and friends   | Cal Sans would be faked                                        |

It also fails on unknown classes (`text-huge`, a typo that would silently render
as nothing) and conflicting ones (`px-2 px-4`). It deliberately does **not**
enforce class order or wrapping: that is Prettier's job, and two formatters
arguing is how a codebase acquires a third.

The landing page is exempt from the class bans until ticket 0006 lands.

## Accessibility contract

Spec §8.6, made checkable.

| Pair                                  | Ratio     | Needs  |
| ------------------------------------- | --------- | ------ |
| `ink` on `page`                       | 18.88 : 1 | 4.5 : 1 |
| `ink` on `paper`                      | 18.45 : 1 | 4.5 : 1 |
| `burgundy` on `page`                  | 10.83 : 1 | 4.5 : 1 |
| `burgundy` on `paper`                 | 10.58 : 1 | 4.5 : 1 |
| `danger-ink` on `danger/5` over page  | 9.27 : 1  | 4.5 : 1 |
| `caution-ink` on `caution/15` over page | 6.59 : 1 | 4.5 : 1 |
| `ok-ink` on `ok/15` over page         | 6.62 : 1  | 4.5 : 1 |
| `ink-soft` on `page`                  | 5.77 : 1  | 4.5 : 1 |
| `ink-soft` on `paper`                 | 5.64 : 1  | 4.5 : 1 |
| `ink-soft` on `ink/5` over page       | 5.20 : 1  | 4.5 : 1 |
| `ok` on `page`                        | 5.02 : 1  | 4.5 : 1 |
| `ok` on `paper`                       | 4.90 : 1  | 4.5 : 1 |
| `danger` on `page`                    | 4.83 : 1  | 4.5 : 1 |
| `danger` on `paper`                   | 4.72 : 1  | 4.5 : 1 |

Every one of these is measured, not estimated: recompute with the WCAG relative
luminance formula before adding a pair, and add it to this table.

Two violations were fixed when the system landed, both in the landing footer's
model credit, which was 10px type:

- `text-black/45` on white → **3.36 : 1**, below the 4.5 floor. Now `ink-soft`,
  **5.77 : 1**.
- `hover:text-black/70` on the same link → the hover state is now `ink`, 18.88 : 1.

Other load-bearing rules, unchanged by the tokens:

- The slider is a real `<input type="range">` with a visible label and
  `aria-valuetext` carrying the unit. Its value is also a text field: typing
  commits as you type, Enter finishes, Escape restores the value from before the
  edit, and the `−`/`+` steppers move by one model step (the feature's declared
  increment). A reset icon appears beside the value once it differs from the
  template and returns that one parameter to baseline.
- The warnings container and a dedicated score status region are
  `aria-live="polite"`; the results panel itself is not a live region. The score
  is announced at most once per settled request, never per keystroke. Warnings
  are read from the amber `WarningIcon` popover, which carries the caution
  colour and pulses three times when it first appears.
- The amber extreme tail is never the only signal — a warning strip says so in
  words.
- `prefers-reduced-motion: reduce` zeroes every transition on `.home-page` and
  `.sandbox-page`, and keeps the warning icon still (the amber remains).

## Non-goals

Written down so nobody half-implements them:

- **No dark mode.** There is no `dark:` variant, no `prefers-color-scheme`
  branch, no theme switch. Adding one is a token-layer job — a second `@theme`
  block behind a `data-theme` attribute — not a scattering of `dark:` classes.
- **No component library.** No `cva`, no `clsx`, no `tailwind-merge`, no Radix.
  Spec §8.1: "No component library required; keep it small."
- **No motion system.** GSAP exists for the one hero entrance (ADR-0005), the
  pinned process rail, and the scroll-scrubbed unroll of the label plate. Other
  transitions are `transition-colors` on interactive elements and nothing more.

## Adding a token

1. Add it to `@theme` in `web/src/index.css`, in the section it belongs to.
2. Add a row to the table above, with its contrast pair if it carries text.
3. If the ban list needs a new pattern to keep it from being bypassed, add it to
   `web/eslint.config.js` with a message that names the replacement.
4. `pnpm lint:web && pnpm typecheck && pnpm build`.

The lint step is the enforcement. A token that is documented but not banned will
be bypassed within a month.

## Known asymmetries

- **The landing page is not migrated.** `HomePage.tsx` and `ProcessSection.tsx`
  predate this system, use `white`/`black` utilities and arbitrary sizes, and are
  exempt from the class bans. Ticket 0006 covers the move.
- **`--color-*` is not reset**, because the unmigrated landing still needs
  `white` and `black`. When ticket 0006 lands, add `--color-*: initial` and the
  stock palette becomes a compile error rather than a lint error.
- **The 3D scene hardcodes its own colours** (`three/bottle.ts`, burgundy and
  paper on the label). WebGL materials cannot read CSS variables; the values are
  duplicated there with a comment naming the token they mirror.
