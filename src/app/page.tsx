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
        <div className="w-full" aria-hidden="true">
          {/* Full-Width Royal Navy Hero Skeleton */}
          <div className="bg-brand-navy text-white">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:py-14">
              <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
                <div className="space-y-4 animate-pulse">
                  <div className="h-3.5 w-64 max-w-full rounded bg-white/15" />
                  <div className="h-10 w-5/6 rounded-lg bg-white/15 sm:h-12" />
                  <div className="h-10 w-2/3 rounded-lg bg-white/15 sm:h-12" />
                  <div className="h-4 w-full max-w-md rounded bg-white/15" />
                </div>

                <div className="hidden sm:grid sm:grid-cols-2 sm:gap-3.5 animate-pulse">
                  <div className="aspect-[4/5] w-full rounded-2xl bg-white/10" />
                  <div className="aspect-[4/5] w-full rounded-2xl bg-white/10" />
                </div>
              </div>

              {/* Pill Search Dock Skeleton */}
              <div className="mt-8 h-16 rounded-2xl bg-white/95 p-2 shadow-lg animate-pulse lg:rounded-full" />
            </div>
          </div>

          {/* 6-Card Category Grid Skeleton */}
          <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
            <div className="mx-auto h-8 w-72 rounded-lg bg-bg-subtle animate-pulse" />
            <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="h-28 rounded-2xl border border-border-hairline bg-bg-surface shadow-[var(--surface-shadow)] animate-pulse"
                />
              ))}
            </div>
          </div>

          {/* 3-Card Directory Grid Skeleton */}
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <div className="mx-auto h-8 w-80 max-w-full rounded-lg bg-bg-subtle animate-pulse" />
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="flex flex-col justify-between rounded-2xl border border-border-hairline bg-bg-surface p-5 shadow-[var(--surface-shadow)] animate-pulse"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="size-20 shrink-0 rounded-xl bg-bg-subtle sm:size-[88px]" />
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="h-4 w-36 rounded bg-bg-subtle" />
                      <div className="h-3.5 w-44 rounded bg-bg-subtle" />
                      <div className="h-3 w-28 rounded bg-bg-subtle" />
                      <div className="h-3 w-32 rounded bg-bg-subtle" />
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-border-hairline/70 pt-3">
                    <div className="h-[42px] rounded-xl bg-bg-subtle" />
                    <div className="h-[42px] rounded-xl bg-bg-subtle" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <DirectoryExplorer profiles={profiles} openRequests={openRequests} />
    </Suspense>
  );
}
