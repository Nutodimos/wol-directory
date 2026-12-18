"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import type { AdminUserRow } from "@/types/database";
import {
  generateAdminResetLink,
  inviteAdminUser,
  removeAdminUser,
  updateAdminRole,
} from "@/app/admin/actions";

interface TeamManagementTabProps {
  currentUserId: string;
  isSuperAdmin: boolean;
  admins: AdminUserRow[];
  teamManagementEnabled: boolean;
  onFeedback: (feedback: { type: "success" | "error"; message: string }) => void;
  onTeamChanged: () => void;
}

interface SetupLinkState {
  email: string;
  setupLink: string;
  emailSent: boolean;
}

export function TeamManagementTab({
  currentUserId,
  isSuperAdmin,
  admins,
  teamManagementEnabled,
  onFeedback,
  onTeamChanged,
}: TeamManagementTabProps) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [setupLinkInfo, setSetupLinkInfo] = useState<SetupLinkState | null>(
    null,
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const [busyAction, setBusyAction] = useState<{
    userId: string;
    type: "reset" | "role" | "remove";
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    userId: string;
    type: "role" | "remove";
  } | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  function resetCopyTimer() {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopiedLink(false);
  }

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    const email = inviteEmail.trim();
    if (!email) {
      onFeedback({ type: "error", message: "Enter an email address." });
      return;
    }

    setConfirmAction(null);
    setInviting(true);
    const res = await inviteAdminUser({ email });
    setInviting(false);

    if (!res.ok) {
      onFeedback({ type: "error", message: res.error });
      return;
    }

    setInviteEmail("");
    onTeamChanged();

    if (res.setupLink) {
      resetCopyTimer();
      setSetupLinkInfo({
        email: res.email,
        setupLink: res.setupLink,
        emailSent: res.emailSent,
      });
    } else {
      onFeedback({
        type: "success",
        message: `Invitation sent to ${res.email}.`,
      });
    }
  }

  async function handleGenerateResetLink(admin: AdminUserRow) {
    setConfirmAction(null);
    setBusyAction({ userId: admin.user_id, type: "reset" });
    const res = await generateAdminResetLink({ email: admin.email });
    setBusyAction(null);

    if (!res.ok) {
      onFeedback({ type: "error", message: res.error });
      return;
    }

    resetCopyTimer();
    setSetupLinkInfo({
      email: admin.email,
      setupLink: res.setupLink,
      emailSent: res.emailSent,
    });
  }

  async function handleUpdateRole(
    admin: AdminUserRow,
    nextRole: "super_admin" | "admin",
  ) {
    setBusyAction({ userId: admin.user_id, type: "role" });
    const res = await updateAdminRole({
      userId: admin.user_id,
      role: nextRole,
    });
    setBusyAction(null);
    setConfirmAction(null);

    if (!res.ok) {
      onFeedback({ type: "error", message: res.error });
      return;
    }

    onFeedback({
      type: "success",
      message:
        nextRole === "super_admin"
          ? `${admin.email} is now a Super Admin.`
          : `${admin.email} is now an Admin.`,
    });
    onTeamChanged();
  }

  async function handleRemoveAdmin(admin: AdminUserRow) {
    setBusyAction({ userId: admin.user_id, type: "remove" });
    const res = await removeAdminUser({ userId: admin.user_id });
    setBusyAction(null);
    setConfirmAction(null);

    if (!res.ok) {
      onFeedback({ type: "error", message: res.error });
      return;
    }

    if (setupLinkInfo?.email === admin.email) {
      setSetupLinkInfo(null);
    }

    onFeedback({
      type: "success",
      message: `Removed ${admin.email} from admins.`,
    });
    onTeamChanged();
  }

  async function handleCopySetupLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedLink(false);
      }, 2500);
    } catch {
      onFeedback({
        type: "error",
        message: "Could not copy setup link to clipboard.",
      });
    }
  }

  const sortedAdmins = [...admins].sort((a, b) => {
    const aRank = a.role === "super_admin" ? 0 : 1;
    const bRank = b.role === "super_admin" ? 0 : 1;
    return aRank - bRank;
  });

  const whatsappShareUrl = setupLinkInfo
    ? `https://wa.me/?text=${encodeURIComponent(
        `Hi! Here is your one-time KingdomLink admin setup link for ${setupLinkInfo.email}. Open it to set your password and sign in:\n${setupLinkInfo.setupLink}`,
      )}`
    : "";

  return (
    <div className="space-y-4">
      {/* Top Card: Add an admin */}
      <div className="liquid-glass-card rounded-2xl p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">Add an admin</h2>

        {!isSuperAdmin ? (
          <p className="mt-2 text-sm text-slate-600">
            Only a Super Admin can invite, promote, or remove admins.
          </p>
        ) : teamManagementEnabled ? (
          <>
            <form
              onSubmit={handleInviteSubmit}
              className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <label htmlFor="invite-admin-email" className="sr-only">
                Admin email address
              </label>
              <input
                id="invite-admin-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="exec@example.com"
                disabled={inviting}
                className="min-h-[44px] w-full min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={inviting}
                className="liquid-cta-sheen inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {inviting ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{inviting ? "Inviting..." : "Invite Admin"}</span>
              </button>
            </form>
            <p className="mt-2.5 text-xs text-slate-600">
              New teammates are added as Admins and can review listings,
              ratings, and requests.
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-slate-600">
            In-app admin invitations are not enabled yet. Contact your technical
            lead to turn on team management.
          </p>
        )}

        {isSuperAdmin && setupLinkInfo ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-bold text-emerald-900">
                  One-time setup link ready
                </p>
                <p className="text-xs text-emerald-800">
                  For <span className="font-semibold">{setupLinkInfo.email}</span>
                  {" · "}
                  {setupLinkInfo.emailSent
                    ? "Setup email sent."
                    : "Email not sent automatically — share this link directly."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSetupLinkInfo(null)}
                aria-label="Dismiss setup link"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-emerald-800/70 transition-[transform,opacity] duration-150 ease-[var(--ease-out)] hover:opacity-100 active:scale-[0.97]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2.5 truncate rounded-lg border border-emerald-200/80 bg-white px-3 py-2 text-xs text-slate-700 select-all">
              {setupLinkInfo.setupLink}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopySetupLink(setupLinkInfo.setupLink)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 text-sm font-semibold text-emerald-900 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-emerald-100/60 active:scale-[0.97]"
              >
                {copiedLink ? (
                  <>
                    <Check
                      className="h-4 w-4 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>Copied setup link</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy setup link</span>
                  </>
                )}
              </button>

              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-cta-sheen inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-4 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-whatsapp-hover active:scale-[0.97]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </div>
        ) : null}
      </div>

      {/* Bottom Card: Current admins */}
      <div className="liquid-glass-card rounded-2xl p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">
          Current admins{" "}
          <span className="tabular-nums">({admins.length})</span>
        </h2>

        {sortedAdmins.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">No admins listed.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200/80">
            {sortedAdmins.map((admin) => {
              const isSelf = admin.user_id === currentUserId;
              const isRowSuperAdmin = admin.role === "super_admin";
              const isOnlyAdmin = admins.length <= 1;
              const isBusy = busyAction?.userId === admin.user_id;
              const isResetting = isBusy && busyAction?.type === "reset";
              const isUpdatingRole = isBusy && busyAction?.type === "role";
              const isRemoving = isBusy && busyAction?.type === "remove";
              const isConfirmingRole =
                confirmAction?.userId === admin.user_id &&
                confirmAction.type === "role";
              const isConfirmingRemove =
                confirmAction?.userId === admin.user_id &&
                confirmAction.type === "remove";
              const nextRole = isRowSuperAdmin ? "admin" : "super_admin";
              const addedDate = new Date(admin.created_at).toLocaleDateString(
                "en-NG",
                {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                },
              );

              return (
                <div
                  key={admin.user_id}
                  className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {admin.email}
                      </span>
                      {isRowSuperAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                          <ShieldCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Super Admin</span>
                        </span>
                      ) : (
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          Admin
                        </span>
                      )}
                      {isSelf ? (
                        <span className="rounded-full border border-brand-primary/20 bg-brand-primary/10 px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                          You
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Added {addedDate}
                    </p>
                  </div>

                  {isSuperAdmin && teamManagementEnabled ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleGenerateResetLink(admin)}
                        disabled={isBusy}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {isResetting ? (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <KeyRound className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>Reset link</span>
                      </button>

                      {isConfirmingRole ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateRole(admin, nextRole)
                            }
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-3.5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {isUpdatingRole ? (
                              <Loader2
                                className="h-4 w-4 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <ShieldCheck
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {isRowSuperAdmin
                                ? "Confirm demote"
                                : "Confirm Super Admin"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction(null)}
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:opacity-45"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              userId: admin.user_id,
                              type: "role",
                            })
                          }
                          disabled={isBusy || isSelf}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <ShieldCheck
                            className="h-4 w-4 text-slate-500"
                            aria-hidden="true"
                          />
                          <span>
                            {isRowSuperAdmin
                              ? "Make Admin"
                              : "Make Super Admin"}
                          </span>
                        </button>
                      )}

                      {isConfirmingRemove ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleRemoveAdmin(admin)}
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-red-700 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {isRemoving ? (
                              <Loader2
                                className="h-4 w-4 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span>Confirm remove</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction(null)}
                            disabled={isBusy}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:opacity-45"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              userId: admin.user_id,
                              type: "remove",
                            })
                          }
                          disabled={
                            isBusy || isSelf || isOnlyAdmin || isRowSuperAdmin
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 text-sm font-semibold text-red-700 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-red-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
