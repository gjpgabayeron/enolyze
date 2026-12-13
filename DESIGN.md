---
name: Enolyze
description: A wine-quality simulator set like an estate's bound lab notebook - warm paper, press ink, one oxblood accent, tabular figures.
colors:
  page: '#ffffff'
  paper: '#fffcf7'
  ink: '#111111'
  ink-soft: '#6a655f'
  bark: '#17251e'
  track: '#252c29'
  burgundy: '#800020'
  ok: '#15803d'
  ok-ink: '#0f5c2c'
  caution: '#f59e0b'
  caution-ink: '#7c4a03'
  danger: '#dc2626'
  danger-ink: '#7f1d1d'
typography:
  display:
    fontFamily: 'Cal Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    fontSize: '36px'
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: 'normal'
  headline:
    fontFamily: 'Cal Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    fontSize: '24px'
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 'normal'
  title:
    fontFamily: 'Cal Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    fontSize: '20px'
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 'normal'
  body:
    fontFamily: 'IBM Plex Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
    fontSize: '13px'
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 'normal'
  label:
    fontFamily: 'IBM Plex Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
    fontSize: '11px'
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: '0.88px'
  poster:
    fontFamily: 'Cal Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    fontSize: '48px'
    fontWeight: 400
    lineHeight: 52px
    letterSpacing: 'normal'
  hero:
    fontFamily: 'Cal Sans, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif'
    fontSize: '60px'
    fontWeight: 400
    lineHeight: 64px
    letterSpacing: 'normal'
rounded:
  none: '0px'
  control: '2px'
  surface: '8px'
  full: '9999px'
spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '6': '24px'
  '8': '32px'
  '12': '48px'
  '16': '64px'
components:
  button-outline:
    backgroundColor: transparent
    textColor: '{colors.ink}'
    typography: '{typography.body}'
    rounded: '{rounded.control}'
    padding: '6px 12px'
  button-outline-hover:
    textColor: '{colors.ink}'
    rounded: '{rounded.control}'
    padding: '6px 12px'
  panel-default:
    backgroundColor: '{colors.page}'
    textColor: '{colors.ink}'
    rounded: '{rounded.surface}'
    padding: '16px'
  panel-danger:
    textColor: '{colors.danger-ink}'
    rounded: '{rounded.surface}'
    padding: '16px'
  chip-up:
    textColor: '{colors.ok-ink}'
    rounded: '{rounded.control}'
    padding: '2px 8px'
  chip-down:
    textColor: '{colors.burgundy}'
    rounded: '{rounded.control}'
    padding: '2px 8px'
  chip-flat:
    textColor: '{colors.ink-soft}'
    rounded: '{rounded.control}'
    padding: '2px 8px'
  note-warn:
    textColor: '{colors.caution-ink}'
    rounded: '{rounded.control}'
    padding: '8px 12px'
  note-info:
    textColor: '{colors.ink-soft}'
    rounded: '{rounded.control}'
    padding: '8px 12px'
  note-ok:
    textColor: '{colors.ok-ink}'
    rounded: '{rounded.control}'
    padding: '8px 12px'
  toggle-segment-active:
    backgroundColor: '{colors.bark}'
    textColor: '{colors.paper}'
    rounded: '{rounded.control}'
    padding: '4px 12px'
  toggle-segment-idle:
    backgroundColor: transparent
    textColor: '{colors.ink-soft}'
    rounded: '{rounded.control}'
    padding: '4px 12px'
---

# Design System: Enolyze

## Overview

**Creative North Star: "The Estate Notebook"**

Enolyze is an estate winery's bound lab notebook, printed on good stock. The page is warm paper; the type is press ink; the one luxury accent is oxblood foil on the spine. Numbers are entered in a working hand — tabular, one decimal, aligned in a column — because a notebook is judged by whether its figures can be compared, not by whether its margins are decorated. Premium here is weight of paper and exactness of figure, never shine: there is no gold, no gradient, no glow, and no shadow pretending that a card floats.

Two registers share one system. The landing page is the notebook's cover plate: poster-scale Cal Sans, full-bleed surfaces, a chapter rule between sections. The simulator is the ruled page inside: 13px body text, 11px uppercase labels, a 36px score, four parameter groups. They use the same stock, the same two faces, the same oxblood, and the same hairline. Only scale and density change, because a second palette would read as a second brand, and a dashboard would read as a different product.

The system refuses the console. There are no metric tiles, no badge walls, no shadowed panels, no sidebar chrome. Information earns its place by being set in a column, not by being boxed.

**Key Characteristics:**

- Warm paper (`#fffcf7`) over sheet white (`#ffffff`), never gray, with a 10% paper-grain overlay on the simulator shell.
- Depth by hairline: 1px `ink` at 10–25% opacity. Exactly one shadow exists in the whole product, under the scrubber thumb.
- One accent, used rarely: oxblood burgundy is the wordmark rule, the focus ring, the negative delta, the closing block, or the hero field — one full-bleed chapter per page, never a filled action.
- Two faces with fixed jobs: Cal Sans 400 for display only, IBM Plex Sans for every word of text and every figure.
- A closed nine-step type scale; a size outside it fails to compile.
- Status is always a fill-and-ink pair, and never the only signal.
- Controls take a 2px radius, surfaces 8px, progress and contribution bars a full pill.
- Dense in content, unhurried in space: Tailwind's 4px rhythm, no ornamental air.

Two landing components — `HomePage.tsx` and `ProcessSection.tsx` — still predate this system and carry a temporary exemption from the token bans (ticket 0006). They are the one place the rules below are not yet true; do not copy their arbitrary sizes or `white`/`black` utilities into new work.

The operating notes — lint bans, measured contrast pairs, the token-addition procedure — live in `docs/design-system.md`. This file is the portable contract; that file is the workshop manual.

## Colors

A warm, low-saturation palette of paper, ink and bottle glass, with a single oxblood note and three functional status families. Colour never carries meaning alone.

### Primary

- **Oxblood Burgundy** (`#800020`): identity, not emphasis. The rule beside the wordmark, the keyboard focus ring, the negative delta, the closing block on the landing, the hero field, the label plate's printed livery. It is the only chromatic colour allowed to appear without a status meaning.

### Secondary

- **Bottle-Glass Bark** (`#17251e`): the selected segment of the wine-type toggle, and the darkest ink available for a filled control. It reads as green glass in shadow, not as black.
- **Cellar Track** (`#252c29`): the slider's base track — the surface the green, amber and red bands are painted onto. It must stay dark enough that a white band edge reads at 10px.

### Tertiary

- **Vine Green** (`#15803d` fill, `#0f5c2c` ink): typical — the p05–p95 band, a positive delta, a score that is pending.
- **Amber Tail** (`#f59e0b` fill, `#7c4a03` ink): unusual but observed — the extreme tail, a realism warning.
- **Signal Red** (`#dc2626` fill, `#7f1d1d` ink): wrong or unavailable — the out-of-range zone, a failed load, an invalid response.

This is a functional trio, not decoration. There is no fourth family and no `info` colour; an informational note is `bg-ink/5` with `ink-soft` text.

### Neutral

- **Sheet White** (`#ffffff`): the page itself, and the simulator's canvas.
- **Warm Paper** (`#fffcf7`): the raised surface — header, mobile score bar, toggle shell, footer return.
- **Press Ink** (`#111111`): all text, and every border at 10–25% opacity.
- **Soft Graphite** (`#6a655f`): secondary text, labels, units, the footer, advisory paragraphs.

### Named Rules

**The One Oxblood Rule.** Burgundy takes one role in a screen region and no second appearance: the wordmark rule, or a focus ring, or the closing block, or a negative delta, or the hero field. The label plate's wordmark and the fold line that trails its unroll are a single printed livery, so they count as one role. Its rarity is what makes it read as a label on the bottle rather than as a button.

**The Fill-and-Ink Rule.** A status colour is used as a fill with its `*-ink` partner as text. Setting text in `ok`, `caution` or `danger` at small sizes is a contrast bug, not a style choice.

**The No Fourth Status Rule.** If something needs a colour that is not paper, ink, bark, burgundy, or one of the three status pairs, it does not need a colour. It needs a sentence.

## Typography

**Display Font:** Cal Sans (with `ui-sans-serif`, `system-ui`, `-apple-system`, `Segoe UI`, sans-serif)
**Body Font:** IBM Plex Sans (with `ui-sans-serif`, `system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, sans-serif)

**Character:** A geometric display face with a stamped-label tightness, set against a humanist-tech body whose numerals behave like an instrument readout. Cal Sans supplies voice; Plex supplies evidence.

### Hierarchy

- **Display** (400, 36/40, normal tracking): the simulator's expected score, landing section titles. The landing may step up to `poster` (48/52) and `hero` (60/64); nothing in the simulator is set above 36px.
- **Headline** (400, 24/32): mobile score, load-error title, landing step headings at `sm`.
- **Title** (400, 20/28): parameter-group summaries and step headings — the smallest Cal Sans permitted inside the simulator.
- **Body** (400, 13/20): body copy, control labels, notes, buttons; 16/24 for slider values and small in-body headings. Keep prose columns at 52–92ch where the layout allows.
- **Label** (500, 11/16, `0.88px`, uppercase): scale names, field-group captions, status words, mock notices. Implemented as the `label` utility so the element can stay an `h2`, `dt`, `span` or `p`.

### Named Rules

**The No Fake Weight Rule.** Cal Sans ships weight 400 only. `font-bold`, `font-semibold`, `font-extrabold` and `font-black` are banned outright: the browser would synthesize a smear, not a weight. Emphasis in the display face comes from size and space.

**The Numbers Are Not Display Rule.** Every figure — score, delta, slider value, table cell — is IBM Plex Sans with `tabular-nums`. A number that changes width while a slider moves cannot be compared.

**The Closed Scale Rule.** The nine steps are the entire vocabulary. `text-[14px]`, `text-3xl` and a stock pairing are compile or lint failures, not near-misses.

## Layout

Two spatial models, one grid.

The landing page runs full-bleed surfaces with content stopped at `1440px`; a section's colour reaches the viewport edge while its copy and rules share one column. The simulator is a fixed shell of `max-width: 1600px`: a 56px header on `paper/90` with a backdrop blur, then a flex row at `lg` — parameters in the flexible column, a `26rem` (416px) results rail — with `48px` between them. Each pane scrolls independently inside the shell; the page itself does not.

Mobile collapses to one scrolling column: the results rail becomes a score bar pinned above the parameters, the results pane follows the sliders, and the header keeps only the wordmark and `ABOUT`/`GITHUB`.

Spacing is Tailwind's untouched 4px scale (`gap-4`, `p-4`, `px-3 py-1.5`, `gap-8` between parameter groups). Artwork distances on the landing (`px-[15.5vw]`, `gap-[76px]`, `pt-[15vh]`) are geometry, not rhythm, and stay arbitrary there. A landing section is marked by a chapter rule: a 2px `ink` line across the viewport with a 64px `burgundy` tick on the content column. A section that changes surface is its own boundary and takes no rule.

**The One Column Rule.** Every section's text, rules and figures align to the same content column. Full-bleed colour is allowed; full-bleed text is not.

## Elevation & Depth

Flat by construction. Depth is a hairline border plus a tonal step, never a shadow: `border-ink/10` around a surface, `border-ink/20`–`/25` around a control, `bg-ink/5` for a recessed block, `bg-paper` for a raised one. The header's `backdrop-blur-sm` over `paper/90` is the only translucency in the product, and it exists to keep text legible over scrolled content, not to suggest glass.

The single exception is the scrubber thumb, which carries a 2px dark ring plus a 2px offset shadow so its position reads against green, amber and the dark track alike. That shadow is a legibility device, and it may not be reused as decoration.

### Shadow Vocabulary

- **Scrubber grip** (`0 0 0 2px rgb(16 24 21 / 0.7), 0 2px 6px rgb(0 0 0 / 0.4)`): the range thumb only. Nowhere else.

### Named Rules

**The Hairline Rule.** If an element needs separating, change one of three things: a 1px border's opacity, a background tint, or the space around it. There is no fourth option.

**The One Shadow Rule.** A second `box-shadow` in the codebase is a design decision, and it needs a written reason as good as the thumb's.

## Shapes

Corner radius is a function of the element, not a mood: if a person presses it, `2px`; if it holds a block of content, `8px`; if it measures progress or contribution, `9999px`; if it is the wordmark box, `0`.

Borders are 1px everywhere except the landing's CTA artwork, which may carry a 2px or 4px burgundy rule. Nothing is clipped except the slider frame, where `overflow-hidden` keeps the coloured bands inside the 8px surface, and the label plate's unroll cut (The Unroll Rule). There are no circles, no squircles, no glass cards, and no corner ornament.

**The Press-or-Hold Rule.** Two radii carry the whole interface: `control` for anything interactive, `surface` for anything containing. A third value for a single component is drift.

**The Unroll Rule.** One sheet on the landing, the label plate, may be revealed by a straight horizontal cut that travels down as the pin scrolls. A 2px burgundy fold line rides the cut while it moves and belongs to the plate's printed livery, not to the page accent. No other surface may be clipped or revealed this way, and under `prefers-reduced-motion: reduce` the sheet is simply present with no cut and no fold line.

**The Burgundy Field.** One section per page may reverse the sheet: a full-bleed burgundy field behind the hero, carrying paper type, paper-filled controls, and a header that takes the field's colour instead of paper while it sits on the colour. The field is the bottle's label enlarged to a chapter, so its ink is the label's cream (`paper`), never `page` white, and the wordmark inverts rather than being redrawn in the accent. It ends exactly at the hero's bottom edge. No other section may take the field, and burgundy never becomes a section background further down the page.

## Components

Precise and quiet. Actions are outline-only; the sliders are the primary action of the product, and a filled button would lie about that. Each primitive is a function with a lookup table, not a framework.

### Buttons

- **Shape:** 2px radius (`rounded-control`), 1px `ink/20` border, `6px 12px` padding.
- **Primary (the only variant):** transparent fill, `ink` text at 13px/500. There is deliberately no solid variant; the landing CTA's burgundy fill exists only on hover, as artwork.
- **Hover / Focus:** `hover:bg-ink/5` with `transition-colors`; focus is a 2px burgundy outline at 2px offset. Disabled drops to 50% opacity and `cursor-not-allowed`.

### Chips

- **Style:** inline pill at 2px radius, 13px (or 11px in `xs`), 500 weight, `tabular-nums`, `2px 8px` padding.
- **Tones:** up is `bg-ok/15 text-ok-ink`; down is `bg-burgundy/10 text-burgundy`; flat is `bg-ink/5 text-ink-soft`. `deltaTone()` is the only place a number becomes a direction, and the sign is always printed beside it.

### Cards / Containers

- **Corner Style:** 8px (`rounded-surface`).
- **Background:** `bg-white/85` over the page for the default card; `bg-danger/5` for the failure card.
- **Border:** 1px `ink/10` default, `danger/30` for danger.
- **Internal Padding:** 16px.
- **Shadow Strategy:** none — see Elevation.

### Inputs / Fields

- **Range slider (signature):** a real `<input type="range">` laid over a 40px track at 8px radius. The track's paint is the data: green `ok/70` for p05–p95, amber `caution/32` outside it but inside the observed min–max, red `danger/55` beyond the training data. The thumb is a 10×30px white grip with the dark ring. Focus is the burgundy outline on the frame, so the ring never covers a band boundary.
- **Wine-type toggle:** a `paper` shell at 8px radius with 4px padding; the selected segment is `bark` fill with `paper` text, the idle segment `ink-soft` with a `hover:bg-ink/5` wash. `aria-pressed` carries the state; colour never does.
- **Readonly features:** no track at all. Label and value in `ink-soft`, plus an 11px uppercase `reported` tag on `ink/5`.

### Navigation

The simulator header is 56px, `paper/90` with a bottom hairline; a 32px square wordmark at 0 radius on the left, and `HOW IT WORKS` / `ABOUT` / `GITHUB` in Cal Sans 16px with `-0.02em` tracking. Links fade to 60% on hover; focus uses the wider 4px offset because the box is small. On mobile the second link is hidden and the wordmark plus two links remain.

### Advisory strips

`Note` is a full-width tinted paragraph at 2px radius, 13px or 11px: `caution/15` with `caution-ink` for warnings, `ink/5` with `ink-soft` for information, `ok/15` with `ok-ink` for a positive state. It never contains an action, because warnings never block.

## Do's and Don'ts

### Do:

- **Do** set every figure in IBM Plex Sans with `tabular-nums`, and print the score to one decimal.
- **Do** separate with a hairline, a tint, or space — in that order of preference.
- **Do** pair every status fill with its `*-ink` for text, and repeat the meaning in words.
- **Do** keep the oxblood to one appearance per screen region.
- **Do** use `text-xs` through `text-display` in the simulator, and reserve `poster`/`hero` for landing artwork.
- **Do** let the landing be a poster and the simulator be a ruled sheet; change scale and density, not palette.
- **Do** wrap long class strings in `cx()` and put focus on `FOCUS_RING`, so drift has one place to happen.

### Don't:

- **Don't** build a dashboard: no metric tiles, badge walls, shadowed cards, or sidebar chrome.
- **Don't** add a filled primary button, a second accent, or a fourth status colour.
- **Don't** add a shadow, a gradient, a glow, or a glass panel. The thumb is the exception, not a precedent.
- **Don't** use `font-bold` or any weight above 500 in either face.
- **Don't** use a type size or radius outside the token scale, or a stock Tailwind palette colour.
- **Don't** copy the unmigrated landing's arbitrary sizes, `white`/`black` utilities, or oversized headings into new components.
- **Don't** imply causation or certainty in copy: no "will improve", "causes", "recommended", "optimal" or "best"; the estimate is directional and its error is shown with it.
