---
id: 9
title: Ship the marketing assets and SEO metadata
status: done
blocks: []
---
# Ship the marketing assets and SEO metadata

**Why.** The landing page and simulator had no social preview, no PWA icon set,
no sitemap, and no explicit crawl policy. The Figma **Assets** section supplies
the branded OG, README, and social-preview artwork.

**Does.** Exports the Figma assets into `web/public/` and `docs/assets/`, adds
the Open Graph, Twitter, canonical, and JSON-LD tags, a web app manifest, a
32 px favicon fallback, an Apple touch icon, `robots.txt`, and `sitemap.xml`.

**Done when.**

- [x] `og-image.jpg` is 1200×630 and referenced with an absolute URL.
- [x] `github-readme-banner.png` is 1600×400 and rendered in the README.
- [x] `github-social-preview.jpg` is 1280×640 and under GitHub's 1 MB limit.
- [x] The icon set (32, 180, 192, 512) exists and the manifest references it.
- [x] `robots.txt` and `sitemap.xml` are served from `web/public/`.
- [x] `pnpm build`, `prettier --check .`, and `pnpm docs:check` pass.

**Verify.** `pnpm build`, then inspect `web/dist/index.html` and the copied
public assets; run a social-share preview against the deployed URL.
