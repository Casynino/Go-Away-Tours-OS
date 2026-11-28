import Image from 'next/image';

type Props = { tone?: 'white' | 'teal'; className?: string; priority?: boolean };

/** Official logo (bird, Africa outline, wordmark and tagline). Size it with a height class. */
export function Logo({ tone = 'white', className = 'h-16 w-auto', priority }: Props) {
  return (
    <Image
      src={`/brand/logo-${tone}.svg`}
      alt="Go Away Tours & Travel"
      width={721}
      height={505}
      unoptimized
      priority={priority}
      className={className}
    />
  );
}
