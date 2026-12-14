import { Suspense } from "react";
import {
  getApprovedProfiles,
  getPublicServiceRequests,
} from "@/lib/data/directory";
import { DirectoryExplorer } from "@/components/directory/DirectoryExplorer";

export const revalidate = 60;

export default async function HomePage() {
  const [profiles, openRequests] = await Promise.all([
    getApprovedProfiles(),
    getPublicServiceRequests(),
  ]);

  return (
    <Suspense
      fallback={
        <div
          className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10"
          aria-hidden="true"
        >
          {/* Hero Skeleton */}
          <div className="overflow-hidden rounded-3xl bg-brand-primary shadow-[0_16px_40px_-16px_rgba(19,6,86,0.35)]">
            <div className="h-[3px] w-full bg-brand-gold" />
            <div className="p-6 sm:p-8 lg:p-10">
              <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-center">
                <div className="space-y-3 animate-pulse">
                  <div className="h-8 w-4/5 rounded-lg bg-white/15 sm:h-10" />
                  <div className="h-8 w-2/3 rounded-lg bg-white/15 sm:h-10" />
                  <div className="h-4 w-full max-w-xl rounded bg-white/10" />
                  <div className="h-4 w-3/4 max-w-md rounded bg-white/10" />
                  <div className="pt-1 flex items-center gap-3">
                    <div className="h-3 w-20 rounded bg-white/15" />
                    <div className="h-3 w-20 rounded bg-white/15" />
                  </div>
                </div>
                <div className="hidden rounded-2xl border border-white/10 bg-white/[0.07] p-4 space-y-3 animate-pulse lg:block">
                  <div className="h-4 w-full rounded bg-white/15" />
                  <div className="h-4 w-5/6 rounded bg-white/15" />
                  <div className="h-4 w-4/5 rounded bg-white/15" />
                </div>
              </div>

              {/* Search Dock Skeleton */}
              <div className="mt-6 h-[60px] rounded-[18px] border border-transparent bg-white p-1.5 shadow-[0_12px_28px_-8px_rgba(10,4,48,0.45)] animate-pulse" />
            </div>
          </div>

          {/* Category Pills Skeleton */}
          <div className="mt-5 flex gap-2 overflow-hidden animate-pulse">
            {[0, 1, 2, 3].map((chip) => (
              <div
                key={chip}
                className="h-11 w-28 shrink-0 rounded-full bg-slate-200/70"
              />
            ))}
          </div>

          {/* Card Grid Skeleton */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-transparent bg-white ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] animate-pulse"
              >
                <div className="space-y-4 p-5">
                  <div className="flex items-start gap-3">
                    <div className="size-12 shrink-0 rounded-full bg-slate-200/80" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-4 w-36 rounded bg-slate-200/80" />
                      <div className="h-3.5 w-48 rounded bg-slate-100" />
                      <div className="h-3 w-32 rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <div className="h-5 w-16 rounded-md bg-slate-100" />
                    <div className="h-5 w-20 rounded-md bg-slate-100" />
                    <div className="h-5 w-14 rounded-md bg-slate-100" />
                  </div>
                  <div className="h-3.5 w-40 rounded bg-slate-100" />
                </div>
                <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-3">
                  <div className="h-11 w-28 rounded-xl bg-slate-100" />
                  <div className="h-11 flex-1 rounded-xl bg-slate-200/80" />
                </div>
              </div>
            ))}
          </div>
        </div>
      }
    >
      <DirectoryExplorer profiles={profiles} openRequests={openRequests} />
    </Suspense>
  );
}
