import Link from "next/link";

export default function MemberNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)]">
        <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900">
          Profile not found
        </h1>
        <p className="mt-2 text-pretty text-sm leading-relaxed text-slate-600">
          This listing is paused or no longer available. Browse other Well of
          Life members instead.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97]"
        >
          Back to Directory
        </Link>
      </div>
    </div>
  );
}
