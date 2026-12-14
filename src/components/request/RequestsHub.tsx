"use client";

import { useEffect, useState } from "react";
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

export function RequestsHub({
  requests,
  approvedBusinesses,
  initialTab,
}: RequestsHubProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"open" | "post">(initialTab);
  const [pitchTarget, setPitchTarget] =
    useState<PublicServiceRequestRow | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  return (
    <div className="space-y-6">
      {/* Segmented Control */}
      <div
        role="tablist"
        aria-label="Service requests views"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "open"}
          onClick={() => setActiveTab("open")}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
            activeTab === "open"
              ? "bg-white text-brand-primary shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <span>Open Requests</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700 tabular-nums">
            {requests.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "post"}
          onClick={() => setActiveTab("post")}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
            activeTab === "post"
              ? "bg-white text-brand-primary shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Post a Request</span>
        </button>
      </div>

      {/* OPEN REQUESTS FEED */}
      {activeTab === "open" ? (
        <div className="space-y-4">
          {requests.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <h2 className="text-lg font-semibold text-slate-900">
                No open requests right now
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Looking for a plumber, caterer, designer, or any other help?
                Post what you need and listed KingdomLink businesses can pitch
                you on WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("post")}
                className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Post a Request</span>
              </button>
            </div>
          ) : (
            requests.map((req) => (
              <article
                key={req.id}
                className="rounded-2xl bg-white p-5 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    Posted by {getFirstName(req.requester_name)}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{formatRelativeTime(req.created_at, now)}</span>
                  </span>
                </div>

                <p className="mt-2.5 text-base leading-relaxed font-medium text-slate-900">
                  {req.need_description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                    <MapPin
                      className="h-3.5 w-3.5 text-slate-500"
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

                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setPitchTarget(req)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-brand-primary bg-white px-4 text-sm font-semibold text-brand-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Pitch for this job</span>
                  </button>
                </div>
              </article>
            ))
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
