import { Suspense } from "react";
import { getApprovedProfiles } from "@/lib/data/directory";
import { DirectoryExplorer } from "@/components/directory/DirectoryExplorer";

export const revalidate = 60;

export default async function HomePage() {
  const profiles = await getApprovedProfiles();

  return (
    <Suspense
      fallback={
        <div
          className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10"
          aria-hidden="true"
        >
          <div className="max-w-2xl space-y-2.5 animate-pulse">
            <div className="h-9 w-3/4 rounded-lg bg-slate-200/70 sm:h-10" />
            <div className="h-4 w-full rounded bg-slate-200/60" />
            <div className="h-4 w-2/3 rounded bg-slate-200/60" />
          </div>
          <div className="mt-5 h-14 rounded-2xl bg-white p-1.5 ring-1 ring-slate-900/[0.08] shadow-[0_1px_2px_rgba(20,20,24,0.04)] animate-pulse" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="flex flex-col justify-between overflow-hidden rounded-2xl bg-white ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] animate-pulse"
              >
                <div className="space-y-4 p-5">
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 shrink-0 rounded-full bg-slate-200/80" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-4 w-36 rounded bg-slate-200/80" />
                      <div className="h-3.5 w-48 rounded bg-slate-100" />
                      <div className="h-3 w-32 rounded bg-slate-100" />
                    </div>
                  </div>
                  <div className="flex gap-1.5">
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
      <DirectoryExplorer profiles={profiles} />
    </Suspense>
  );
}
