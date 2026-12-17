import Image from "next/image";

interface OrvilynCreditProps {
  inverted?: boolean;
}

export function OrvilynCredit({ inverted = false }: OrvilynCreditProps) {
  return (
    <a
      href="https://orvilyn.com"
      target="_blank"
      rel="noopener noreferrer"
      className={
        inverted
          ? "group inline-flex items-center gap-1.5 text-xs text-slate-300 transition-colors duration-150 ease-[var(--ease-out)] hover:text-white"
          : "group inline-flex items-center gap-1.5 text-xs text-slate-500 transition-colors duration-150 ease-[var(--ease-out)] hover:text-slate-700"
      }
    >
      <span>Built by</span>
      <span
        className={
          inverted
            ? "inline-flex items-center gap-1 font-semibold text-[#FF7A26] transition-colors duration-150 ease-[var(--ease-out)] group-hover:text-[#FF914D] group-hover:underline"
            : "inline-flex items-center gap-1 font-semibold text-[#E85A06] transition-colors duration-150 ease-[var(--ease-out)] group-hover:text-[#FF6A13] group-hover:underline"
        }
      >
        <Image
          src="/brand/orvilyn-mark.png"
          alt="Orvilyn logo"
          width={16}
          height={16}
          className="h-4 w-4 shrink-0 rounded-xs object-contain"
        />
        <span>Orvilyn</span>
      </span>
    </a>
  );
}
