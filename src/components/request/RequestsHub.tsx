"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, MapPin, MessageCircle, Plus } from "lucide-react";
import type { PublicServiceRequestRow } from "@/types/database";
import { PostNeedForm } from "@/components/request/PostNeedForm";
import {
  PitchRequestModal,
  type ApprovedBusinessOption,
} from "@/components/request/PitchRequestModal";

interface RequestsHubProps {
  requests: PublicServiceRequestRow[];
  approvedBusinesses: ApprovedBusinessOption[];
  initialTab: "open" | "post";
}

function formatRelativeTime(iso: string, now: number | null): string {
  if (now === null) {
    return new Date(iso).toLocaleDateString("en-NG", {
      month: "short",
      day: "numeric",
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
  if (/^(mr|mrs|ms|dr|brother|sister|pastor|deacon|deaconess)\.?$/i.test(parts[0])) {
    return `${parts[0]} ${parts[1]}`;
  }
  return parts[0];
}

function getRequesterInitial(fullName: string): string {
  const first = getFirstName(fullName);
  const parts = first.trim().split(/\s+/).filter(Boolean);
  const target = parts.length > 1 ? parts[1] : parts[0];
  return (target?.[0] ?? "M").toUpperCase();
}

export function RequestsHub({
  requests,
  approvedBusinesses,
  initialTab,
}: RequestsHubProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"open" | "post">(initialTab);
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [pitchTarget, setPitchTarget] =
    useState<PublicServiceRequestRow | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  const locationOptions = useMemo(() => {
    const counts = new Map<string, { key: string; label: string; count: number }>();
    for (const req of requests) {
      const trimmed = req.location.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { key, label: trimmed, count: 1 });
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [requests]);

  const effectiveLocation =
    selectedLocation === "all" ||
    locationOptions.some((opt) => opt.key === selectedLocation)
      ? selectedLocation
      : "all";

  const filteredRequests = useMemo(() => {
    if (effectiveLocation === "all") return requests;
    return requests.filter(
      (req) => req.location.trim().toLowerCase() === effectiveLocation,
    );
  }, [requests, effectiveLocation]);

  return (
    <div className="space-y-6">
      {/* Segmented Control */}
      <div
        role="tablist"
        aria-label="Service requests views"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border-hairline bg-bg-subtle p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "open"}
          onClick={() => setActiveTab("open")}
          className={`inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] sm:px-3 sm:text-sm ${
            activeTab === "open"
              ? "bg-bg-surface text-brand-navy shadow-[var(--surface-shadow)]"
              : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
          }`}
        >
          <span className="truncate">Open Requests</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
              activeTab === "open"
                ? "bg-bg-subtle text-brand-navy"
                : "bg-bg-surface/80 text-ink-muted"
            }`}
          >
            {requests.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "post"}
          onClick={() => setActiveTab("post")}
          className={`inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] sm:px-3 sm:text-sm ${
            activeTab === "post"
              ? "bg-bg-surface text-brand-navy shadow-[var(--surface-shadow)]"
              : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Post a Request</span>
        </button>
      </div>

      {/* OPEN REQUESTS FEED */}
      {activeTab === "open" ? (
        <div className="space-y-4">
          {requests.length > 1 && locationOptions.length > 1 ? (
            <div
              role="group"
              aria-label="Filter open requests by area"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                aria-pressed={effectiveLocation === "all"}
                onClick={() => setSelectedLocation("all")}
                className={`inline-flex min-h-[38px] max-w-full truncate items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                  effectiveLocation === "all"
                    ? "border-brand-navy bg-brand-navy text-white"
                    : "border-border-hairline bg-bg-surface text-ink-primary [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                }`}
              >
                <span>All areas</span>
                <span
                  className={`tabular-nums ${
                    effectiveLocation === "all"
                      ? "text-white/80"
                      : "text-ink-muted"
                  }`}
                >
                  {requests.length}
                </span>
              </button>

              {locationOptions.map((loc) => {
                const active = effectiveLocation === loc.key;
                return (
                  <button
                    key={loc.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedLocation(loc.key)}
                    className={`inline-flex min-h-[38px] max-w-full truncate items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                      active
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "border-border-hairline bg-bg-surface text-ink-primary [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                    }`}
                  >
                    <span className="min-w-0 truncate">{loc.label}</span>
                    <span
                      className={`tabular-nums ${
                        active ? "text-white/80" : "text-ink-muted"
                      }`}
                    >
                      {loc.count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {requests.length === 0 ? (
            <div className="liquid-glass-card rounded-2xl p-8 text-center">
              <h2 className="text-lg font-semibold text-brand-navy">
                No open requests right now
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                Looking for a plumber, caterer, designer, or any other help?
                Post what you need and listed KingdomLink businesses can pitch
                you on WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("post")}
                className="liquid-cta-sheen mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Post a Request</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3.5 sm:grid-cols-2 sm:gap-4">
              {filteredRequests.map((req) => {
                const displayName = getFirstName(req.requester_name);
                return (
                  <article
                    key={req.id}
                    className="liquid-glass-card flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-5 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/25 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--surface-shadow-hover)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-navy/15 bg-brand-primary-soft text-xs font-bold text-brand-navy"
                          >
                            {getRequesterInitial(req.requester_name)}
                          </span>
                          <span className="truncate text-xs font-semibold text-brand-navy">
                            Posted by {displayName}
                          </span>
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-hairline bg-bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-muted tabular-nums">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>{formatRelativeTime(req.created_at, now)}</span>
                        </span>
                      </div>

                      <p className="mt-3.5 text-pretty text-[15px] leading-relaxed font-medium text-ink-primary break-words [overflow-wrap:anywhere]">
                        {req.need_description}
                      </p>

                      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="inline-flex max-w-full items-center gap-1 rounded-lg bg-bg-subtle px-2.5 py-1 font-medium text-brand-navy break-words">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0 text-brand-navy/70"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 break-words">{req.location}</span>
                        </span>
                        {req.budget_or_urgency ? (
                          <span className="max-w-full rounded-lg border border-brand-gold-border bg-brand-gold-soft px-2.5 py-1 font-semibold text-brand-gold-text break-words">
                            {req.budget_or_urgency}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 border-t border-border-hairline pt-3.5">
                      <button
                        type="button"
                        onClick={() => setPitchTarget(req)}
                        className="liquid-cta-sheen inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97]"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Pitch for this job</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <PostNeedForm
          onSuccess={() => {
            router.refresh();
          }}
          onViewBoard={() => {
            setActiveTab("open");
            router.refresh();
          }}
        />
      )}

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
