"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Link2,
  LogOut,
  MessageCircle,
  Pause,
  Pencil,
  Phone,
  X,
} from "lucide-react";
import type {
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
  signOutAdmin,
  toggleProfileVerified,
  updateProfileStatus,
  updateRecommendationStatus,
  updateServiceRequestStatus,
} from "@/app/admin/actions";
import { QuickEditProfileModal } from "@/components/admin/QuickEditProfileModal";

interface AdminDashboardProps {
  userEmail: string;
  profiles: ProfileRow[];
  recommendations: RecommendationRow[];
  serviceRequests: ServiceRequestRow[];
  editTokens?: Record<string, string>;
}

type AdminTab = "profiles" | "recommendations" | "requests";

function statusBadgeStyle(status: string): string {
  switch (status) {
    case "approved":
    case "matched":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "pending":
    case "open":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "paused":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "rejected":
    case "closed":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function AdminDashboard({
  userEmail,
  profiles,
  recommendations,
  serviceRequests,
  editTokens,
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

  const [expandedProfileId, setExpandedProfileId] = useState<string | null>(
    null,
  );
  const [editingProfile, setEditingProfile] = useState<ProfileRow | null>(null);
  const [copiedProfileId, setCopiedProfileId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [origin, setOrigin] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
    whatsappUrl?: string;
    whatsappLabel?: string;
  } | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  function buildApprovedNotifyWhatsAppUrl(profile: ProfileRow): string {
    const base =
      origin || (typeof window !== "undefined" ? window.location.origin : "");
    const firstName =
      profile.full_name.trim().split(/\s+/)[0] || profile.full_name;
    const liveUrl = `${base}/member/${profile.slug}`;
    const token = editTokens?.[profile.id];
    const editUrl = token ? `${base}/edit/${token}` : null;

    const lines = [
      `Hi ${firstName}, your Well of Life Business Directory listing is now live.`,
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

  async function handleCopyEditLink(profileId: string, token: string) {
    const url = `${window.location.origin}/edit/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedProfileId(profileId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedProfileId((prev) => (prev === profileId ? null : prev));
      }, 2500);
    } catch {
      setFeedback({
        type: "error",
        message: "Could not copy edit link to clipboard.",
      });
    }
  }

  const profileMap = useMemo(() => {
    const map = new Map<string, ProfileRow>();
    for (const p of profiles) map.set(p.id, p);
    return map;
  }, [profiles]);

  const counts = useMemo(() => {
    return {
      pendingProfiles: profiles.filter((p) => p.status === "pending").length,
      pendingRecs: recommendations.filter((r) => r.status === "pending").length,
      openRequests: serviceRequests.filter((r) => r.status === "open").length,
    };
  }, [profiles, recommendations, serviceRequests]);

  const filteredProfiles = useMemo(() => {
    if (profileFilter === "all") return profiles;
    return profiles.filter((p) => p.status === profileFilter);
  }, [profiles, profileFilter]);

  const filteredRecommendations = useMemo(() => {
    if (recFilter === "all") return recommendations;
    return recommendations.filter((r) => r.status === recFilter);
  }, [recommendations, recFilter]);

  const filteredRequests = useMemo(() => {
    if (reqFilter === "all") return serviceRequests;
    return serviceRequests.filter((r) => r.status === reqFilter);
  }, [serviceRequests, reqFilter]);

  async function handleProfileStatus(
    profile: ProfileRow,
    status: ProfileStatus,
    isVerified?: boolean,
  ) {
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

    const hasEditToken = Boolean(editTokens?.[profile.id]);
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
        ? `${profile.full_name} marked as Verified WOL.`
        : `Removed Verified WOL badge from ${profile.full_name}.`,
    });
    router.refresh();
  }

  async function handleRecStatus(
    rec: RecommendationRow,
    status: RecommendationStatus,
  ) {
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
      message: `Vouch marked as ${status}.`,
    });
    router.refresh();
  }

  async function handleRequestStatus(
    req: ServiceRequestRow,
    status: ServiceRequestStatus,
  ) {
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
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Directory Admin
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Signed in as <span className="font-medium">{userEmail}</span>
          </p>
        </div>

        <form action={signOutAdmin}>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
          >
            <LogOut className="h-4 w-4 text-slate-500" />
            <span>Sign Out</span>
          </button>
        </form>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            setActiveTab("profiles");
            setProfileFilter("pending");
          }}
          className="min-h-[44px] rounded-2xl border border-slate-200 bg-white p-5 text-left transition-transform duration-150 ease-[var(--ease-out)] hover:border-brand-primary active:scale-[0.97]"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Businesses
            </p>
            <span className="text-xs font-medium text-slate-500">Pending</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {counts.pendingProfiles}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("recommendations");
            setRecFilter("pending");
          }}
          className="min-h-[44px] rounded-2xl border border-slate-200 bg-white p-5 text-left transition-transform duration-150 ease-[var(--ease-out)] hover:border-brand-primary active:scale-[0.97]"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Vouches
            </p>
            <span className="text-xs font-medium text-slate-500">Pending</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {counts.pendingRecs}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("requests");
            setReqFilter("open");
          }}
          className="min-h-[44px] rounded-2xl border border-slate-200 bg-white p-5 text-left transition-transform duration-150 ease-[var(--ease-out)] hover:border-brand-primary active:scale-[0.97]"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Service Requests
            </p>
            <span className="text-xs font-medium text-slate-500">Open</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {counts.openRequests}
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
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <span className="font-medium">{feedback.message}</span>
          <div className="flex items-center gap-2">
            {feedback.whatsappUrl ? (
              <a
                href={feedback.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-3.5 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-whatsapp-hover active:scale-[0.97] sm:text-sm"
              >
                <MessageCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{feedback.whatsappLabel ?? "Send on WhatsApp"}</span>
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-current opacity-70 transition-transform duration-150 ease-[var(--ease-out)] hover:opacity-100 active:scale-[0.95]"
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
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"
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
              label: "Vouches",
              badge: counts.pendingRecs,
            },
            {
              id: "requests",
              label: "Service Requests",
              badge: counts.openRequests,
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
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                active
                  ? "bg-brand-primary text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-700"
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
                onClick={() => setProfileFilter(f.id)}
                className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-sm font-medium transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                  profileFilter === f.id
                    ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredProfiles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No businesses in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredProfiles.map((profile) => {
                const isExpanded = expandedProfileId === profile.id;
                const isBusy = busyId === profile.id;
                const verifyWaText = `Hi ${profile.full_name}, this is Well of Life Business Directory confirming your listing.`;
                return (
                  <div
                    key={profile.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold text-slate-900">
                            {profile.full_name}
                          </h2>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeStyle(profile.status)}`}
                          >
                            {profile.status}
                          </span>
                          {profile.is_verified ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-brand-primary/20 bg-brand-primary/10 px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                              <BadgeCheck className="h-3.5 w-3.5" />
                              <span>Verified WOL</span>
                            </span>
                          ) : profile.status === "approved" ? (
                            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                              Community
                            </span>
                          ) : null}
                          {profile.status === "pending" &&
                          profile.claims_church_member ? (
                            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-800">
                              Claims WOL Member
                            </span>
                          ) : null}
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 capitalize">
                            {profile.track}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-700">
                          {profile.headline} · {profile.category} ·{" "}
                          <span className="tabular-nums">
                            {profile.years_experience} yrs
                          </span>
                        </p>
                        <p className="text-xs text-slate-600">
                          Areas: {profile.service_areas.join(", ")}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
                          <span className="font-medium text-slate-700 tabular-nums">
                            {formatDisplayPhone(profile.phone_whatsapp)}
                          </span>
                          {profile.status === "approved" ? (
                            <Link
                              href={`/member/${profile.slug}`}
                              target="_blank"
                              className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-brand-primary hover:underline"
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
                              className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-slate-700 hover:underline"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>Uploaded CV</span>
                            </a>
                          ) : null}
                          {editTokens?.[profile.id] ? (
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyEditLink(
                                  profile.id,
                                  editTokens[profile.id],
                                )
                              }
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg font-semibold text-slate-600 transition-transform duration-150 ease-[var(--ease-out)] hover:text-slate-900 active:scale-[0.97]"
                            >
                              {copiedProfileId === profile.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                                  <span className="text-emerald-700">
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
                              className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-3.5 text-sm font-semibold text-white transition-transform duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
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
                                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-semibold text-white transition-transform duration-150 ease-[var(--ease-out)] hover:bg-emerald-800 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                              >
                                <Check className="h-4 w-4 shrink-0" />
                                <span>Approve (Community)</span>
                              </button>

                              <a
                                href={buildWhatsAppUrl(
                                  profile.phone_whatsapp,
                                  verifyWaText,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-700/30 bg-emerald-50 px-3 text-sm font-semibold text-[#15803D] transition-transform duration-150 ease-[var(--ease-out)] hover:bg-emerald-100 active:scale-[0.97]"
                              >
                                <MessageCircle className="h-4 w-4 shrink-0" />
                                <span>WhatsApp</span>
                              </a>
                            </div>
                          </>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleVerified(profile)}
                              disabled={isBusy}
                              className={`inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${
                                profile.is_verified
                                  ? "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                                  : "bg-brand-primary text-white hover:bg-brand-primary-hover"
                              }`}
                            >
                              <BadgeCheck className="h-4 w-4 shrink-0" />
                              <span>
                                {profile.is_verified
                                  ? "Remove Verified"
                                  : "Verify WOL"}
                              </span>
                            </button>

                            <a
                              href={buildApprovedNotifyWhatsAppUrl(profile)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-3 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-whatsapp-hover active:scale-[0.97] sm:text-sm"
                            >
                              <MessageCircle
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0"
                              />
                              <span>
                                {editTokens?.[profile.id]
                                  ? "Send Live + Edit Link"
                                  : "Send Live Link"}
                              </span>
                            </a>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingProfile(profile)}
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Pencil className="h-4 w-4" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleProfileStatus(profile, "paused")
                            }
                            disabled={isBusy || profile.status === "paused"}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Pause className="h-4 w-4" />
                            <span>Pause</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleProfileStatus(profile, "rejected")
                            }
                            disabled={isBusy || profile.status === "rejected"}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-red-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <X className="h-4 w-4" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Details */}
                    <div className="mt-3 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProfileId(isExpanded ? null : profile.id)
                        }
                        className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-slate-600 transition-transform duration-150 ease-[var(--ease-out)] hover:text-slate-900 active:scale-[0.97]"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-4 w-4" />
                            <span>Hide details</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-4 w-4" />
                            <span>Preview bio, past work & photos</span>
                          </>
                        )}
                      </button>

                      {isExpanded ? (
                        <div className="mt-3 space-y-3 text-sm text-slate-700">
                          {profile.bio ? (
                            <p className="whitespace-pre-line">{profile.bio}</p>
                          ) : null}
                          {profile.past_jobs.length > 0 ? (
                            <div className="space-y-1.5">
                              <p className="text-xs font-semibold text-slate-500 uppercase">
                                Past Work
                              </p>
                              {profile.past_jobs.map((job, idx) => (
                                <div key={idx} className="rounded-lg bg-slate-50 p-2.5">
                                  <p className="font-semibold text-slate-900">
                                    {job.title}
                                  </p>
                                  <p className="text-xs text-slate-600">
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
                                  className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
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

      {/* TAB 2: VOUCHES */}
      {activeTab === "recommendations" ? (
        <div className="space-y-4">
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
                onClick={() => setRecFilter(f.id)}
                className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-sm font-medium transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                  recFilter === f.id
                    ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredRecommendations.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No vouches in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRecommendations.map((rec) => {
                const target = profileMap.get(rec.profile_id);
                const isBusy = busyId === rec.id;
                return (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {rec.recommender_name}
                        </span>
                        <span className="text-xs text-slate-500">
                          vouched for
                        </span>
                        <span className="text-sm font-bold text-brand-primary">
                          {target?.full_name ?? "Member"}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeStyle(rec.status)}`}
                        >
                          {rec.status}
                        </span>
                      </div>

                      {rec.note ? (
                        <p className="text-sm text-slate-700">
                          &ldquo;{rec.note}&rdquo;
                        </p>
                      ) : null}

                      <p className="text-xs font-medium text-slate-600">
                        Verification phone:{" "}
                        <strong className="text-slate-900 tabular-nums">
                          {formatDisplayPhone(rec.recommender_phone)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex w-full flex-col gap-2 lg:w-64 lg:shrink-0">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleRecStatus(rec, "approved")}
                          disabled={isBusy || rec.status === "approved"}
                          className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-sm font-semibold text-white transition-transform duration-150 ease-[var(--ease-out)] hover:bg-emerald-800 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Check className="h-4 w-4" />
                          <span>Approve</span>
                        </button>

                        <a
                          href={buildWhatsAppUrl(rec.recommender_phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-700/30 bg-emerald-50 px-3.5 text-sm font-semibold text-[#15803D] transition-transform duration-150 ease-[var(--ease-out)] hover:bg-emerald-100 active:scale-[0.97]"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>WhatsApp</span>
                        </a>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={buildTelUrl(rec.recommender_phone)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
                        >
                          <Phone className="h-4 w-4" />
                          <span>Call</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => handleRecStatus(rec, "rejected")}
                          disabled={isBusy || rec.status === "rejected"}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-red-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <X className="h-4 w-4" />
                          <span>Reject</span>
                        </button>
                      </div>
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
                onClick={() => setReqFilter(f.id)}
                className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-sm font-medium transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                  reqFilter === f.id
                    ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredRequests.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              No service requests in this view.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((req) => {
                const isBusy = busyId === req.id;
                const waText = `Hi ${req.requester_name}, this is Well of Life Business Directory regarding your service request in ${req.location}.`;
                return (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-start"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-slate-900">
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
                              ? "border-slate-300 bg-slate-100 text-slate-700"
                              : "border-sky-200 bg-sky-50 text-sky-800"
                          }`}
                        >
                          {req.is_public === false ? "Private" : "Public"}
                        </span>
                        <span className="text-xs text-slate-500 tabular-nums">
                          {new Date(req.created_at).toLocaleDateString("en-NG", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-slate-800">
                        {req.need_description}
                      </p>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>
                          Location: <strong>{req.location}</strong>
                        </span>
                        {req.budget_or_urgency ? (
                          <span>
                            Budget / Urgency:{" "}
                            <strong>{req.budget_or_urgency}</strong>
                          </span>
                        ) : null}
                        <span>
                          WhatsApp:{" "}
                          <strong className="tabular-nums">
                            {formatDisplayPhone(req.requester_whatsapp)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex w-full flex-col gap-2 lg:w-64 lg:shrink-0">
                      <a
                        href={buildWhatsAppUrl(req.requester_whatsapp, waText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-sm font-semibold text-white transition-transform duration-150 ease-[var(--ease-out)] hover:bg-[#166534] active:scale-[0.97]"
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
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:opacity-50"
                          >
                            <Check className="h-4 w-4 text-emerald-700" />
                            <span>Mark Matched</span>
                          </button>
                        ) : null}

                        {req.status !== "closed" ? (
                          <button
                            type="button"
                            onClick={() => handleRequestStatus(req, "closed")}
                            disabled={isBusy}
                            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:opacity-50 ${
                              req.status === "matched" ? "col-span-2" : ""
                            }`}
                          >
                            <X className="h-4 w-4" />
                            <span>Close</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRequestStatus(req, "open")}
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:opacity-50"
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
    </div>
  );
}
