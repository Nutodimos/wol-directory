"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpDown,
  BadgeCheck,
  Clock,
  MapPin,
  MessageCircle,
  Search,
  ThumbsUp,
  X,
} from "lucide-react";
import type { ProfileRow, PublicServiceRequestRow } from "@/types/database";
import { LAGOS_SERVICE_AREAS } from "@/lib/constants";
import { CategoryIcon } from "@/components/CategoryIcon";
import { MemberCard } from "@/components/directory/MemberCard";
import {
  PitchRequestModal,
  type ApprovedBusinessOption,
} from "@/components/request/PitchRequestModal";
import { SearchableSelect } from "@/components/ui/SearchableSelect";

type SortOption = "default" | "vouched" | "newest";

const POPULAR_EMPTY_CATEGORIES = [
  "Catering & Baking",
  "Software & Tech",
  "Electrical & Solar",
  "Design & Branding",
  "Tailoring & Fashion",
  "Photography & Video",
  "Plumbing",
  "Hair & Beauty",
] as const;

function parseSortOption(value: string | null): SortOption {
  if (value === "vouched" || value === "newest") {
    return value;
  }
  return "default";
}

function formatRelativeTime(iso: string, now: number | null): string {
  if (now === null) {
    return new Date(iso).toLocaleDateString("en-NG", {
      month: "short",
      day: "numeric",
      timeZone: "Africa/Lagos",
    });
  }
  const diffMs = now - new Date(iso).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 2) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function getFirstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return fullName.trim() || "Member";
  if (
    /^(mr|mrs|ms|dr|brother|sister|pastor|deacon|deaconess)\.?$/i.test(
      parts[0],
    )
  ) {
    return `${parts[0]} ${parts[1]}`;
  }
  return parts[0];
}

interface DirectoryExplorerProps {
  profiles: ProfileRow[];
  openRequests?: PublicServiceRequestRow[];
}

export function DirectoryExplorer({
  profiles,
  openRequests = [],
}: DirectoryExplorerProps) {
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
  const [pitchTarget, setPitchTarget] =
    useState<PublicServiceRequestRow | null>(null);
  const [now, setNow] = useState<number | null>(null);

  const lastPushedSearchRef = useRef<string>(searchParams.toString());

  useEffect(() => {
    setNow(Date.now());
  }, []);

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

  const approvedBusinesses: ApprovedBusinessOption[] = useMemo(
    () =>
      profiles.map((p) => ({
        id: p.id,
        full_name: p.full_name,
        headline: p.headline,
        category: p.category,
        is_verified: p.is_verified,
      })),
    [profiles],
  );

  const pulseItems = useMemo(() => {
    const items: string[] = [];
    if (profiles.length > 0) {
      items.push(
        `${profiles.length} ${profiles.length === 1 ? "listing" : "listings"}`,
      );
    }
    if (verifiedCount > 0) {
      items.push(`${verifiedCount} verified`);
    }
    if (openRequests.length > 0) {
      items.push(
        `${openRequests.length} open ${openRequests.length === 1 ? "request" : "requests"}`,
      );
    }
    return items;
  }, [profiles.length, verifiedCount, openRequests.length]);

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

  const displayedRequests = useMemo(
    () => openRequests.slice(0, 3),
    [openRequests],
  );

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
      {/* A. Elevated Royal Indigo Hero Band */}
      <section className="overflow-hidden rounded-3xl bg-brand-primary text-white shadow-[0_16px_40px_-16px_rgba(19,6,86,0.35)]">
        <div className="h-[3px] w-full bg-brand-gold" aria-hidden="true" />

        <div className="p-6 sm:p-8 lg:p-10">
          <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-center">
            {/* Left Column */}
            <div>
              <h1 className="text-balance text-2xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl">
                Find trusted businesses &amp; talent in the Kingdom community
              </h1>
              <p className="mt-2.5 max-w-xl text-pretty text-sm leading-relaxed text-white/80 sm:text-base">
                Connecting the kingdom community. Empowering purpose. Hire vetted
                trades, creatives, and professionals directly on WhatsApp.
              </p>

              {pulseItems.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-white/75 tabular-nums">
                  {pulseItems.map((item, idx) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-x-4"
                    >
                      {idx > 0 ? (
                        <span
                          className="size-1 rounded-full bg-brand-gold"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Right Column Trust Rail */}
            <div className="hidden space-y-3 rounded-2xl border border-white/10 bg-white/[0.07] p-4 lg:block">
              <div className="flex items-start gap-2.5">
                <BadgeCheck
                  className="mt-0.5 size-4 shrink-0 text-brand-gold"
                  aria-hidden="true"
                />
                <p className="text-pretty text-xs leading-relaxed text-white/80">
                  <span className="font-semibold text-white">
                    Community verified
                  </span>{" "}
                  — Reviewed before going live
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ThumbsUp
                  className="mt-0.5 size-4 shrink-0 text-brand-gold"
                  aria-hidden="true"
                />
                <p className="text-pretty text-xs leading-relaxed text-white/80">
                  <span className="font-semibold text-white">
                    Personally vouched
                  </span>{" "}
                  — Real recommendations from members
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <MessageCircle
                  className="mt-0.5 size-4 shrink-0 text-brand-gold"
                  aria-hidden="true"
                />
                <p className="text-pretty text-xs leading-relaxed text-white/80">
                  <span className="font-semibold text-white">
                    Direct on WhatsApp
                  </span>{" "}
                  — No middlemen or fees
                </p>
              </div>
            </div>
          </div>

          {/* Anchored Search + Area Filter Dock */}
          <div className="mt-6 rounded-[18px] border border-transparent bg-white p-1.5 text-slate-900 shadow-[0_12px_28px_-8px_rgba(10,4,48,0.45)]">
            <div className="grid gap-1.5 md:grid-cols-[1fr_220px]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-slate-400"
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
                    className="absolute top-1/2 right-1.5 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-slate-700 active:scale-[0.97]"
                  >
                    <X className="size-4" aria-hidden="true" />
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
                  leadingIcon={
                    <MapPin className="size-4" aria-hidden="true" />
                  }
                  searchPlaceholder="Search Lagos areas..."
                  title="Filter by Area"
                  ariaLabel="Filter by area"
                  triggerClassName="border-transparent bg-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:border-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50/80"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B. Single Category Discovery Layer & C. Member Grid */}
      {profiles.length > 0 ? (
        <>
          {categoryCounts.length > 0 || hasVerifiedProfiles ? (
            <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {hasVerifiedProfiles ? (
                <button
                  type="button"
                  aria-pressed={verifiedOnly}
                  onClick={handleVerifiedToggle}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                    verifiedOnly
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-slate-200 bg-white text-slate-700 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50"
                  }`}
                >
                  <BadgeCheck
                    aria-hidden="true"
                    className={`size-4 shrink-0 ${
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
                className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3.5 text-sm font-medium tabular-nums transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                  selectedCategory === "all"
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-slate-200 bg-white text-slate-700 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50"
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
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium tabular-nums transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                      active
                        ? "border-brand-primary bg-brand-primary text-white"
                        : "border-slate-200 bg-white text-slate-700 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50"
                    }`}
                  >
                    <CategoryIcon
                      category={category}
                      className={`size-3.5 shrink-0 ${
                        active ? "text-white" : "text-brand-primary"
                      }`}
                    />
                    <span>
                      {category} · {count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Results Count + Sort Row */}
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
                  className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-sm font-semibold text-brand-primary transition-[transform,color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:underline active:scale-[0.97]"
                >
                  Reset filters
                </button>
              ) : null}
              <div className="min-w-[172px]">
                <SearchableSelect
                  value={sortBy}
                  onChange={(val) => handleSortChange(parseSortOption(val))}
                  searchable={false}
                  align="right"
                  title="Sort listings"
                  ariaLabel="Sort listings"
                  leadingIcon={
                    <ArrowUpDown className="size-4" aria-hidden="true" />
                  }
                  triggerClassName="min-h-[44px] shadow-[0_1px_2px_rgba(20,20,24,0.04)]"
                  options={[
                    { value: "default", label: "Sort: Featured" },
                    { value: "vouched", label: "Most vouched" },
                    { value: "newest", label: "Newest" },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Grid or No-Match State */}
          {filteredProfiles.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-transparent bg-white p-8 text-center ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)]">
              <h2 className="text-balance text-lg font-semibold text-slate-900">
                No matching listings found
              </h2>
              <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-relaxed text-slate-600">
                Try clearing your filters or post what you need in the open
                service requests section below.
              </p>
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50 active:scale-[0.97]"
                >
                  Reset filters
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProfiles.map((profile) => (
                <MemberCard key={profile.id} profile={profile} />
              ))}
            </div>
          )}
        </>
      ) : (
        /* Cold-start Empty State */
        <div className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-lg space-y-1">
              <h2 className="text-balance text-lg font-semibold text-slate-900">
                Be one of the first businesses listed
              </h2>
              <p className="text-pretty text-sm leading-relaxed text-slate-600">
                Submit your business or skill to get featured when the directory
                opens.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-4">
              <Link
                href="/join"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97]"
              >
                Get Listed
              </Link>
              <Link
                href="/request?new=1"
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-primary transition-colors duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-primary-hover [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
              >
                Post a service request
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-balance text-sm font-semibold text-slate-900">
              Explore categories ready for founding listings
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {POPULAR_EMPTY_CATEGORIES.map((cat) => (
                <Link
                  key={cat}
                  href={`/join?category=${encodeURIComponent(cat)}`}
                  className="group flex items-start gap-3 rounded-2xl border border-transparent bg-white p-4 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:ring-brand-primary/25 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_8px_24px_-8px_rgba(19,6,86,0.12)]"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary-soft text-brand-primary">
                    <CategoryIcon category={cat} className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-snug text-slate-900">
                      {cat}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Claim first spot
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* D. Live Open Service Requests Section */}
      <section className="mt-12 border-t border-slate-200/80 pt-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-balance text-xl font-bold text-slate-900">
              Open service requests
            </h2>
            <p className="mt-1 text-pretty text-sm text-slate-600">
              Need something specific? Post a request or pitch an open job
              directly on WhatsApp.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/request?new=1"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              Post a Request
            </Link>
            {openRequests.length > 0 ? (
              <Link
                href="/request"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 tabular-nums transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50 active:scale-[0.97]"
              >
                <span>View all ({openRequests.length})</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>

        {displayedRequests.length > 0 ? (
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {displayedRequests.map((req) => (
              <article
                key={req.id}
                className="flex flex-col justify-between rounded-2xl border border-transparent bg-white p-5 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">
                      Posted by {getFirstName(req.requester_name)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="size-3.5" aria-hidden="true" />
                      <span>{formatRelativeTime(req.created_at, now)}</span>
                    </span>
                  </div>

                  <p className="mt-2.5 line-clamp-3 text-pretty text-sm leading-relaxed font-medium text-slate-900">
                    {req.need_description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                      <MapPin
                        className="size-3.5 text-slate-500"
                        aria-hidden="true"
                      />
                      <span>{req.location}</span>
                    </span>
                    {req.budget_or_urgency ? (
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
                        {req.budget_or_urgency}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setPitchTarget(req)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-brand-primary bg-white px-4 text-sm font-semibold text-brand-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-slate-50 active:scale-[0.97]"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    <span>Pitch for this job</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      {pitchTarget ? (
        <PitchRequestModal
          request={pitchTarget}
          approvedBusinesses={approvedBusinesses}
          onClose={() => setPitchTarget(null)}
        />
      ) : null}
    </div>
  );
}
