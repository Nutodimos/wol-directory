import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
}

/**
 * Renders the KingdomLink geometric mark and wordmark lockup.
 */
export function BrandLogo({
  compact = false,
  showTagline = false,
}: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={
          compact
            ? "h-9 w-9 shrink-0 sm:h-10 sm:w-10"
            : "h-10 w-10 shrink-0"
        }
      >
        <rect width="64" height="64" rx="16" fill="#064E29" />
        <circle cx="32" cy="12.5" r="2.6" fill="#D82020" />
        <path
          d="M16.5 22L24 28.5L32 19.5L40 28.5L47.5 22L45 32.5H19L16.5 22Z"
          stroke="#FFFFFF"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="15.5"
          y="37"
          width="19.5"
          height="13"
          rx="6.5"
          stroke="#FFFFFF"
          strokeWidth="3.8"
        />
        <path
          d="M29 43.5A6.5 6.5 0 0 1 35.5 37"
          stroke="#064E29"
          strokeWidth="7.2"
          strokeLinecap="round"
        />
        <rect
          x="29"
          y="37"
          width="19.5"
          height="13"
          rx="6.5"
          stroke="#FFFFFF"
          strokeWidth="3.8"
        />
        <path
          d="M35 43.5A6.5 6.5 0 0 1 28.5 50"
          stroke="#064E29"
          strokeWidth="7.2"
          strokeLinecap="round"
        />
        <path
          d="M35 43.5A6.5 6.5 0 0 1 28.5 50"
          stroke="#FFFFFF"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
      </svg>

      <span className="flex flex-col">
        <span
          className={
            compact
              ? "text-lg font-bold tracking-tight text-brand-primary sm:text-xl"
              : "text-xl font-bold tracking-tight text-brand-primary"
          }
          aria-label={SITE_NAME}
        >
          <span>Kingdom</span>
          <span className="text-ink-primary">Link</span>
        </span>
        {showTagline ? (
          <span className="text-xs font-normal text-ink-muted">
            {SITE_TAGLINE}
          </span>
        ) : null}
      </span>
    </span>
  );
}
