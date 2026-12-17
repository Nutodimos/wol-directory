"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpDown,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Calendar,
  Clock,
  GraduationCap,
  Home,
  Laptop,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Scissors,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import type { ProfileRow, PublicServiceRequestRow } from "@/types/database";
import { ALL_CATEGORIES, LAGOS_SERVICE_AREAS } from "@/lib/constants";
import { optimizeImageUrl } from "@/lib/cloudinary";
import { useShortlist } from "@/lib/shortlist";
import { CategoryIcon } from "@/components/CategoryIcon";
import { MemberCard } from "@/components/directory/MemberCard";
import { MemberQuickViewDrawer } from "@/components/directory/MemberQuickViewDrawer";
import { ShortlistDrawer } from "@/components/directory/ShortlistDrawer";
import {
  PitchRequestModal,
  type ApprovedBusinessOption,
} from "@/components/request/PitchRequestModal";
import { SearchableSelect } from "@/components/ui/SearchableSelect";

type SortOption = "default" | "vouched" | "newest";

const CATEGORY_GROUPS = [
  {
    id: "professional",
    label: "Professional Services",
    icon: Briefcase,
    categories: [
      "Accounting & Finance",
      "Legal & Compliance",
      "Real Estate & Consulting",
      "Admin & Operations",
      "Healthcare & Wellness",
    ],
  },
  {
    id: "home",
    label: "Home & Repairs",
    icon: Home,
    categories: [
      "Electrical & Solar",
      "Plumbing",
      "Carpentry & Furniture",
      "AC & Refrigeration",
      "Painting & Screeding",
      "Tiling & Masonry",
      "Auto Mechanic",
      "Cleaning & Laundry",
      "Logistics & Dispatch",
    ],
  },
  {
    id: "fashion",
    label: "Fashion & Beauty",
    icon: Scissors,
    categories: ["Tailoring & Fashion", "Hair & Beauty"],
  },
  {
    id: "events",
    label: "Events & Media",
    icon: Calendar,
    categories: [
      "Catering & Baking",
      "Photography & Video",
      "Design & Branding",
      "Marketing & Media",
    ],
  },
  {
    id: "technology",
    label: "Technology",
    icon: Laptop,
    categories: ["Software & Tech"],
  },
  {
    id: "education",
    label: "Education & Training",
    icon: GraduationCap,
    categories: ["Education & Tutoring"],
  },
] as const;

type CategoryGroupId = (typeof CATEGORY_GROUPS)[number]["id"];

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

const QUICK_FIND_FALLBACK_CATEGORIES = [
  "Catering & Baking",
  "Electrical & Solar",
  "Tailoring & Fashion",
  "Software & Tech",
  "Plumbing",
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function parseSortOption(value: string | null): SortOption {
  if (value === "vouched" || value === "newest") {
    return value;
  }
  return "default";
}

function parseGroupId(value: string | null): CategoryGroupId | "all" {
  if (!value) return "all";
  const normalized = value.trim().toLowerCase();
  const match = CATEGORY_GROUPS.find((g) => g.id === normalized);
  return match ? match.id : "all";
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
  const [selectedGroup, setSelectedGroup] = useState<CategoryGroupId | "all">(
    () => parseGroupId(searchParams.get("group")),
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
  const [quickViewProfile, setQuickViewProfile] = useState<ProfileRow | null>(
    null,
  );
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  const { savedIds, isSaved, toggleSaved, removeSaved, clearSaved } =
    useShortlist();

  const lastPushedSearchRef = useRef<string>(searchParams.toString());
  const searchDebounceRef = useRef<number | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  function clearSearchDebounce() {
    if (searchDebounceRef.current !== null) {
      window.clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
  }

  useEffect(() => {
    setNow(Date.now());
    return () => {
      clearSearchDebounce();
    };
  }, []);

  useEffect(() => {
    const current = searchParams.toString();
    if (current === lastPushedSearchRef.current) {
      return;
    }
    lastPushedSearchRef.current = current;
    setQuery(searchParams.get("q") ?? "");
    setSelectedCategory(searchParams.get("cat") || "all");
    setSelectedGroup(parseGroupId(searchParams.get("group")));
    setSelectedArea(searchParams.get("area") || "all");
    setVerifiedOnly(searchParams.get("verified") === "1");
    setSortBy(parseSortOption(searchParams.get("sort")));
  }, [searchParams]);

  function syncUrl(next: {
    q?: string;
    cat?: string;
    group?: CategoryGroupId | "all";
    area?: string;
    verified?: boolean;
    sort?: SortOption;
  }) {
    clearSearchDebounce();
    const params = new URLSearchParams(searchParams.toString());
    const nextQuery = next.q !== undefined ? next.q : query;
    const nextCategory = next.cat !== undefined ? next.cat : selectedCategory;
    const nextGroup = next.group !== undefined ? next.group : selectedGroup;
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

    if (nextGroup && nextGroup !== "all") {
      params.set("group", nextGroup);
    } else {
      params.delete("group");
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

  const categoryOptions = useMemo(() => {
    const categorySet = new Set<string>(ALL_CATEGORIES);
    for (const p of profiles) {
      if (p.category.trim()) {
        categorySet.add(p.category.trim());
      }
    }
    return [
      { value: "all", label: "All Categories" },
      ...Array.from(categorySet).map((cat) => ({ value: cat, label: cat })),
    ];
  }, [profiles]);

  const areaOptions = useMemo(
    () => [
      { value: "all", label: "All Locations" },
      ...availableAreas.map((a) => ({ value: a, label: a })),
    ],
    [availableAreas],
  );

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

  const activeGroupObj = useMemo(
    () => CATEGORY_GROUPS.find((g) => g.id === selectedGroup) ?? null,
    [selectedGroup],
  );

  const groupCounts = useMemo(() => {
    const counts: Record<CategoryGroupId, number> = {
      professional: 0,
      home: 0,
      fashion: 0,
      events: 0,
      technology: 0,
      education: 0,
    };
    for (const profile of profiles) {
      const catLower = profile.category.toLowerCase();
      for (const group of CATEGORY_GROUPS) {
        if (group.categories.some((c) => c.toLowerCase() === catLower)) {
          counts[group.id] += 1;
          break;
        }
      }
    }
    return counts;
  }, [profiles]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const profile of profiles) {
      const trimmed = profile.category.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { label: trimmed, count: 1 });
      }
    }
    return map;
  }, [profiles]);

  const quickFindCategories = useMemo(() => {
    const topFromProfiles = Array.from(categoryCounts.values())
      .sort((a, b) => b.count - a.count)
      .map((entry) => entry.label)
      .slice(0, 5);

    const seen = new Set(topFromProfiles.map((c) => c.toLowerCase()));
    const combined = [...topFromProfiles];
    for (const fallback of QUICK_FIND_FALLBACK_CATEGORIES) {
      if (combined.length >= 5) break;
      if (!seen.has(fallback.toLowerCase())) {
        seen.add(fallback.toLowerCase());
        combined.push(fallback);
      }
    }
    return combined;
  }, [categoryCounts]);

  const savedProfiles = useMemo(() => {
    const byId = new Map(profiles.map((p) => [p.id, p]));
    return savedIds
      .map((id) => byId.get(id))
      .filter((p): p is ProfileRow => Boolean(p));
  }, [profiles, savedIds]);

  const heroPreviewMembers = useMemo(() => profiles.slice(0, 4), [profiles]);

  const filteredProfiles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = profiles.filter((profile) => {
      if (verifiedOnly && !profile.is_verified) {
        return false;
      }

      if (selectedCategory !== "all") {
        if (profile.category.toLowerCase() !== selectedCategory.toLowerCase()) {
          return false;
        }
      } else if (activeGroupObj) {
        const matchesGroup = activeGroupObj.categories.some(
          (cat) => cat.toLowerCase() === profile.category.toLowerCase(),
        );
        if (!matchesGroup) {
          return false;
        }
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

        const terms = normalizedQuery.split(/\s+/).filter(Boolean);
        if (!terms.every((t) => haystack.includes(t))) {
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
  }, [
    profiles,
    query,
    selectedCategory,
    activeGroupObj,
    selectedArea,
    verifiedOnly,
    sortBy,
  ]);

  const hasActiveFilters =
    query.trim() !== "" ||
    selectedCategory !== "all" ||
    selectedGroup !== "all" ||
    selectedArea !== "all" ||
    verifiedOnly;

  const displayedRequests = useMemo(
    () => openRequests.slice(0, 3),
    [openRequests],
  );

  function handleQueryChange(value: string) {
    setQuery(value);
    clearSearchDebounce();
    searchDebounceRef.current = window.setTimeout(() => {
      searchDebounceRef.current = null;
      syncUrl({ q: value });
    }, 250);
  }

  function handleClearQuery() {
    clearSearchDebounce();
    setQuery("");
    syncUrl({ q: "" });
  }

  function handleCategoryChange(category: string) {
    setSelectedCategory(category);
    setSelectedGroup("all");
    syncUrl({ cat: category, group: "all" });
  }

  function handleQuickFindCategory(category: string) {
    const isSame = selectedCategory.toLowerCase() === category.toLowerCase();
    const nextCategory = isSame ? "all" : category;
    setSelectedCategory(nextCategory);
    setSelectedGroup("all");
    syncUrl({ cat: nextCategory, group: "all" });
    if (!isSame) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleGroupToggle(groupId: CategoryGroupId) {
    const nextGroup = selectedGroup === groupId ? "all" : groupId;
    setSelectedGroup(nextGroup);
    setSelectedCategory("all");
    syncUrl({ group: nextGroup, cat: "all" });
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleSubcategorySelect(category: string) {
    if (!activeGroupObj) {
      handleCategoryChange(category);
      return;
    }
    setSelectedCategory(category);
    syncUrl({ cat: category, group: activeGroupObj.id });
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearSearchDebounce();
    syncUrl({ q: query });
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clearFilters() {
    clearSearchDebounce();
    setQuery("");
    setSelectedCategory("all");
    setSelectedGroup("all");
    setSelectedArea("all");
    setVerifiedOnly(false);
    setSortBy("default");
    syncUrl({
      q: "",
      cat: "all",
      group: "all",
      area: "all",
      verified: false,
      sort: "default",
    });
  }

  return (
    <div className="w-full">
      {/* =====================================================================
          Section 1: Full-Width Deep Royal Navy Editorial Hero
         ===================================================================== */}
      <section className="relative bg-gradient-to-br from-[#0B2444] via-[#0E2C52] to-[#07172E] text-white">
        {/* Decorative architectural gold rings & subtle hairline grid geometry */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <svg
            viewBox="0 0 1200 600"
            fill="none"
            className="h-full w-full opacity-[0.07]"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <pattern
                id="hero-hairline-grid"
                width="48"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 48 0 L 0 0 0 48"
                  fill="none"
                  stroke="#F6C445"
                  strokeWidth="0.75"
                />
              </pattern>
            </defs>
            <rect width="1200" height="600" fill="url(#hero-hairline-grid)" />
          </svg>

          <svg
            viewBox="0 0 520 520"
            fill="none"
            className="absolute -right-28 -bottom-24 h-[380px] w-[380px] text-brand-gold-light opacity-20 sm:-right-12 sm:-bottom-16 sm:h-[480px] sm:w-[480px]"
          >
            <circle
              cx="260"
              cy="260"
              r="244"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <circle
              cx="260"
              cy="260"
              r="184"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            <circle
              cx="260"
              cy="260"
              r="124"
              stroke="currentColor"
              strokeWidth="1.25"
            />
          </svg>
        </div>

        <div className="relative z-[1] mx-auto max-w-6xl px-4 pt-7 pb-7 sm:px-6 sm:pt-11 sm:pb-10 lg:pt-12 lg:pb-0">
          {/* Top 2-column grid */}
          <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
            {/* Left Column */}
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-brand-gold-light sm:text-sm">
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rounded-full bg-brand-gold"
                />
                <span>RCCG Well of Life Youth Directory · Lekki–Epe</span>
              </p>
              <h1 className="mt-3 text-balance text-3xl font-bold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[44px]">
                Find trusted skills and services within your{" "}
                <span className="text-brand-gold-light">church community</span>
              </h1>
              <p className="mt-3.5 max-w-lg text-pretty text-sm leading-relaxed text-slate-200 sm:text-base">
                Discover professionals, artisans and businesses from our church
                family.
              </p>
            </div>

            {/* Right Column: Staggered Dual Portrait Showcase + Live Community Proof Card */}
            <div className="relative hidden pb-4 sm:block">
              <div className="grid grid-cols-2 items-start gap-3.5">
                <div className="sm:-mt-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/hero-professional.jpg"
                    alt="Professional member of the church community"
                    className="aspect-[4/5] w-full rounded-2xl object-cover object-top shadow-lg ring-1 ring-white/15"
                  />
                </div>
                <div className="sm:mt-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/hero-artisan.jpg"
                    alt="Skilled artisan member of the church community"
                    className="aspect-[4/5] w-full rounded-2xl object-cover object-top shadow-lg ring-1 ring-white/15"
                  />
                </div>
              </div>

              {/* Live Community Proof Card grounded in real profiles */}
              <div className="absolute -bottom-1 left-2 right-2 flex items-center justify-between gap-3 rounded-2xl border border-brand-gold-light/30 bg-[#081C36]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-sm sm:left-auto sm:right-3 sm:min-w-[290px]">
                <div className="flex items-center gap-2.5">
                  {heroPreviewMembers.length > 0 ? (
                    <div className="flex shrink-0 items-center">
                      {heroPreviewMembers.map((member) => {
                        const avatar = optimizeImageUrl(
                          member.avatar_url,
                          "avatar",
                        );
                        return (
                          <div
                            key={member.id}
                            className="-ml-2 flex size-8 items-center justify-center overflow-hidden rounded-full border-2 border-[#081C36] bg-brand-navy-mid text-[10px] font-bold text-brand-gold-light first:ml-0"
                          >
                            {avatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={avatar}
                                alt={member.full_name}
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <span>{getInitials(member.full_name)}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-gold/30 bg-brand-gold/15 text-brand-gold-light">
                      <ShieldCheck className="size-4" aria-hidden="true" />
                    </div>
                  )}

                  <div className="min-w-0 text-xs leading-tight">
                    <div className="font-semibold text-white tabular-nums">
                      {profiles.length > 0
                        ? `${profiles.length} vetted ${profiles.length === 1 ? "member" : "members"}${
                            verifiedCount > 0 ? ` · ${verifiedCount} verified` : ""
                          }`
                        : "Community-reviewed directory"}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 font-medium text-emerald-300">
                      <MessageCircle
                        className="size-3 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Direct on WhatsApp</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Floating Bridge Search Dock (straddles hero bottom edge on lg+) */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative z-10 mt-6 rounded-2xl bg-white p-2 text-ink-primary shadow-[0_20px_44px_-16px_rgba(4,14,28,0.55)] ring-1 ring-brand-navy/5 sm:mt-8 lg:-mb-10 lg:rounded-full"
          >
            <div className="grid gap-2 lg:grid-cols-[1.35fr_0.85fr_0.85fr_auto] lg:items-center">
              {/* 1. Keyword Input */}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-muted/75"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder="What service are you looking for?"
                  aria-label="What service are you looking for?"
                  className="min-h-[48px] w-full rounded-xl border border-transparent bg-transparent pr-10 pl-10 text-base text-ink-primary placeholder:text-sm placeholder:text-ink-muted/75 focus-visible:border-brand-navy/30 focus-visible:ring-3 focus-visible:ring-brand-navy/10 focus-visible:outline-none sm:min-h-[46px] sm:pr-11 sm:pl-11 sm:text-sm lg:rounded-full"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={handleClearQuery}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97]"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {/* 2 & 3. Category & Location Dropdowns (2-column row on mobile, inline on lg+) */}
              <div className="grid grid-cols-2 gap-1.5 border-t border-border-hairline pt-1.5 lg:contents">
                {/* 2. Category Dropdown */}
                <div className="min-w-0 lg:border-l lg:border-border-hairline lg:pl-2">
                  <SearchableSelect
                    value={selectedCategory}
                    onChange={handleCategoryChange}
                    options={categoryOptions}
                    leadingIcon={
                      <LayoutGrid className="size-4" aria-hidden="true" />
                    }
                    searchPlaceholder="Search categories..."
                    title="All Categories"
                    ariaLabel="Filter by category"
                    triggerClassName="border-transparent bg-transparent px-2.5 lg:rounded-full lg:px-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle/70"
                  />
                </div>

                {/* 3. Location Dropdown */}
                <div className="min-w-0 border-l border-border-hairline pl-1.5 lg:pl-2">
                  <SearchableSelect
                    value={selectedArea}
                    onChange={handleAreaChange}
                    options={areaOptions}
                    leadingIcon={<MapPin className="size-4" aria-hidden="true" />}
                    searchPlaceholder="Search Lagos locations..."
                    title="All Locations"
                    ariaLabel="Filter by location"
                    triggerClassName="border-transparent bg-transparent px-2.5 lg:rounded-full lg:px-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle/70"
                  />
                </div>
              </div>

              {/* 4. Solid Warm Gold Submit */}
              <button
                type="submit"
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-xl bg-brand-gold px-6 text-sm font-bold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-gold-hover active:scale-[0.97] lg:rounded-full"
              >
                Search directory
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Instant Quick-Find Pills & Need Request Link below Hero Search Dock */}
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:pt-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {quickFindCategories.map((cat) => {
              const isSelected =
                selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleQuickFindCategory(cat)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                    isSelected
                      ? "border-brand-navy bg-brand-navy text-white"
                      : "border-border-hairline bg-bg-surface text-brand-navy shadow-[0_1px_2px_rgba(11,36,68,0.04)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft"
                  }`}
                >
                  <CategoryIcon
                    category={cat}
                    className={`size-3.5 shrink-0 ${
                      isSelected ? "text-brand-gold-light" : "text-brand-navy/75"
                    }`}
                  />
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          <Link
            href="/request?new=1"
            className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-brand-navy underline underline-offset-4 transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-primary-hover"
          >
            <span>I need help finding someone →</span>
          </Link>
        </div>
      </div>

      {/* =====================================================================
          Section 2: "What do you need help with?" (6 Category Group Cards + Sub-Category Strip)
         ===================================================================== */}
      <section id="categories" className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <h2 className="text-center text-2xl font-bold tracking-tight text-brand-navy sm:text-3xl">
          What do you need help with?
        </h2>

        <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORY_GROUPS.map((group) => {
            const Icon = group.icon;
            const count = groupCounts[group.id];
            const isActive = selectedGroup === group.id;
            return (
              <button
                key={group.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleGroupToggle(group.id)}
                className={`flex flex-col items-center justify-center gap-2.5 rounded-2xl border p-5 text-center shadow-[var(--surface-shadow)] transition-[transform,border-color,box-shadow,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                  isActive
                    ? "border-brand-gold bg-brand-gold-soft/60 ring-2 ring-brand-gold/40"
                    : "border-border-hairline bg-bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--surface-shadow-hover)]"
                }`}
              >
                <Icon
                  className="size-8 shrink-0 text-brand-navy"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <span className="block text-sm font-bold leading-snug text-brand-navy">
                    {group.label}
                  </span>
                  <span
                    className={`block text-xs tabular-nums ${
                      count > 0
                        ? "font-medium text-ink-muted"
                        : "text-ink-muted/75"
                    }`}
                  >
                    {count === 0
                      ? "No listings yet"
                      : count === 1
                        ? "1 listing"
                        : `${count} listings`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Interactive Sub-Category Strip when a multi-category group is active */}
        {activeGroupObj && activeGroupObj.categories.length > 1 ? (
          <div className="mt-4 rounded-2xl border border-brand-gold-border bg-brand-gold-soft/45 p-3 sm:px-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap">
              <button
                type="button"
                aria-pressed={selectedCategory === "all"}
                onClick={() => handleSubcategorySelect("all")}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                  selectedCategory === "all"
                    ? "border-brand-navy bg-brand-navy text-white"
                    : "border-border-hairline bg-bg-surface text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/35"
                }`}
              >
                <span>All {activeGroupObj.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                    selectedCategory === "all"
                      ? "bg-white/15 text-brand-gold-light"
                      : "bg-bg-subtle text-ink-muted"
                  }`}
                >
                  {groupCounts[activeGroupObj.id]}
                </span>
              </button>

              {activeGroupObj.categories.map((cat) => {
                const catCount =
                  categoryCounts.get(cat.toLowerCase())?.count ?? 0;
                const isSubActive =
                  selectedCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={isSubActive}
                    onClick={() => handleSubcategorySelect(cat)}
                    className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                      isSubActive
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "border-border-hairline bg-bg-surface text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/35"
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                        isSubActive
                          ? "bg-white/15 text-brand-gold-light"
                          : "bg-bg-subtle text-ink-muted"
                      }`}
                    >
                      {catCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      {/* =====================================================================
          Section 3: Refined Warm Cream Trust & How-It-Works Strip
         ===================================================================== */}
      <section
        id="how-it-works"
        className="mx-auto mt-8 max-w-6xl scroll-mt-24 px-4 sm:px-6"
      >
        <div className="rounded-2xl border border-brand-gold-border bg-brand-gold-soft px-6 py-4">
          <div className="grid gap-4 md:grid-cols-3 md:divide-x md:divide-brand-gold-border">
            <div className="flex items-center gap-3 md:justify-center md:pr-4">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-navy text-xs font-bold text-brand-gold-light tabular-nums">
                01
              </span>
              <span className="text-sm font-semibold text-brand-navy">
                Reviewed before publishing
              </span>
            </div>
            <div className="flex items-center gap-3 md:justify-center md:px-4">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-navy text-xs font-bold text-brand-gold-light tabular-nums">
                02
              </span>
              <span className="text-sm font-semibold text-brand-navy">
                Check vouches &amp; work
              </span>
            </div>
            <div className="flex items-center gap-3 md:justify-center md:pl-4">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-whatsapp text-xs font-bold text-white tabular-nums">
                03
              </span>
              <span className="text-sm font-semibold text-brand-navy">
                Chat straight on WhatsApp
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          Section 4: "Discover talent in our community"
         ===================================================================== */}
      <section
        ref={resultsRef}
        id="directory-results"
        className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-12 sm:px-6"
      >
        <h2 className="text-center text-2xl font-bold tracking-tight text-brand-navy sm:text-3xl">
          Discover talent in our community
        </h2>

        {profiles.length > 0 ? (
          <>
            {/* Utility Row */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-ink-muted tabular-nums">
                  {hasActiveFilters
                    ? `Showing ${filteredProfiles.length} of ${profiles.length}`
                    : `${profiles.length} ${profiles.length === 1 ? "listing" : "listings"}${
                        verifiedCount > 0 ? ` · ${verifiedCount} verified` : ""
                      }`}
                </p>

                {query.trim() !== "" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-gold-border bg-brand-gold-soft px-2.5 py-0.5 text-xs font-semibold text-brand-navy">
                    <span className="max-w-[180px] truncate">
                      Search: &ldquo;{query.trim()}&rdquo;
                    </span>
                    <button
                      type="button"
                      onClick={handleClearQuery}
                      aria-label="Clear search filter"
                      className="rounded-full p-0.5 text-brand-navy/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                ) : null}

                {selectedCategory !== "all" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-gold-border bg-brand-gold-soft px-2.5 py-0.5 text-xs font-semibold text-brand-navy">
                    <span>{selectedCategory}</span>
                    <button
                      type="button"
                      onClick={() =>
                        activeGroupObj
                          ? handleSubcategorySelect("all")
                          : handleCategoryChange("all")
                      }
                      aria-label={`Clear ${selectedCategory} filter`}
                      className="rounded-full p-0.5 text-brand-navy/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                ) : activeGroupObj ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-gold-border bg-brand-gold-soft px-2.5 py-0.5 text-xs font-semibold text-brand-navy">
                    <span>{activeGroupObj.label}</span>
                    <button
                      type="button"
                      onClick={() => handleGroupToggle(activeGroupObj.id)}
                      aria-label={`Clear ${activeGroupObj.label} filter`}
                      className="rounded-full p-0.5 text-brand-navy/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                ) : null}

                {selectedArea !== "all" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-gold-border bg-brand-gold-soft px-2.5 py-0.5 text-xs font-semibold text-brand-navy">
                    <span>{selectedArea}</span>
                    <button
                      type="button"
                      onClick={() => handleAreaChange("all")}
                      aria-label={`Clear ${selectedArea} location filter`}
                      className="rounded-full p-0.5 text-brand-navy/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                ) : null}

                {verifiedOnly ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-gold-border bg-brand-gold-soft px-2.5 py-0.5 text-xs font-semibold text-brand-navy">
                    <span>Verified only</span>
                    <button
                      type="button"
                      onClick={handleVerifiedToggle}
                      aria-label="Clear verified only filter"
                      className="rounded-full p-0.5 text-brand-navy/70 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                ) : null}

                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex min-h-[36px] items-center rounded-lg px-2 text-xs font-semibold text-brand-navy underline underline-offset-4 transition-[transform,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-primary-hover active:scale-[0.97]"
                  >
                    Reset filters
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {hasVerifiedProfiles ? (
                  <button
                    type="button"
                    aria-pressed={verifiedOnly}
                    onClick={handleVerifiedToggle}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                      verifiedOnly
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "border-border-hairline bg-bg-surface text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/35"
                    }`}
                  >
                    <BadgeCheck
                      aria-hidden="true"
                      className={`size-3.5 shrink-0 ${
                        verifiedOnly
                          ? "text-brand-gold-light"
                          : "text-brand-signal"
                      }`}
                    />
                    <span>Verified Only</span>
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
                    triggerClassName="min-h-[40px] bg-bg-surface shadow-[0_1px_2px_rgba(11,36,68,0.05)]"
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
              <div className="mt-5 rounded-2xl border border-border-hairline bg-bg-surface p-8 text-center shadow-[var(--surface-shadow)]">
                <h3 className="text-balance text-lg font-bold text-brand-navy">
                  No matching listings found
                </h3>
                <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-relaxed text-ink-muted">
                  Try clearing your filters or post what you need in the
                  community request board below.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-navy px-5 text-sm font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft active:scale-[0.97]"
                  >
                    Reset filters
                  </button>
                  <Link
                    href="/request?new=1"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-gold px-5 text-sm font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-gold-hover active:scale-[0.97]"
                  >
                    Post a Need
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProfiles.map((profile) => (
                  <MemberCard
                    key={profile.id}
                    profile={profile}
                    onQuickView={setQuickViewProfile}
                    isSaved={isSaved(profile.id)}
                    onToggleSave={toggleSaved}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          /* Cold-start Empty State */
          <div className="mt-6 space-y-6">
            <div className="flex flex-col gap-4 rounded-2xl border border-border-hairline bg-bg-surface p-6 shadow-[var(--surface-shadow)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="max-w-lg space-y-1">
                <h3 className="text-balance text-lg font-bold text-brand-navy">
                  Be one of the first businesses listed
                </h3>
                <p className="text-pretty text-sm leading-relaxed text-ink-muted">
                  Submit your business or skill to get featured in the
                  KingdomLink directory.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link
                  href="/join"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-gold px-6 text-sm font-bold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-gold-hover active:scale-[0.97]"
                >
                  Get Listed
                </Link>
                <Link
                  href="/request?new=1"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-navy px-5 text-sm font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft active:scale-[0.97]"
                >
                  Post a Need
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-balance text-sm font-semibold text-brand-navy">
                Explore categories ready for founding listings
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {POPULAR_EMPTY_CATEGORIES.map((cat) => (
                  <Link
                    key={cat}
                    href={`/join?category=${encodeURIComponent(cat)}`}
                    className="group flex items-start gap-3 rounded-2xl border border-border-hairline bg-bg-surface p-4 shadow-[var(--surface-shadow)] transition-[transform,border-color,box-shadow] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--surface-shadow-hover)]"
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary-soft text-brand-navy">
                      <CategoryIcon category={cat} className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-snug text-brand-navy">
                        {cat}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Claim first spot
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          Section 5: Dark Royal Navy CTA Banner + Live Open Service Requests
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B2444] via-[#103059] to-[#0A2240] px-6 py-7 text-white shadow-md sm:px-10 sm:py-8">
          <div className="relative z-[1] flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4 md:items-center md:gap-5">
              <Users
                className="size-10 shrink-0 text-brand-gold-light"
                aria-hidden="true"
              />
              <div
                className="hidden h-12 w-0.5 shrink-0 bg-brand-gold-light/60 md:block"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  Have a need? Let the community help.
                </h2>
                <p className="mt-1 max-w-xl text-sm text-slate-200">
                  Post to Open Requests so listed members can pitch you on
                  WhatsApp, or keep it private for our youth executives to match
                  you.
                </p>
              </div>
            </div>

            <Link
              href="/request?new=1"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-brand-gold px-7 text-sm font-bold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-gold-hover active:scale-[0.97]"
            >
              <span>Post a Need →</span>
            </Link>
          </div>
        </div>

        {/* Live Open Service Requests */}
        {displayedRequests.length > 0 ? (
          <div className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-brand-navy sm:text-xl">
                  Open service requests
                </h3>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Pitch an open community request directly on WhatsApp.
                </p>
              </div>
              <Link
                href="/request"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-brand-navy/30 bg-bg-surface px-4 text-sm font-semibold text-brand-navy tabular-nums transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft active:scale-[0.97]"
              >
                <span>View all ({openRequests.length})</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {displayedRequests.map((req) => (
                <article
                  key={req.id}
                  className="flex flex-col justify-between rounded-2xl border border-border-hairline bg-bg-surface p-5 shadow-[var(--surface-shadow)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                      <span className="font-semibold text-brand-navy">
                        Posted by {getFirstName(req.requester_name)}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="size-3.5" aria-hidden="true" />
                        <span>{formatRelativeTime(req.created_at, now)}</span>
                      </span>
                    </div>

                    <p className="mt-2.5 line-clamp-3 text-pretty text-sm font-medium leading-relaxed text-ink-primary">
                      {req.need_description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-bg-subtle px-2.5 py-1 font-medium text-brand-navy">
                        <MapPin
                          className="size-3.5 text-brand-navy/70"
                          aria-hidden="true"
                        />
                        <span>{req.location}</span>
                      </span>
                      {req.budget_or_urgency ? (
                        <span className="rounded-lg border border-brand-gold-border bg-brand-gold-soft px-2.5 py-1 font-medium text-brand-gold-text">
                          {req.budget_or_urgency}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 border-t border-border-hairline pt-3.5">
                    <button
                      type="button"
                      onClick={() => setPitchTarget(req)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-brand-navy/35 bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft active:scale-[0.97]"
                    >
                      <MessageCircle className="size-4" aria-hidden="true" />
                      <span>Pitch for this job</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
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

      <MemberQuickViewDrawer
        profile={quickViewProfile}
        isSaved={quickViewProfile ? isSaved(quickViewProfile.id) : false}
        onToggleSave={toggleSaved}
        onClose={() => setQuickViewProfile(null)}
      />

      <ShortlistDrawer
        open={shortlistOpen}
        profiles={savedProfiles}
        onClose={() => setShortlistOpen(false)}
        onRemove={removeSaved}
        onClear={clearSaved}
      />

      {savedProfiles.length > 0 ? (
        <button
          type="button"
          onClick={() => setShortlistOpen(true)}
          aria-label={`Open saved shortlist (${savedProfiles.length})`}
          className="fixed right-4 bottom-24 z-30 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-brand-gold/40 bg-brand-navy px-4 text-sm font-semibold text-white shadow-[0_12px_28px_-8px_rgba(8,28,54,0.45)] transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold active:scale-[0.97] md:right-6 md:bottom-6 [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-gold [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover"
        >
          <Bookmark
            className="size-4 fill-brand-gold text-brand-gold"
            aria-hidden="true"
          />
          <span className="tabular-nums">Saved ({savedProfiles.length})</span>
        </button>
      ) : null}
    </div>
  );
}
