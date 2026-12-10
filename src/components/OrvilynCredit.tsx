import Image from "next/image";

export function OrvilynCredit() {
  return (
    <a
      href="https://orvilyn.com"
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex items-center gap-1.5 text-xs text-slate-500 transition-colors duration-150 hover:text-slate-700"
    >
      <span>Built by</span>
      <span className="inline-flex items-center gap-1 font-semibold text-[#E85A06] group-hover:text-[#FF6A13] group-hover:underline">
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
