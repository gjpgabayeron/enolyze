import wordmark from '../assets/home/wordmark-enolyzer.svg';
import { cx } from '../ui/cx';

const TONE = {
  ink: 'bg-ink',
  burgundy: 'bg-burgundy',
  paper: 'bg-paper',
} as const;

type Props = {
  tone?: keyof typeof TONE;
  className?: string;
};

/**
 * The ENOLYZER wordmark, painted through the solid SVG as a mask so it can take
 * any token colour. Decorative: the link that wraps it carries the name.
 */
export function Wordmark({ tone = 'ink', className }: Props) {
  return (
    <span
      aria-hidden
      className={cx('block', TONE[tone], className)}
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
  );
}
