import Link from "next/link";

export default function MemberNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className="liquid-glass-card rounded-2xl p-8 text-center">
        <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900">
          Profile not found
        </h1>
        <p className="mt-2 text-pretty text-sm leading-relaxed text-slate-600">
          This listing is paused or no longer available. Browse other Well of
          Life members instead.
        </p>
        <Link
          href="/"
          className="liquid-cta-sheen mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97]"
        >
          Back to Directory
        </Link>
      </div>
    </div>
  );
}
