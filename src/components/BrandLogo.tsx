import Image from "next/image";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
}

/**
 * Renders the official WOL Youth mark and KingdomLink wordmark lockup.
 */
export function BrandLogo({
  compact = false,
  showTagline = false,
  inverted = false,
}: BrandLogoProps) {
  const markImage = (
    <Image
      src="/brand/wol-official-mark.png"
      alt=""
      aria-hidden="true"
      width={44}
      height={44}
      className={
        compact
          ? "h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
          : "h-10 w-10 shrink-0 object-contain"
      }
      priority
    />
  );

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {inverted ? (
        <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white p-1">
          {markImage}
        </span>
      ) : (
        markImage
      )}

      <span className="flex flex-col">
        <span
          className={
            compact
              ? "font-display text-lg font-bold tracking-tight sm:text-xl"
              : "font-display text-xl font-bold tracking-tight"
          }
          aria-label={SITE_NAME}
        >
          <span className={inverted ? "text-white" : "text-brand-navy"}>
            Kingdom
          </span>
          <span
            className={inverted ? "text-brand-gold-light" : "text-[#E2A116]"}
          >
            Link
          </span>
        </span>
        {showTagline ? (
          <span
            className={
              inverted
                ? "text-xs font-normal text-slate-300"
                : "text-xs font-normal text-ink-muted"
            }
          >
            {SITE_TAGLINE}
          </span>
        ) : null}
      </span>
    </span>
  );
}
