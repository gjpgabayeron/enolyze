---
id: 6
title: Migrate the landing page onto the design system
status: ready
blocks: []
---
# Migrate the landing page onto the design system

**Why.** The design system (ADR-0006, `docs/design-system.md`) covers the
simulator. `HomePage.tsx` and `ProcessSection.tsx` predate it: they use `white`
and `black` rather than `page` and `ink`, and they are the only two files exempt
from the token bans in `web/eslint.config.js`. An exemption with a ticket number
is a plan; an exemption without one is a leak.

**Does.** Replaces the landing's stock palette utilities with the semantic
tokens, moves its repeated shapes onto `Panel` where a panel is what they are,
and deletes the lint exemption — including resetting `--color-*` in `@theme` so
that `bg-white` and `text-black` stop compiling rather than merely failing lint.

**Not in scope.** The landing's typography is a poster, not an interface: Cal
Sans below 20px, `tracking-[-0.02em]`, `leading-none` and the arbitrary
`px-[15.5vw]` / `gap-[76px]` geometry all stay. The rule that governs the
simulator's display face does not govern artwork, and the design doc says so.

**Starting state (2026-12-10).** The scale that replaced Tailwind's numeric ramp
no longer defines `text-3xl`, `text-4xl`, `text-5xl` or `text-6xl`, and
`text-2xl` is 30px rather than 24px. The landing still uses all five. Tailwind
emits no CSS for an undefined step, so those headings currently render at the
inherited size — this is the first thing to fix, and it is why the file is exempt
from the class rules until it is fixed.

**Done when.**

- [ ] `web/eslint.config.js` no longer contains the `files:` block exempting
      `HomePage.tsx` and `ProcessSection.tsx`. *(Checked by grep: no occurrence
      of `no-restricted-classes': 'off'`.)*
- [ ] `@theme` opens with `--color-*: initial`, so `bg-white`, `text-black` and
      `border-black/10` are no longer utilities. *(Checked by `pnpm lint:web`
      reporting them as unknown classes — not by `typecheck`: a missing utility
      is not a type error, and Tailwind emits no CSS for it, so the build stays
      green while the element loses its background. Lint is the only check that
      catches this.)*
- [ ] Every colour on the landing resolves to a token: `bg-page`, `text-ink`,
      `text-ink-soft`, `border-ink/10`, `border-burgundy`, `text-burgundy`.
      *(Checked by `rg '#[0-9a-fA-F]{3,8}' web/src/components/HomePage.tsx
      web/src/components/ProcessSection.tsx` returning nothing.)*
- [ ] The page is unchanged at 1440, 1024 and 390 within 2px per measurable box:
      hero artboard, wordmark box, CTA rect, section headings. *(Checked by
      screenshot diff against the commit before this ticket.)*
- [ ] The load-bearing copy still ships: the `<h1 class="sr-only">`, the
      "A WINE-CHEMISTRY SANDBOX" eyebrow, the CC BY 4.0 bottle credit at
      ≥ 4.5 : 1, and both `START ENOLYZING` links pointing at the simulator.
      *(Checked by reading the rendered DOM at 1440.)*
- [ ] `docs/design-system.md` §Known asymmetries drops the landing bullet, and
      §Where it lives no longer needs to explain the exemption.

**Verify.**

```bash
pnpm lint:web && pnpm typecheck && pnpm build
```

Then load `/?view=home` at 1440×900, 1024×768 and 390×844 with the previous
build in a second tab, and compare the hero, the process section and the footer
credit.

**Why the visual diff and not just the build.** Deleting the `--color-*`
namespace does not fail `typecheck`, and Tailwind emits no CSS for an unknown
utility rather than failing the build. An unmigrated `bg-white` would therefore
pass every command above and render as a transparent hero. The lint rule and the
screenshot are the two checks that can see it.
