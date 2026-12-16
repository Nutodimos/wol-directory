"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import type { ProfileRow } from "@/types/database";
import { BUSINESS_CATEGORIES } from "@/lib/constants";
import { formatDisplayPhone } from "@/lib/phone";
import { quickEditProfile } from "@/app/admin/actions";
import { SearchableSelect } from "@/components/ui/SearchableSelect";

interface QuickEditProfileModalProps {
  profile: ProfileRow;
  onClose: () => void;
  onSaved: () => void;
}

export function QuickEditProfileModal({
  profile,
  onClose,
  onSaved,
}: QuickEditProfileModalProps) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [headline, setHeadline] = useState(profile.headline);
  const [category, setCategory] = useState(profile.category);
  const [phoneWhatsapp, setPhoneWhatsapp] = useState(
    formatDisplayPhone(profile.phone_whatsapp),
  );
  const [yearsExperience, setYearsExperience] = useState(
    String(profile.years_experience),
  );
  const [areasInput, setAreasInput] = useState(
    profile.service_areas.join(", "),
  );
  const [email, setEmail] = useState(profile.email ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolio_url ?? "");
  const [skillsInput, setSkillsInput] = useState(
    (profile.skills ?? []).join(", "),
  );
  const [education, setEducation] = useState(profile.education ?? "");
  const [bio, setBio] = useState(profile.bio);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const resolvedCategory = category.trim();

    if (resolvedCategory.length < 2) {
      setError("Select a category or enter a custom category.");
      return;
    }

    const parsedAreas = areasInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    const res = await quickEditProfile({
      id: profile.id,
      full_name: fullName,
      headline,
      category: resolvedCategory,
      phone_whatsapp: phoneWhatsapp,
      years_experience: Number(yearsExperience || 0),
      service_areas: parsedAreas,
      bio,
      email,
      portfolio_url: portfolioUrl,
      skills: parsedSkills,
      education,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onSaved();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-edit-title"
      onClick={() => !saving && onClose()}
      className="backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-ink-primary/35 backdrop-blur-[3px] sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sheet-enter sm:modal-enter liquid-glass-sheet max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border-b-0 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:rounded-2xl sm:border sm:pb-6"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink-primary/15 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <h2
            id="quick-edit-title"
            className="text-lg font-bold text-slate-900"
          >
            Quick Edit Business
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 transition-transform duration-150 ease-out hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-brand-primary focus:outline-none sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-brand-primary focus:outline-none sm:text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="quick-edit-category"
                className="block text-xs font-semibold text-slate-700"
              >
                Category
              </label>
              <SearchableSelect
                id="quick-edit-category"
                value={category}
                onChange={setCategory}
                options={BUSINESS_CATEGORIES.map((c) => ({
                  value: c,
                  label: c,
                }))}
                allowCustom={true}
                placeholder="Choose or type category"
                searchPlaceholder="Search or type category..."
                title="Choose Category"
                customPrompt="Type a custom category"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="quick-edit-years"
                className="block text-xs font-semibold text-slate-700"
              >
                Years of Experience
              </label>
              <input
                id="quick-edit-years"
                type="number"
                min={0}
                max={60}
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 tabular-nums focus:border-brand-primary focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              WhatsApp Number
            </label>
            <input
              type="tel"
              value={phoneWhatsapp}
              onChange={(e) => setPhoneWhatsapp(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-brand-primary focus:outline-none sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="quick-edit-areas"
              className="block text-xs font-semibold text-slate-700"
            >
              Service Areas (comma-separated)
            </label>
            <input
              id="quick-edit-areas"
              type="text"
              value={areasInput}
              onChange={(e) => setAreasInput(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-brand-primary focus:outline-none sm:text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="quick-edit-email"
                className="block text-xs font-semibold text-slate-700"
              >
                Email (optional)
              </label>
              <input
                id="quick-edit-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. name@example.com"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="quick-edit-portfolio"
                className="block text-xs font-semibold text-slate-700"
              >
                Portfolio / Link (optional)
              </label>
              <input
                id="quick-edit-portfolio"
                type="text"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="e.g. github.com/name"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="quick-edit-skills"
              className="block text-xs font-semibold text-slate-700"
            >
              Skills &amp; Tools (comma-separated)
            </label>
            <input
              id="quick-edit-skills"
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="e.g. React, TypeScript, Figma"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="quick-edit-education"
              className="block text-xs font-semibold text-slate-700"
            >
              Education &amp; Certifications (optional)
            </label>
            <input
              id="quick-edit-education"
              type="text"
              maxLength={300}
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              placeholder="e.g. B.Sc. Computer Science, UNILAG"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="quick-edit-bio"
              className="block text-xs font-semibold text-slate-700"
            >
              Bio / Summary
            </label>
            <textarea
              id="quick-edit-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-base text-slate-900 focus:border-brand-primary focus:outline-none sm:text-sm"
            />
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-out hover:bg-slate-50 active:scale-[0.97]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="liquid-cta-sheen inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-transform duration-150 ease-out hover:bg-brand-primary-hover active:scale-[0.97] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
