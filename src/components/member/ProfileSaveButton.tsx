"use client";

import { Bookmark } from "lucide-react";
import { useShortlist } from "@/lib/shortlist";

interface ProfileSaveButtonProps {
  profileId: string;
  fullName: string;
}

export function ProfileSaveButton({
  profileId,
  fullName,
}: ProfileSaveButtonProps) {
  const { isSaved, toggleSaved } = useShortlist();
  const saved = isSaved(profileId);

  return (
    <button
      type="button"
      onClick={() => toggleSaved(profileId)}
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${fullName} from shortlist`
          : `Save ${fullName} to shortlist`
      }
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] sm:px-3.5 ${
        saved
          ? "border-brand-gold-border bg-brand-gold-soft text-brand-gold-text [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-gold/60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-gold-soft/80"
          : "border-border-hairline bg-bg-surface text-ink-primary [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
      }`}
    >
      <Bookmark
        className={`h-4 w-4 shrink-0 transition-[color,fill] duration-150 ease-[var(--ease-out)] ${
          saved
            ? "fill-brand-gold text-brand-gold-text"
            : "text-ink-muted"
        }`}
        aria-hidden="true"
      />
      <span>{saved ? "Saved" : "Save"}</span>
    </button>
  );
}
