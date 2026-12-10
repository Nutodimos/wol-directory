import Image from "next/image";

interface BrandLogoProps {
  compact?: boolean;
}

/**
 * Renders the official RCCG Well of Life Youth Church horizontal logo lockup.
 */
export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center select-none">
      <Image
        src="/brand/wol-official-logo.png"
        alt="RCCG Well of Life Youth Church"
        width={930}
        height={360}
        priority
        className={
          compact
            ? "h-12 w-auto shrink-0 sm:h-14"
            : "h-16 w-auto shrink-0 sm:h-[72px]"
        }
      />
    </span>
  );
}
