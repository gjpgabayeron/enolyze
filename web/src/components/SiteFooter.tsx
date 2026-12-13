import giantWordmark from '../assets/home/wordmark-giant.svg';
import wordmark from '../assets/home/wordmark-enolyzer.svg';

const SIMULATOR_URL = '/simulator';
const REPOSITORY_URL = 'https://github.com/gjpgabayeron/enolyze';
const MODEL_CREDIT_URL =
  'https://sketchfab.com/3d-models/3d-wine-bottle-model-399587f06b894b00bea59ee03841dbb6';

const LINK_CLASS =
  'transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy';

const LINKS = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'The model', href: '#model' },
  { label: 'Simulator', href: SIMULATOR_URL },
  { label: 'GitHub', href: REPOSITORY_URL },
];

/**
 * The page ends here: no 3D, no CTA banner, just the provenance and the one
 * disclaimer the contract requires (docs/landing-content-brief.md §1.1), then
 * the wordmark printed huge and cropped by the bottom of the page — the label
 * the bottle carried, at the scale the page can afford.
 */
export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-page">
      <div className="mx-auto max-w-[1440px] px-6 pt-16 sm:px-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <a
              href="/"
              aria-label="Enolyzer home"
              className="inline-block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
            >
              {/* The wordmark is a solid black SVG, so the burgundy is painted
                  through it as a mask rather than filtered towards a colour. */}
              <span
                aria-hidden
                className="block h-7 w-[167px] bg-burgundy"
                style={{
                  maskImage: `url(${wordmark})`,
                  maskSize: 'contain',
                  maskRepeat: 'no-repeat',
                  maskPosition: 'left center',
                  WebkitMaskImage: `url(${wordmark})`,
                  WebkitMaskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'left center',
                }}
              />
              <span className="sr-only">Enolyzer</span>
            </a>
            <p className="mt-5 max-w-[36ch] text-sm leading-6 text-ink-soft">
              A wine-chemistry what-if simulator. Every score is a model estimate, not a
              measurement.
            </p>
          </div>

          <nav aria-label="Footer" className="lg:col-span-3">
            <p className="label text-ink-soft">Explore</p>
            <ul className="mt-5 grid gap-2.5 font-cal text-base tracking-[-0.02em]">
              {LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    {...(link.href.startsWith('http')
                      ? { target: '_blank', rel: 'noreferrer' }
                      : {})}
                    className={LINK_CLASS}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-4">
            <p className="label text-ink-soft">Data and credits</p>
            <p className="mt-5 text-sm leading-6 text-pretty text-ink-soft">
              UCI Wine Quality (Cortez et al., 2009),{' '}
              <span className="whitespace-nowrap">CC BY 4.0</span>. Portuguese Vinho Verde; 6,497
              raw records, 5,320 after removing exact duplicates.
            </p>
            <p className="mt-4 text-sm leading-6 text-pretty text-ink-soft">
              Bottle model:{' '}
              <a
                href={MODEL_CREDIT_URL}
                target="_blank"
                rel="noreferrer"
                className="whitespace-nowrap underline underline-offset-2 hover:text-ink"
              >
                “3D Wine Bottle” by Johana-PS
              </a>
              , <span className="whitespace-nowrap">CC BY 4.0</span>.
            </p>
          </div>
        </div>

        <div className="mt-14 border-t border-ink/10 pt-6">
          <p className="max-w-[92ch] text-sm leading-6">
            Patterns in observational lab data, not causal effects. Not a replacement for bench
            trials.
          </p>
        </div>
      </div>

      {/* Cropped by the page edge on purpose: the wordmark is the last thing the
          reader sees, and it does not fit. */}
      <img
        src={giantWordmark}
        alt=""
        aria-hidden
        className="mt-8 -mb-10 block w-full max-w-none select-none"
      />
    </footer>
  );
}
