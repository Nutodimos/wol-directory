"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  MessageCircle,
  Pause,
  Pencil,
  Phone,
  RotateCw,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import type {
  AdminUserRow,
  ProfileRow,
  ProfileStatus,
  RecommendationRow,
  RecommendationStatus,
  ServiceRequestRow,
  ServiceRequestStatus,
} from "@/types/database";
import {
  buildTelUrl,
  buildWhatsAppUrl,
  formatDisplayPhone,
} from "@/lib/phone";
import { isAllowedCvUrl } from "@/lib/validation/assetUrl";
import {
  rotateProfileEditToken,
  signOutAdmin,
  toggleProfileVerified,
  updateProfileStatus,
  updateRecommendationStatus,
  updateServiceRequestStatus,
} from "@/app/admin/actions";
import { ChangePasswordModal } from "@/components/admin/ChangePasswordModal";
import { QuickEditProfileModal } from "@/components/admin/QuickEditProfileModal";
import { TeamManagementTab } from "@/components/admin/TeamManagementTab";

interface AdminDashboardProps {
  currentUserId: string;
  userEmail: string;
  isSuperAdmin: boolean;
  profiles: ProfileRow[];
  recommendations: RecommendationRow[];
  serviceRequests: ServiceRequestRow[];
  editTokens?: Record<string, string>;
  admins: AdminUserRow[];
  teamManagementEnabled: boolean;
}

type AdminTab = "profiles" | "recommendations" | "requests" | "team";

function statusBadgeStyle(status: string): string {
  switch (status) {
    case "approved":
    case "matched":
      return "bg-brand-lime-soft text-brand-lime-text border-brand-lime/25";
    case "pending":
    case "open":
      return "bg-brand-gold-soft text-brand-gold-text border-brand-gold-border";
    case "paused":
      return "bg-bg-subtle text-ink-muted border-border-hairline";
    case "rejected":
    case "closed":
      return "bg-brand-accent-soft text-brand-accent-text border-brand-accent/25";
    default:
      return "bg-bg-subtle text-ink-muted border-border-hairline";
  }
}

function formatAuditTrail(
  reviewedByEmail?: string | null,
  reviewedAt?: string | null,
): string | null {
  const email = reviewedByEmail?.trim() || null;
  let dateText: string | null = null;
  if (reviewedAt) {
    const parsed = new Date(reviewedAt);
    if (!Number.isNaN(parsed.getTime())) {
      dateText = parsed.toLocaleString("en-NG", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }
  if (!email && !dateText) return null;
  if (email && dateText) return `Last updated by ${email} · ${dateText}`;
  if (email) return `Last updated by ${email}`;
  return `Last updated ${dateText}`;
}

function escapeCsvCell(
  value: string | number | boolean | null | undefined,
): string {
  const str = value == null ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminDashboard({
  currentUserId,
  userEmail,
  isSuperAdmin,
  profiles,
  recommendations,
  serviceRequests,
  editTokens,
  admins,
  teamManagementEnabled,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("profiles");
  const [profileFilter, setProfileFilter] = useState<"all" | ProfileStatus>(
    "pending",
  );
  const [recFilter, setRecFilter] = useState<"all" | RecommendationStatus>(
    "pending",
  );
  const [reqFilter, setReqFilter] = useState<"all" | ServiceRequestStatus>(
    "open",
  );

  const [profileSearch, setProfileSearch] = useState("");
  const [recSearch, setRecSearch] = useState("");
  const [reqSearch, setReqSearch] = useState("");

  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(
    null,
  );
  const [editingProfile, setEditingProfile] = useState<ProfileRow | null>(null);
  const [showChangePassword, setShowChangePassword] = useState(false);

  const [tokenMap, setTokenMap] = useState<Record<string, string>>(
    () => editTokens ?? {},
  );
  const [copiedProfileId, setCopiedProfileId] = useState<string | null>(null);
  const [rotatingProfileId, setRotatingProfileId] = useState<string | null>(
    null,
  );
  const copyTimerRef = useRef<number | null>(null);
  const [origin, setOrigin] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
    whatsappUrl?: string;
    whatsappLabel?: string;
  } | null>(null);

  useEffect(() => {
    setTokenMap(editTokens ?? {});
  }, [editTokens]);

  useEffect(() => {
    setOrigin(window.location.origin);
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  function buildApprovedNotifyWhatsAppUrl(
    profile: ProfileRow,
    overrideToken?: string,
  ): string {
    const base =
      origin || (typeof window !== "undefined" ? window.location.origin : "");
    const firstName =
      profile.full_name.trim().split(/\s+/)[0] || profile.full_name;
    const liveUrl = `${base}/member/${profile.slug}`;
    const token = overrideToken ?? tokenMap[profile.id];
    const editUrl = token ? `${base}/edit/${token}` : null;

    const lines = [
      `Hi ${firstName}, your KingdomLink listing is now live.`,
      "",
      `View your listing:\n${liveUrl}`,
    ];

    if (editUrl) {
      lines.push(
        "",
        `Save this private link to update your details, add photos, or pause your listing anytime (keep it private):\n${editUrl}`,
      );
    }

    return buildWhatsAppUrl(profile.phone_whatsapp, lines.join("\n"));
  }

  function scheduleCopyReset(profileId: string) {
    setCopiedProfileId(profileId);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedProfileId((prev) => (prev === profileId ? null : prev));
    }, 2500);
  }

  async function handleCopyEditLink(profileId: string, token: string) {
    setConfirmAction(null);
    const url = `${window.location.origin}/edit/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      scheduleCopyReset(profileId);
    } catch {
      setFeedback({
        type: "error",
        message: "Could not copy edit link to clipboard.",
      });
    }
  }

  async function handleRotateEditLink(profile: ProfileRow) {
    setFeedback(null);
    setConfirmAction(null);
    setRotatingProfileId(profile.id);
    const res = await rotateProfileEditToken({ profileId: profile.id });
    setRotatingProfileId(null);

    if (!res.ok) {
      setFeedback({ type: "error", message: res.error });
      return;
    }

    setTokenMap((prev) => ({ ...prev, [profile.id]: res.token }));

    let copied = false;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/edit/${res.token}`,
      );
      copied = true;
      scheduleCopyReset(profile.id);
    } catch {
      copied = false;
    }

    setFeedback({
      type: "success",
      message: copied
        ? `New edit link created and copied for ${profile.full_name}.`
        : `New edit link created for ${profile.full_name}.`,
    });
    router.refresh();
  }

  const profileMap = useMemo(() => {
    const map = new Map<string, ProfileRow>();
    for (const p of profiles) map.set(p.id, p);
    return map;
  }, [profiles]);

  const counts = useMemo(() => {
    return {
      pendingProfiles: profiles.filter((p) => p.status === "pending").length,
      approvedProfiles: profiles.filter((p) => p.status === "approved").length,
      verifiedProfiles: profiles.filter((p) => p.is_verified).length,
      pendingRecs: recommendations.filter((r) => r.status === "pending").length,
      approvedRecs: recommendations.filter((r) => r.status === "approved").length,
      openRequests: serviceRequests.filter((r) => r.status === "open").length,
      matchedRequests: serviceRequests.filter((r) => r.status === "matched")
        .length,
    };
  }, [profiles, recommendations, serviceRequests]);

  const filteredProfiles = useMemo(() => {
    const byStatus =
      profileFilter === "all"
        ? profiles
        : profiles.filter((p) => p.status === profileFilter);
    const q = profileSearch.trim().toLowerCase();
    if (!q) return byStatus;

    return byStatus.filter((p) => {
      if (p.full_name.toLowerCase().includes(q)) return true;
      if (p.phone_whatsapp.toLowerCase().includes(q)) return true;
      if (formatDisplayPhone(p.phone_whatsapp).toLowerCase().includes(q))
        return true;
      if (p.headline.toLowerCase().includes(q)) return true;
      if (p.category.toLowerCase().includes(q)) return true;
      return p.service_areas.some((area) => area.toLowerCase().includes(q));
    });
  }, [profiles, profileFilter, profileSearch]);

  const filteredRecommendations = useMemo(() => {
    const byStatus =
      recFilter === "all"
        ? recommendations
        : recommendations.filter((r) => r.status === recFilter);
    const q = recSearch.trim().toLowerCase();
    if (!q) return byStatus;

    return byStatus.filter((r) => {
      if (r.recommender_name.toLowerCase().includes(q)) return true;
      if (r.recommender_phone.toLowerCase().includes(q)) return true;
      if (formatDisplayPhone(r.recommender_phone).toLowerCase().includes(q))
        return true;
      if (r.note && r.note.toLowerCase().includes(q)) return true;
      const targetName = profileMap.get(r.profile_id)?.full_name ?? "";
      return targetName.toLowerCase().includes(q);
    });
  }, [recommendations, recFilter, recSearch, profileMap]);

  const filteredRequests = useMemo(() => {
    const byStatus =
      reqFilter === "all"
        ? serviceRequests
        : serviceRequests.filter((r) => r.status === reqFilter);
    const q = reqSearch.trim().toLowerCase();
    if (!q) return byStatus;

    return byStatus.filter((r) => {
      if (r.requester_name.toLowerCase().includes(q)) return true;
      if (r.requester_whatsapp.toLowerCase().includes(q)) return true;
      if (formatDisplayPhone(r.requester_whatsapp).toLowerCase().includes(q))
        return true;
      if (r.need_description.toLowerCase().includes(q)) return true;
      return r.location.toLowerCase().includes(q);
    });
  }, [serviceRequests, reqFilter, reqSearch]);

  function handleExportCsv() {
    setConfirmAction(null);
    const headers = [
      "Full Name",
      "Status",
      "Verified",
      "Track",
      "Category",
      "Headline",
      "Years Experience",
      "WhatsApp",
      "Email",
      "Service Areas",
      "Skills",
      "Ratings",
      "Avg Rating",
      "Submitted",
      "Reviewed By",
      "Reviewed At",
    ];

    const rows = filteredProfiles.map((p) => [
      p.full_name,
      p.status,
      p.is_verified ? "Yes" : "No",
      p.track,
      p.category,
      p.headline,
      p.years_experience,
      p.phone_whatsapp,
      p.email ?? "",
      p.service_areas.join("; "),
      (p.skills ?? []).join("; "),
      p.recommendation_count,
      p.recommendation_count > 0
        ? Number(p.average_rating || 5).toFixed(1)
        : "",
      p.created_at,
      p.reviewed_by_email ?? "",
      p.reviewed_at ?? "",
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((row) => row.map(escapeCsvCell).join(",")),
    ];

    const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `kingdomlink-businesses-${today}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  async function handleProfileStatus(
    profile: ProfileRow,
    status: ProfileStatus,
    isVerified?: boolean,
  ) {
    setConfirmAction(null);
    setFeedback(null);
    setBusyId(profile.id);
    const res = await updateProfileStatus({
      id: profile.id,
      status,
      is_verified: isVerified,
      slug: profile.slug,
    });
    setBusyId(null);

    if (!res.ok) {
      setFeedback({ type: "error", message: res.error });
      return;
    }

    const message =
      status === "approved" && isVerified === true
        ? `${profile.full_name} approved and verified.`
        : status === "approved" && isVerified === false
          ? `${profile.full_name} approved as a Community listing.`
          : `${profile.full_name} marked as ${status}.`;

    const hasEditToken = Boolean(tokenMap[profile.id]);
    setFeedback({
      type: "success",
      message,
      whatsappUrl:
        status === "approved"
          ? buildApprovedNotifyWhatsAppUrl(profile)
          : undefined,
      whatsappLabel:
        status === "approved"
          ? hasEditToken
            ? "Send Live + Edit Link on WhatsApp"
            : "Send Live Link on WhatsApp"
          : undefined,
    });
    router.refresh();
  }

  async function handleToggleVerified(profile: ProfileRow) {
    setConfirmAction(null);
    const nextVerified = !profile.is_verified;
    setFeedback(null);
    setBusyId(profile.id);
    const res = await toggleProfileVerified({
      id: profile.id,
      is_verified: nextVerified,
      slug: profile.slug,
    });
    setBusyId(null);

    if (!res.ok) {
      setFeedback({ type: "error", message: res.error });
      return;
    }

    setFeedback({
      type: "success",
      message: nextVerified
        ? `${profile.full_name} marked as Verified Member.`
        : `Removed Verified Member badge from ${profile.full_name}.`,
    });
    router.refresh();
  }

  async function handleRecStatus(
    rec: RecommendationRow,
    status: RecommendationStatus,
  ) {
    setConfirmAction(null);
    setFeedback(null);
    setBusyId(rec.id);
    const targetProfile = profileMap.get(rec.profile_id);
    const res = await updateRecommendationStatus({
      id: rec.id,
      status,
      profileSlug: targetProfile?.slug,
    });
    setBusyId(null);

    if (!res.ok) {
      setFeedback({ type: "error", message: res.error });
      return;
    }

    setFeedback({
      type: "success",
      message: `Rating marked as ${status}.`,
    });
    router.refresh();
  }

  async function handleRequestStatus(
    req: ServiceRequestRow,
    status: ServiceRequestStatus,
  ) {
    setConfirmAction(null);
    setFeedback(null);
    setBusyId(req.id);
    const res = await updateServiceRequestStatus({ id: req.id, status });
    setBusyId(null);

    if (!res.ok) {
      setFeedback({ type: "error", message: res.error });
      return;
    }

    setFeedback({
      type: "success",
      message: `Request from ${req.requester_name} marked as ${status}.`,
    });
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      {/* Header Bar */}
      <div className="liquid-glass-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            KingdomLink Admin
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <p className="text-sm text-ink-muted">
              Signed in as <span className="font-medium text-ink-primary">{userEmail}</span>
            </p>
            {isSuperAdmin ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-brand-gold-border bg-brand-gold-soft px-2.5 py-0.5 text-xs font-semibold text-brand-gold-text">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Super Admin</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setConfirmAction(null);
              setShowChangePassword(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
          >
            <KeyRound className="h-4 w-4 text-ink-muted" />
            <span>Change password</span>
          </button>

          <form action={signOutAdmin}>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
            >
              <LogOut className="h-4 w-4 text-ink-muted" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            setConfirmAction(null);
            setActiveTab("profiles");
            setProfileFilter("pending");
          }}
          className={`min-h-[44px] rounded-2xl border bg-bg-surface p-5 text-left shadow-[var(--surface-shadow)] transition-[transform,border-color,box-shadow] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
            activeTab === "profiles"
              ? "border-brand-navy ring-1 ring-brand-navy/20"
              : "border-border-hairline [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink-muted">Businesses</p>
            <span className="text-xs font-medium text-ink-muted">Pending</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-navy tabular-nums">
            {counts.pendingProfiles}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted tabular-nums">
            {counts.approvedProfiles} live · {counts.verifiedProfiles} verified
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setConfirmAction(null);
            setActiveTab("recommendations");
            setRecFilter("pending");
          }}
          className={`min-h-[44px] rounded-2xl border bg-bg-surface p-5 text-left shadow-[var(--surface-shadow)] transition-[transform,border-color,box-shadow] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
            activeTab === "recommendations"
              ? "border-brand-navy ring-1 ring-brand-navy/20"
              : "border-border-hairline [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink-muted">Ratings</p>
            <span className="text-xs font-medium text-ink-muted">Pending</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-navy tabular-nums">
            {counts.pendingRecs}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted tabular-nums">
            {counts.approvedRecs} published
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setConfirmAction(null);
            setActiveTab("requests");
            setReqFilter("open");
          }}
          className={`min-h-[44px] rounded-2xl border bg-bg-surface p-5 text-left shadow-[var(--surface-shadow)] transition-[transform,border-color,box-shadow] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
            activeTab === "requests"
              ? "border-brand-navy ring-1 ring-brand-navy/20"
              : "border-border-hairline [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink-muted">
              Service requests
            </p>
            <span className="text-xs font-medium text-ink-muted">Open</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-brand-navy tabular-nums">
            {counts.openRequests}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted tabular-nums">
            {counts.matchedRequests} matched
          </p>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role="status"
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-brand-accent/25 bg-brand-accent-soft text-brand-accent-text"
              : "border-brand-lime/25 bg-brand-lime-soft text-brand-lime-text"
          }`}
        >
          <span className="font-medium">{feedback.message}</span>
          <div className="flex items-center gap-2">
            {feedback.whatsappUrl ? (
              <a
                href={feedback.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-3.5 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97] sm:text-sm"
              >
                <MessageCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{feedback.whatsappLabel ?? "Send on WhatsApp"}</span>
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-current opacity-70 transition-[transform,opacity] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100 active:scale-[0.95]"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap gap-2 border-b border-border-hairline pb-3"
      >
        {(
          [
            {
              id: "profiles",
              label: "Businesses",
              badge: counts.pendingProfiles,
            },
            {
              id: "recommendations",
              label: "Ratings",
              badge: counts.pendingRecs,
            },
            {
              id: "requests",
              label: "Service requests",
              badge: counts.openRequests,
            },
            {
              id: "team",
              label: "Team",
              badge: admins.length,
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setConfirmAction(null);
                setActiveTab(tab.id);
              }}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                active
                  ? "bg-brand-primary text-white"
                  : "border border-border-hairline bg-bg-surface text-ink-primary [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-bg-subtle text-ink-muted"
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BUSINESSES */}
      {activeTab === "profiles" ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "pending", label: "Pending" },
                  { id: "approved", label: "Approved" },
                  { id: "paused", label: "Paused" },
                  { id: "rejected", label: "Rejected" },
                  { id: "all", label: "All" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setConfirmAction(null);
                    setProfileFilter(f.id);
                  }}
                  className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-sm font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                    profileFilter === f.id
                      ? "border-brand-navy bg-brand-primary-soft text-brand-navy"
                      : "border-border-hairline bg-bg-surface text-ink-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:w-72">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                />
                <input
                  type="search"
                  value={profileSearch}
                  onChange={(e) => setProfileSearch(e.target.value)}
                  placeholder="Search name, phone, area, skill..."
                  aria-label="Search businesses"
                  className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface pr-11 pl-10 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                />
                {profileSearch ? (
                  <button
                    type="button"
                    onClick={() => setProfileSearch("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredProfiles.length === 0}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download className="h-4 w-4 text-ink-muted" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {filteredProfiles.length === 0 ? (
            <div className="liquid-glass-card rounded-2xl p-8 text-center text-sm text-ink-muted">
              No businesses in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredProfiles.map((profile) => {
                const isExpanded = expandedProfileId === profile.id;
                const isBusy = busyId === profile.id;
                const isRotating = rotatingProfileId === profile.id;
                const editToken = tokenMap[profile.id];
                const isConfirmingReject =
                  confirmAction === `profile-reject:${profile.id}`;
                const isConfirmingUnverify =
                  confirmAction === `profile-unverify:${profile.id}`;
                const isConfirmingRotate =
                  confirmAction === `profile-rotate:${profile.id}`;
                const auditText = formatAuditTrail(
                  profile.reviewed_by_email,
                  profile.reviewed_at,
                );
                const verifyWaText = `Hi ${profile.full_name}, this is KingdomLink confirming your listing.`;

                return (
                  <div
                    key={profile.id}
                    className="liquid-glass-card rounded-2xl p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold text-brand-navy">
                            {profile.full_name}
                          </h2>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeStyle(profile.status)}`}
                          >
                            {profile.status}
                          </span>
                          {profile.is_verified ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-brand-lime/25 bg-brand-lime-soft px-2.5 py-0.5 text-xs font-semibold text-brand-lime-text">
                              <BadgeCheck className="h-3.5 w-3.5 text-brand-signal" />
                              <span>Verified</span>
                            </span>
                          ) : profile.status === "approved" ? (
                            <span className="rounded-full border border-border-hairline bg-bg-subtle px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                              Community
                            </span>
                          ) : null}
                          {profile.status === "pending" &&
                          profile.claims_church_member ? (
                            <span className="rounded-full border border-brand-gold-border bg-brand-gold-soft px-2.5 py-0.5 text-xs font-medium text-brand-gold-text">
                              Requested Verification
                            </span>
                          ) : null}
                          <span className="rounded-md bg-bg-subtle px-2 py-0.5 text-xs font-medium text-brand-navy capitalize">
                            {profile.track}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-ink-primary">
                          {profile.headline} · {profile.category} ·{" "}
                          <span className="tabular-nums">
                            {profile.years_experience} yrs
                          </span>
                        </p>
                        <p className="text-xs text-ink-muted">
                          Areas: {profile.service_areas.join(", ")}
                        </p>
                        {auditText ? (
                          <p className="text-xs text-ink-muted tabular-nums">
                            {auditText}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
                          <span className="font-medium text-ink-primary tabular-nums">
                            {formatDisplayPhone(profile.phone_whatsapp)}
                          </span>
                          {profile.status === "approved" ? (
                            <Link
                              href={`/member/${profile.slug}`}
                              target="_blank"
                              className="inline-flex min-h-[44px] items-center gap-1 rounded-md font-semibold text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>View public page</span>
                            </Link>
                          ) : null}
                          {profile.cv_url && isAllowedCvUrl(profile.cv_url) ? (
                            <a
                              href={profile.cv_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center gap-1 rounded-md font-semibold text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>Uploaded CV</span>
                            </a>
                          ) : null}
                          {editToken ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyEditLink(profile.id, editToken)
                                }
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg font-semibold text-ink-muted transition-[transform,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97]"
                              >
                                {copiedProfileId === profile.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-brand-signal" />
                                    <span className="text-brand-lime-text">
                                      Edit link copied
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Link2 className="h-3.5 w-3.5" />
                                    <span>Copy Edit Link</span>
                                  </>
                                )}
                              </button>

                              <Link
                                href={`/edit/${editToken}`}
                                target="_blank"
                                onClick={() => setConfirmAction(null)}
                                className="inline-flex min-h-[44px] items-center gap-1 rounded-md font-semibold text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Open Full Editor</span>
                              </Link>

                              {isConfirmingRotate ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleRotateEditLink(profile)
                                    }
                                    disabled={isRotating}
                                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-brand-gold-hover px-3 font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-gold-text active:scale-[0.97] disabled:opacity-50"
                                  >
                                    {isRotating ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <RotateCw className="h-3.5 w-3.5" />
                                    )}
                                    <span>Confirm reset?</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmAction(null)}
                                    disabled={isRotating}
                                    className="inline-flex min-h-[44px] items-center rounded-lg border border-border-hairline bg-bg-surface px-2.5 font-semibold text-ink-primary transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmAction(
                                      `profile-rotate:${profile.id}`,
                                    )
                                  }
                                  disabled={isRotating}
                                  className="inline-flex min-h-[44px] items-center gap-1 rounded-md font-semibold text-ink-muted transition-[transform,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97] disabled:opacity-50"
                                >
                                  <RotateCw className="h-3.5 w-3.5" />
                                  <span>Reset Link</span>
                                </button>
                              )}
                            </>
                          ) : null}
                        </div>
                      </div>

                      {/* 1-Thumb Mobile Action Controls */}
                      <div className="flex w-full flex-col gap-2 lg:w-80 lg:shrink-0">
                        {profile.status !== "approved" ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleProfileStatus(profile, "approved", true)
                              }
                              disabled={isBusy}
                              className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-3.5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <BadgeCheck className="h-4 w-4" />
                              <span>Approve &amp; Verify</span>
                            </button>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleProfileStatus(profile, "approved", false)
                                }
                                disabled={isBusy}
                                className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-3 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                              >
                                <Check className="h-4 w-4 shrink-0" />
                                <span className="truncate">
                                  Approve (Community)
                                </span>
                              </button>

                              <a
                                href={buildWhatsAppUrl(
                                  profile.phone_whatsapp,
                                  verifyWaText,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setConfirmAction(null)}
                                className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-brand-lime/30 bg-brand-lime-soft px-3 text-sm font-semibold text-brand-lime-text transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-lime-soft/75 active:scale-[0.97]"
                              >
                                <MessageCircle className="h-4 w-4 shrink-0" />
                                <span className="truncate">WhatsApp</span>
                              </a>
                            </div>
                          </>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (profile.is_verified && !isConfirmingUnverify) {
                                  setConfirmAction(
                                    `profile-unverify:${profile.id}`,
                                  );
                                  return;
                                }
                                void handleToggleVerified(profile);
                              }}
                              disabled={isBusy}
                              className={`inline-flex min-h-[48px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${
                                isConfirmingUnverify
                                  ? "bg-brand-accent text-white [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-accent-text"
                                  : profile.is_verified
                                    ? "border border-border-hairline bg-bg-surface text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                                    : "bg-brand-primary text-white [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover"
                              }`}
                            >
                              <BadgeCheck className="h-4 w-4 shrink-0" />
                              <span className="truncate">
                                {isConfirmingUnverify
                                  ? "Confirm?"
                                  : profile.is_verified
                                    ? "Remove Verification"
                                    : "Verify Member"}
                              </span>
                            </button>

                            <a
                              href={buildApprovedNotifyWhatsAppUrl(profile)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => setConfirmAction(null)}
                              className="inline-flex min-h-[48px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-3 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97] sm:text-sm"
                            >
                              <MessageCircle
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0"
                              />
                              <span className="truncate">
                                {editToken
                                  ? "Send Live + Edit Link"
                                  : "Send Live Link"}
                              </span>
                            </a>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmAction(null);
                              setEditingProfile(profile);
                            }}
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-2 text-xs font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:text-sm"
                          >
                            <Pencil className="h-4 w-4 shrink-0" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleProfileStatus(profile, "paused")
                            }
                            disabled={isBusy || profile.status === "paused"}
                            className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-2 text-xs font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:text-sm"
                          >
                            <Pause className="h-4 w-4 shrink-0" />
                            <span>Pause</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!isConfirmingReject) {
                                setConfirmAction(
                                  `profile-reject:${profile.id}`,
                                );
                                return;
                              }
                              void handleProfileStatus(profile, "rejected");
                            }}
                            disabled={isBusy || profile.status === "rejected"}
                            className={`inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:text-sm ${
                              isConfirmingReject
                                ? "bg-brand-accent text-white [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-accent-text"
                                : "border border-brand-accent/25 bg-brand-accent-soft text-brand-accent-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-accent-soft/75"
                            }`}
                          >
                            <X className="h-4 w-4 shrink-0" />
                            <span>{isConfirmingReject ? "Confirm?" : "Reject"}</span>
                          </button>
                        </div>

                        {isConfirmingReject || isConfirmingUnverify ? (
                          <button
                            type="button"
                            onClick={() => setConfirmAction(null)}
                            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-border-hairline bg-bg-surface px-3 text-xs font-semibold text-ink-muted transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
                          >
                            Cancel
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {/* Expandable Details */}
                    <div className="mt-3 border-t border-border-hairline pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProfileId(isExpanded ? null : profile.id)
                        }
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-md text-xs font-semibold text-ink-muted transition-[transform,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97]"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-4 w-4" />
                            <span>Hide details</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-4 w-4" />
                            <span>Preview bio, past work &amp; photos</span>
                          </>
                        )}
                      </button>

                      {isExpanded ? (
                        <div className="mt-3 space-y-3 text-sm text-ink-primary">
                          {profile.bio ? (
                            <p className="whitespace-pre-line">{profile.bio}</p>
                          ) : null}
                          {profile.past_jobs.length > 0 ? (
                            <div className="space-y-1.5">
                              <p className="text-xs font-semibold text-ink-muted">
                                Past work
                              </p>
                              {profile.past_jobs.map((job, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-lg bg-bg-subtle p-2.5"
                                >
                                  <p className="font-semibold text-brand-navy">
                                    {job.title}
                                  </p>
                                  <p className="text-xs text-ink-muted">
                                    {job.description}
                                  </p>
                                </div>
                              ))}
                            </div>
                          ) : null}
                          {profile.work_photos.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {profile.work_photos.map((url) => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  key={url}
                                  src={url}
                                  alt="Work sample"
                                  className="h-20 w-20 rounded-lg border border-border-hairline object-cover"
                                />
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 2: RATINGS */}
      {activeTab === "recommendations" ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "pending", label: "Pending" },
                  { id: "approved", label: "Approved" },
                  { id: "rejected", label: "Rejected" },
                  { id: "all", label: "All" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setConfirmAction(null);
                    setRecFilter(f.id);
                  }}
                  className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-sm font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                    recFilter === f.id
                      ? "border-brand-navy bg-brand-primary-soft text-brand-navy"
                      : "border-border-hairline bg-bg-surface text-ink-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-72">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="search"
                value={recSearch}
                onChange={(e) => setRecSearch(e.target.value)}
                placeholder="Search reviewer, member, note..."
                aria-label="Search ratings"
                className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface pr-11 pl-10 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
              />
              {recSearch ? (
                <button
                  type="button"
                  onClick={() => setRecSearch("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>

          {filteredRecommendations.length === 0 ? (
            <div className="liquid-glass-card rounded-2xl p-8 text-center text-sm text-ink-muted">
              No ratings in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRecommendations.map((rec) => {
                const target = profileMap.get(rec.profile_id);
                const isBusy = busyId === rec.id;
                const isConfirmingReject =
                  confirmAction === `rec-reject:${rec.id}`;
                const auditText = formatAuditTrail(
                  rec.reviewed_by_email,
                  rec.reviewed_at,
                );

                return (
                  <div
                    key={rec.id}
                    className="liquid-glass-card flex flex-col justify-between gap-4 rounded-2xl p-5 lg:flex-row lg:items-center"
                  >
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-brand-navy">
                          {rec.recommender_name}
                        </span>
                        <span className="text-xs text-ink-muted">rated</span>
                        <span className="text-sm font-bold text-brand-navy">
                          {target?.full_name ?? "Member"}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-full border border-brand-gold-border bg-brand-gold-soft px-2 py-0.5 text-xs font-semibold text-brand-gold-text tabular-nums"
                          aria-label={`Rated ${rec.rating ?? 5} out of 5`}
                        >
                          <span
                            className="inline-flex items-center gap-0.5"
                            aria-hidden="true"
                          >
                            {[1, 2, 3, 4, 5].map((starValue) => (
                              <Star
                                key={starValue}
                                className={`h-3 w-3 ${
                                  starValue <= (rec.rating ?? 5)
                                    ? "fill-brand-gold text-brand-gold"
                                    : "text-brand-gold-text/30"
                                }`}
                              />
                            ))}
                          </span>
                          <span>{rec.rating ?? 5}/5</span>
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeStyle(rec.status)}`}
                        >
                          {rec.status}
                        </span>
                      </div>

                      {rec.note ? (
                        <p className="text-sm text-ink-primary">
                          &ldquo;{rec.note}&rdquo;
                        </p>
                      ) : null}

                      <p className="text-xs font-medium text-ink-muted">
                        Verification phone:{" "}
                        <strong className="text-brand-navy tabular-nums">
                          {formatDisplayPhone(rec.recommender_phone)}
                        </strong>
                      </p>

                      {auditText ? (
                        <p className="text-xs text-ink-muted tabular-nums">
                          {auditText}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex w-full flex-col gap-2 lg:w-64 lg:shrink-0">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleRecStatus(rec, "approved")}
                          disabled={isBusy || rec.status === "approved"}
                          className="inline-flex min-h-[48px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-3.5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Check className="h-4 w-4 shrink-0" />
                          <span>Approve</span>
                        </button>

                        <a
                          href={buildWhatsAppUrl(rec.recommender_phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setConfirmAction(null)}
                          className="inline-flex min-h-[48px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-brand-lime/30 bg-brand-lime-soft px-3.5 text-sm font-semibold text-brand-lime-text transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-lime-soft/75 active:scale-[0.97]"
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" />
                          <span>WhatsApp</span>
                        </a>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={buildTelUrl(rec.recommender_phone)}
                          onClick={() => setConfirmAction(null)}
                          className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-3 text-sm font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
                        >
                          <Phone className="h-4 w-4 shrink-0" />
                          <span>Call</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            if (!isConfirmingReject) {
                              setConfirmAction(`rec-reject:${rec.id}`);
                              return;
                            }
                            void handleRecStatus(rec, "rejected");
                          }}
                          disabled={isBusy || rec.status === "rejected"}
                          className={`inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${
                            isConfirmingReject
                              ? "bg-brand-accent text-white [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-accent-text"
                              : "border border-brand-accent/25 bg-brand-accent-soft text-brand-accent-text [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-accent-soft/75"
                          }`}
                        >
                          <X className="h-4 w-4 shrink-0" />
                          <span>{isConfirmingReject ? "Confirm?" : "Reject"}</span>
                        </button>
                      </div>

                      {isConfirmingReject ? (
                        <button
                          type="button"
                          onClick={() => setConfirmAction(null)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-border-hairline bg-bg-surface px-3 text-xs font-semibold text-ink-muted transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
                        >
                          Cancel
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 3: SERVICE REQUESTS */}
      {activeTab === "requests" ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "open", label: "Open" },
                  { id: "matched", label: "Matched" },
                  { id: "closed", label: "Closed" },
                  { id: "all", label: "All" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setConfirmAction(null);
                    setReqFilter(f.id);
                  }}
                  className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-sm font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                    reqFilter === f.id
                      ? "border-brand-navy bg-brand-primary-soft text-brand-navy"
                      : "border-border-hairline bg-bg-surface text-ink-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-72">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="search"
                value={reqSearch}
                onChange={(e) => setReqSearch(e.target.value)}
                placeholder="Search requester, need, location..."
                aria-label="Search service requests"
                className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface pr-11 pl-10 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
              />
              {reqSearch ? (
                <button
                  type="button"
                  onClick={() => setReqSearch("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="liquid-glass-card rounded-2xl p-8 text-center text-sm text-ink-muted">
              No service requests in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((req) => {
                const isBusy = busyId === req.id;
                const waText = `Hi ${req.requester_name}, this is KingdomLink regarding your service request in ${req.location}.`;
                const auditText = formatAuditTrail(
                  req.reviewed_by_email,
                  req.reviewed_at,
                );

                return (
                  <div
                    key={req.id}
                    className="liquid-glass-card flex flex-col justify-between gap-4 rounded-2xl p-5 lg:flex-row lg:items-start"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-brand-navy">
                          {req.requester_name}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeStyle(req.status)}`}
                        >
                          {req.status}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            req.is_public === false
                              ? "border-border-hairline bg-bg-subtle text-ink-muted"
                              : "border-brand-navy/15 bg-brand-primary-soft text-brand-navy"
                          }`}
                        >
                          {req.is_public === false ? "Private" : "Public"}
                        </span>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {new Date(req.created_at).toLocaleDateString("en-NG", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-ink-primary">
                        {req.need_description}
                      </p>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                        <span>
                          Location: <strong className="text-ink-primary">{req.location}</strong>
                        </span>
                        {req.budget_or_urgency ? (
                          <span>
                            Budget / Urgency:{" "}
                            <strong className="text-ink-primary">{req.budget_or_urgency}</strong>
                          </span>
                        ) : null}
                        <span>
                          WhatsApp:{" "}
                          <strong className="text-ink-primary tabular-nums">
                            {formatDisplayPhone(req.requester_whatsapp)}
                          </strong>
                        </span>
                      </div>

                      {auditText ? (
                        <p className="text-xs text-ink-muted tabular-nums">
                          {auditText}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex w-full flex-col gap-2 lg:w-64 lg:shrink-0">
                      <a
                        href={buildWhatsAppUrl(req.requester_whatsapp, waText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setConfirmAction(null)}
                        className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-4 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>Message on WhatsApp</span>
                      </a>

                      <div className="grid grid-cols-2 gap-2">
                        {req.status !== "matched" ? (
                          <button
                            type="button"
                            onClick={() => handleRequestStatus(req, "matched")}
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-3 text-sm font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] disabled:opacity-50"
                          >
                            <Check className="h-4 w-4 shrink-0 text-brand-signal" />
                            <span className="truncate">Mark Matched</span>
                          </button>
                        ) : null}

                        {req.status !== "closed" ? (
                          <button
                            type="button"
                            onClick={() => handleRequestStatus(req, "closed")}
                            disabled={isBusy}
                            className={`inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-3 text-sm font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] disabled:opacity-50 ${
                              req.status === "matched" ? "col-span-2" : ""
                            }`}
                          >
                            <X className="h-4 w-4 shrink-0" />
                            <span>Close</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRequestStatus(req, "open")}
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-3 text-sm font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] disabled:opacity-50"
                          >
                            <span>Reopen</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 4: TEAM */}
      {activeTab === "team" ? (
        <TeamManagementTab
          currentUserId={currentUserId}
          isSuperAdmin={isSuperAdmin}
          admins={admins}
          teamManagementEnabled={teamManagementEnabled}
          onFeedback={(nextFeedback) => setFeedback(nextFeedback)}
          onTeamChanged={() => router.refresh()}
        />
      ) : null}

      {/* Quick Edit Modal */}
      {editingProfile ? (
        <QuickEditProfileModal
          profile={editingProfile}
          onClose={() => setEditingProfile(null)}
          onSaved={() => {
            const name = editingProfile.full_name;
            setEditingProfile(null);
            setFeedback({
              type: "success",
              message: `Saved changes to ${name}.`,
            });
            router.refresh();
          }}
        />
      ) : null}

      {/* Change Password Modal */}
      {showChangePassword ? (
        <ChangePasswordModal
          onClose={() => setShowChangePassword(false)}
          onSaved={() => {
            setShowChangePassword(false);
            setFeedback({
              type: "success",
              message: "Password updated.",
            });
          }}
        />
      ) : null}
    </div>
  );
}
