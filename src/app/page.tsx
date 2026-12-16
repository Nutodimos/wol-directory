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
          <div className="liquid-glass-hero rounded-3xl">
            <div className="relative z-[2] p-5 sm:p-8 lg:p-10">
              <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-center">
                <div className="space-y-3 animate-pulse">
                  <div className="h-8 w-4/5 rounded-lg bg-brand-primary/10 sm:h-10" />
                  <div className="h-8 w-2/3 rounded-lg bg-brand-primary/10 sm:h-10" />
                  <div className="h-4 w-full max-w-xl rounded bg-brand-primary/8" />
                  <div className="h-4 w-3/4 max-w-md rounded bg-brand-primary/8" />
                  <div className="pt-1 flex items-center gap-3">
                    <div className="h-3 w-20 rounded bg-brand-primary/10" />
                    <div className="h-3 w-20 rounded bg-brand-primary/10" />
                  </div>
                </div>
                <div className="hidden rounded-2xl border border-white/85 bg-white/65 p-4 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_4px_16px_-10px_rgba(6,78,41,0.14)] animate-pulse lg:block">
                  <div className="h-4 w-full rounded bg-brand-primary/10" />
                  <div className="h-4 w-5/6 rounded bg-brand-primary/8" />
                  <div className="h-4 w-4/5 rounded bg-brand-primary/10" />
                </div>
              </div>

              {/* Search Dock Skeleton */}
              <div className="mt-5 sm:mt-6 h-[60px] rounded-[20px] border border-white/95 bg-white/90 p-1.5 shadow-[0_0_0_1px_rgba(6,78,41,0.07),inset_0_1px_0_#ffffff,0_14px_30px_-14px_rgba(6,78,41,0.18)] animate-pulse" />
            </div>
          </div>

          {/* Category Pills Skeleton */}
          <div className="-mx-4 mt-5 flex gap-2 overflow-hidden px-4 animate-pulse sm:mx-0 sm:px-0">
            {[0, 1, 2, 3].map((chip) => (
              <div
                key={chip}
                className="h-11 w-28 shrink-0 rounded-full liquid-glass-pill"
              />
            ))}
          </div>

          {/* Card Grid Skeleton */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="flex flex-col justify-between overflow-hidden rounded-2xl liquid-glass-card animate-pulse"
              >
                <div className="space-y-4 p-5">
                  <div className="flex items-start gap-3">
                    <div className="size-12 shrink-0 rounded-full bg-brand-primary/10" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-4 w-36 rounded bg-brand-primary/10" />
                      <div className="h-3.5 w-48 rounded bg-brand-primary/8" />
                      <div className="h-3 w-32 rounded bg-brand-primary/8" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <div className="h-5 w-16 rounded-md bg-brand-primary/8" />
                    <div className="h-5 w-20 rounded-md bg-brand-primary/8" />
                    <div className="h-5 w-14 rounded-md bg-brand-primary/8" />
                  </div>
                  <div className="h-3.5 w-40 rounded bg-brand-primary/8" />
                </div>
                <div className="flex items-center gap-2 border-t border-border-hairline/70 px-4 py-3">
                  <div className="h-11 w-28 rounded-xl bg-brand-primary/8" />
                  <div className="h-11 flex-1 rounded-xl bg-brand-primary/15" />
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
