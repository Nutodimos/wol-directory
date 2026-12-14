"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  BadgeCheck,
  MapPin,
  MessageSquarePlus,
  Search,
  X,
} from "lucide-react";
import type { ProfileRow } from "@/types/database";
import { LAGOS_SERVICE_AREAS } from "@/lib/constants";
import { MemberCard } from "@/components/directory/MemberCard";
import { SearchableSelect } from "@/components/ui/SearchableSelect";

type SortOption = "default" | "vouched" | "newest";

function parseSortOption(value: string | null): SortOption {
  if (value === "vouched" || value === "newest") {
    return value;
  }
  return "default";
}

interface DirectoryExplorerProps {
  profiles: ProfileRow[];
}

export function DirectoryExplorer({ profiles }: DirectoryExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get("cat") || "all",
  );
  const [selectedArea, setSelectedArea] = useState(
    () => searchParams.get("area") || "all",
  );
  const [verifiedOnly, setVerifiedOnly] = useState(
    () => searchParams.get("verified") === "1",
  );
  const [sortBy, setSortBy] = useState<SortOption>(() =>
    parseSortOption(searchParams.get("sort")),
  );

  const lastPushedSearchRef = useRef<string>(searchParams.toString());

  useEffect(() => {
    const current = searchParams.toString();
    if (current === lastPushedSearchRef.current) {
      return;
    }
    lastPushedSearchRef.current = current;
    setQuery(searchParams.get("q") ?? "");
    setSelectedCategory(searchParams.get("cat") || "all");
    setSelectedArea(searchParams.get("area") || "all");
    setVerifiedOnly(searchParams.get("verified") === "1");
    setSortBy(parseSortOption(searchParams.get("sort")));
  }, [searchParams]);

  function syncUrl(next: {
    q?: string;
    cat?: string;
    area?: string;
    verified?: boolean;
    sort?: SortOption;
  }) {
    const params = new URLSearchParams(searchParams.toString());
    const nextQuery = next.q !== undefined ? next.q : query;
    const nextCategory = next.cat !== undefined ? next.cat : selectedCategory;
    const nextArea = next.area !== undefined ? next.area : selectedArea;
    const nextVerified =
      next.verified !== undefined ? next.verified : verifiedOnly;
    const nextSort = next.sort !== undefined ? next.sort : sortBy;

    if (nextQuery.trim()) {
      params.set("q", nextQuery.trim());
    } else {
      params.delete("q");
    }

    if (nextCategory && nextCategory !== "all") {
      params.set("cat", nextCategory);
    } else {
      params.delete("cat");
    }

    if (nextArea && nextArea !== "all") {
      params.set("area", nextArea);
    } else {
      params.delete("area");
    }

    if (nextVerified) {
      params.set("verified", "1");
    } else {
      params.delete("verified");
    }

    if (nextSort && nextSort !== "default") {
      params.set("sort", nextSort);
    } else {
      params.delete("sort");
    }

    const nextQs = params.toString();
    if (nextQs === lastPushedSearchRef.current) {
      return;
    }
    lastPushedSearchRef.current = nextQs;
    const nextUrl = nextQs ? `${pathname}?${nextQs}` : pathname;
    router.replace(nextUrl, { scroll: false });
  }

  const availableAreas = useMemo(() => {
    const areaSet = new Set<string>(LAGOS_SERVICE_AREAS);
    for (const p of profiles) {
      for (const area of p.service_areas) {
        if (area.trim()) areaSet.add(area.trim());
      }
    }
    return Array.from(areaSet);
  }, [profiles]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const profile of profiles) {
      const cat = profile.category.trim();
      if (!cat) continue;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
  }, [profiles]);

  const verifiedCount = useMemo(
    () => profiles.filter((p) => p.is_verified).length,
    [profiles],
  );
  const hasVerifiedProfiles = verifiedCount > 0;

  const filteredProfiles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = profiles.filter((profile) => {
      if (verifiedOnly && !profile.is_verified) {
        return false;
      }

      if (
        selectedCategory !== "all" &&
        profile.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }

      if (
        selectedArea !== "all" &&
        !profile.service_areas.some(
          (area) => area.toLowerCase() === selectedArea.toLowerCase(),
        )
      ) {
        return false;
      }

      if (normalizedQuery) {
        const haystack = [
          profile.full_name,
          profile.headline,
          profile.category,
          profile.bio,
          ...profile.service_areas,
          ...(profile.skills ?? []),
          profile.education ?? "",
          ...(profile.availability ?? []),
          profile.years_experience <= 0 ? "entry level entry-level" : "",
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }

      return true;
    });

    if (sortBy === "vouched") {
      return [...filtered].sort(
        (a, b) => b.recommendation_count - a.recommendation_count,
      );
    }
    if (sortBy === "newest") {
      return [...filtered].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    }

    return filtered;
  }, [profiles, query, selectedCategory, selectedArea, verifiedOnly, sortBy]);

  const hasActiveFilters =
    query.trim() !== "" ||
    selectedCategory !== "all" ||
    selectedArea !== "all" ||
    verifiedOnly;

  function handleQueryChange(value: string) {
    setQuery(value);
    syncUrl({ q: value });
  }

  function handleCategoryChange(category: string) {
    setSelectedCategory(category);
    syncUrl({ cat: category });
  }

  function handleAreaChange(area: string) {
    setSelectedArea(area);
    syncUrl({ area });
  }

  function handleVerifiedToggle() {
    const next = !verifiedOnly;
    setVerifiedOnly(next);
    syncUrl({ verified: next });
  }

  function handleSortChange(nextSort: SortOption) {
    setSortBy(nextSort);
    syncUrl({ sort: nextSort });
  }

  function clearFilters() {
    setQuery("");
    setSelectedCategory("all");
    setSelectedArea("all");
    setVerifiedOnly(false);
    setSortBy("default");
    syncUrl({
      q: "",
      cat: "all",
      area: "all",
      verified: false,
      sort: "default",
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Compact Hero + Search & Filters */}
      <section className="space-y-4 sm:space-y-5">
        <div className="max-w-2xl space-y-1.5">
          <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Find trusted businesses &amp; talent in the Kingdom community
          </h1>
          <p className="text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
            Connecting the kingdom community. Empowering purpose. Book a caterer,
            plumber, designer, or full-time hire and message them directly on
            WhatsApp.
          </p>
        </div>

        {/* Search + Area Filter Dock */}
        <div className="rounded-2xl bg-white p-1.5 ring-1 ring-slate-900/[0.08] shadow-[0_1px_2px_rgba(20,20,24,0.04)]">
          <div className="grid gap-1.5 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search skill, trade, role, or name (e.g. baker, engineer, React)..."
                aria-label="Search directory"
                className="min-h-[48px] w-full rounded-xl border border-transparent bg-white pr-11 pl-11 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:min-h-[44px] sm:text-sm"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => handleQueryChange("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-100 hover:text-slate-700 active:scale-[0.95]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="border-t border-slate-100 pt-1.5 md:border-t-0 md:border-l md:border-slate-200/80 md:pt-0 md:pl-1.5">
              <SearchableSelect
                value={selectedArea}
                onChange={handleAreaChange}
                options={[
                  { value: "all", label: "All Areas" },
                  ...availableAreas.map((a) => ({ value: a, label: a })),
                ]}
                leadingIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                searchPlaceholder="Search Lagos areas..."
                title="Filter by Area"
                ariaLabel="Filter by area"
                triggerClassName="border-transparent bg-transparent hover:border-transparent hover:bg-slate-50/80"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Category Chips (only categories with >= 1 listing) */}
        {profiles.length > 0 && (categoryCounts.length > 0 || hasVerifiedProfiles) ? (
          <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,black_92%,transparent)] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:[mask-image:none]">
            {hasVerifiedProfiles ? (
              <button
                type="button"
                aria-pressed={verifiedOnly}
                onClick={handleVerifiedToggle}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                  verifiedOnly
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <BadgeCheck
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 ${
                    verifiedOnly ? "text-white" : "text-brand-primary"
                  }`}
                />
                <span>Verified Only</span>
              </button>
            ) : null}
            <button
              type="button"
              aria-pressed={selectedCategory === "all"}
              onClick={() => handleCategoryChange("all")}
              className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3.5 text-sm font-medium tabular-nums transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                selectedCategory === "all"
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              All · {profiles.length}
            </button>
            {categoryCounts.map(({ category, count }) => {
              const active =
                selectedCategory.toLowerCase() === category.toLowerCase();
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleCategoryChange(category)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3.5 text-sm font-medium tabular-nums transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {category} · {count}
                </button>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* Results Count Row */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600 tabular-nums">
          {hasActiveFilters
            ? `Showing ${filteredProfiles.length} of ${profiles.length}`
            : `${profiles.length} ${profiles.length === 1 ? "listing" : "listings"}${
                verifiedCount > 0 ? ` · ${verifiedCount} verified` : ""
              }`}
        </p>
        <div className="flex items-center gap-2">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-sm font-semibold text-brand-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:underline active:scale-[0.97]"
            >
              Reset filters
            </button>
          ) : null}
          {profiles.length > 0 ? (
            <div className="min-w-[172px]">
              <SearchableSelect
                value={sortBy}
                onChange={(val) => handleSortChange(parseSortOption(val))}
                searchable={false}
                align="right"
                title="Sort listings"
                ariaLabel="Sort listings"
                leadingIcon={<ArrowUpDown className="h-4 w-4" aria-hidden="true" />}
                triggerClassName="min-h-[44px] shadow-[0_1px_2px_rgba(20,20,24,0.04)]"
                options={[
                  { value: "default", label: "Sort: Featured" },
                  { value: "vouched", label: "Most vouched" },
                  { value: "newest", label: "Newest" },
                ]}
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* Member Grid or Empty / No-Match States */}
      {profiles.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            Be one of the first businesses listed
          </h2>
          <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-relaxed text-slate-600">
            Submit your business or skill to get featured when the directory
            opens.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/join"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              Get Listed
            </Link>
            <Link
              href="/request?new=1"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>Request a Service</span>
            </Link>
          </div>
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            No matching listings found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-relaxed text-slate-600">
            Try clearing your filters or tell us what you need so we can help
            connect you.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
            >
              Reset filters
            </button>
            <Link
              href="/request?new=1"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>Request a Service</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProfiles.map((profile) => (
              <MemberCard key={profile.id} profile={profile} />
            ))}
          </div>

          {/* Secondary CTA Banner Below Grid */}
          <section className="mt-10 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:px-6">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Can&apos;t find who you need?
              </h2>
              <p className="text-pretty text-sm text-slate-600">
                Tell us what you are looking for and we will help connect you
                with a member.
              </p>
            </div>
            <Link
              href="/request?new=1"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-brand-primary bg-white px-4 text-sm font-semibold text-brand-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>Request a Service</span>
            </Link>
          </section>
        </>
      )}
    </div>
  );
}
