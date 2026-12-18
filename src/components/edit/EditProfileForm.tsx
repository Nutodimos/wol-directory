"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { ProfileRow, ProfileStatus } from "@/types/database";
import { AVAILABILITY_OPTIONS, BUSINESS_CATEGORIES } from "@/lib/constants";
import { formatDisplayPhone, normalizeNigerianWhatsApp } from "@/lib/phone";
import { uploadImageAsset } from "@/lib/uploads";
import { profileSubmissionSchema } from "@/lib/validation/profile";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { ServiceAreasPicker } from "@/components/join/ServiceAreasPicker";

interface EditProfileFormProps {
  token: string;
  profile: ProfileRow;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getStatusDisplay(status: ProfileStatus): {
  label: string;
  badgeClass: string;
  note: string;
} {
  switch (status) {
    case "approved":
      return {
        label: "Live in directory",
        badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
        note: "Your listing is visible to KingdomLink members and visitors.",
      };
    case "paused":
      return {
        label: "Paused",
        badgeClass: "border-slate-300 bg-slate-100 text-slate-700",
        note: "Your listing is hidden from public search until you resume it.",
      };
    case "rejected":
      return {
        label: "Not approved",
        badgeClass: "border-red-200 bg-red-50 text-red-700",
        note: "You can update your details below and contact the KingdomLink team.",
      };
    case "pending":
    default:
      return {
        label: "Pending review",
        badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
        note: "The KingdomLink team is reviewing your listing.",
      };
  }
}

export function EditProfileForm({ token, profile }: EditProfileFormProps) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const workPhotosInputRef = useRef<HTMLInputElement | null>(null);

  const [status, setStatus] = useState<ProfileStatus>(profile.status);
  const [slug, setSlug] = useState(profile.slug);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    profile.avatar_url ?? null,
  );
  const [fullName, setFullName] = useState(profile.full_name);
  const [phoneWhatsapp, setPhoneWhatsapp] = useState(
    formatDisplayPhone(profile.phone_whatsapp),
  );
  const [category, setCategory] = useState(profile.category);
  const [headline, setHeadline] = useState(profile.headline);
  const [yearsExperience, setYearsExperience] = useState(
    String(profile.years_experience ?? 0),
  );
  const [serviceAreas, setServiceAreas] = useState<string[]>(
    profile.service_areas ?? [],
  );
  const [bio, setBio] = useState(profile.bio ?? "");
  const [availability, setAvailability] = useState<string[]>(
    profile.availability ?? [],
  );
  const [skills, setSkills] = useState<string[]>(profile.skills ?? []);
  const [skillInput, setSkillInput] = useState("");
  const [education, setEducation] = useState(profile.education ?? "");
  const [email, setEmail] = useState(profile.email ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolio_url ?? "");
  const [workPhotos, setWorkPhotos] = useState<string[]>(
    profile.work_photos ?? [],
  );

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingPause, setIsTogglingPause] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const categoryOptions = useMemo(
    () => BUSINESS_CATEGORIES.map((c) => ({ value: c, label: c })),
    [],
  );

  const statusInfo = getStatusDisplay(status);
  const isBusy =
    isSaving || isTogglingPause || isUploadingAvatar || isUploadingPhotos;

  function clearFieldError(field: string) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleAvatarSelect(file: File | undefined) {
    if (!file) return;
    clearFieldError("avatar_url");
    setSubmitError(null);
    setSuccessMessage(null);
    setIsUploadingAvatar(true);

    try {
      const url = await uploadImageAsset(file, "avatars");
      setAvatarUrl(url);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        avatar_url:
          err instanceof Error
            ? err.message
            : "Could not upload photo. Please try again.",
      }));
    } finally {
      setIsUploadingAvatar(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = "";
      }
    }
  }

  async function handleAddWorkPhotos(files: FileList | null) {
    if (!files || files.length === 0) return;
    const remaining = 3 - workPhotos.length;
    if (remaining <= 0) return;

    clearFieldError("work_photos");
    setSubmitError(null);
    setSuccessMessage(null);
    setIsUploadingPhotos(true);

    const selectedFiles = Array.from(files).slice(0, remaining);
    const uploaded: string[] = [];

    try {
      for (const file of selectedFiles) {
        const url = await uploadImageAsset(file, "work-photos");
        uploaded.push(url);
      }
      if (uploaded.length > 0) {
        setWorkPhotos((prev) => [...prev, ...uploaded].slice(0, 3));
      }
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        work_photos:
          err instanceof Error
            ? err.message
            : "Could not upload work photo. Please try again.",
      }));
      if (uploaded.length > 0) {
        setWorkPhotos((prev) => [...prev, ...uploaded].slice(0, 3));
      }
    } finally {
      setIsUploadingPhotos(false);
      if (workPhotosInputRef.current) {
        workPhotosInputRef.current.value = "";
      }
    }
  }

  function removeWorkPhoto(index: number) {
    setWorkPhotos((prev) => prev.filter((_, idx) => idx !== index));
    clearFieldError("work_photos");
  }

  function toggleAvailability(option: string) {
    setAvailability((prev) =>
      prev.includes(option)
        ? prev.filter((item) => item !== option)
        : prev.length < 6
          ? [...prev, option]
          : prev,
    );
  }

  function addSkillsFromRaw(raw: string) {
    const parts = raw
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length >= 1);
    if (parts.length === 0) return;

    setSkills((prev) => {
      const next = [...prev];
      for (const part of parts) {
        const clean = part.slice(0, 40);
        if (
          clean &&
          !next.some((item) => item.toLowerCase() === clean.toLowerCase()) &&
          next.length < 15
        ) {
          next.push(clean);
        }
      }
      return next;
    });
    setSkillInput("");
  }

  function handleSkillInputChange(value: string) {
    if (value.includes(",")) {
      const segments = value.split(",");
      const remainder = segments.pop() ?? "";
      addSkillsFromRaw(segments.join(","));
      setSkillInput(remainder);
      return;
    }
    setSkillInput(value);
  }

  function removeSkill(skillToRemove: string) {
    setSkills((prev) => prev.filter((item) => item !== skillToRemove));
  }

  async function submitEdit(pauseAction: "pause" | "unpause" | null) {
    setSubmitError(null);
    setSuccessMessage(null);

    const pendingSkill = skillInput.trim();
    const submittedSkills =
      pendingSkill &&
      !skills.some((item) => item.toLowerCase() === pendingSkill.toLowerCase()) &&
      skills.length < 15
        ? [...skills, pendingSkill.slice(0, 40)]
        : skills;

    if (pendingSkill) {
      setSkills(submittedSkills);
      setSkillInput("");
    }

    const parsedYears = Number(yearsExperience);
    const localErrors: Record<string, string> = {};

    if (fullName.trim().length < 2) {
      localErrors.full_name = "Enter your name or business name.";
    }
    const phoneDigits = normalizeNigerianWhatsApp(phoneWhatsapp);
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      localErrors.phone_whatsapp =
        "Enter a valid Nigerian WhatsApp number (e.g. 0803 123 4567).";
    }
    if (category.trim().length < 2) {
      localErrors.category = "Choose or enter a category.";
    }
    if (headline.trim().length < 3) {
      localErrors.headline = "Tell people what you do (at least 3 characters).";
    }
    if (
      yearsExperience.trim() === "" ||
      Number.isNaN(parsedYears) ||
      !Number.isInteger(parsedYears) ||
      parsedYears < 0 ||
      parsedYears > 60
    ) {
      localErrors.years_experience = "Enter a whole number between 0 and 60.";
    }
    if (serviceAreas.length === 0) {
      localErrors.service_areas = "Select at least one location or Remote.";
    }
    if (bio.trim().length < 10) {
      localErrors.bio =
        "Write a short summary of your work or skills (at least 10 characters).";
    }

    const payload = {
      track: profile.track,
      full_name: fullName.trim(),
      phone_whatsapp: phoneWhatsapp.trim(),
      category: category.trim(),
      headline: headline.trim(),
      years_experience: Number.isNaN(parsedYears) ? 0 : parsedYears,
      service_areas: serviceAreas,
      bio: bio.trim(),
      past_jobs: profile.past_jobs ?? [],
      avatar_url: avatarUrl,
      work_photos: workPhotos,
      cv_url: profile.cv_url ?? null,
      email: email.trim(),
      portfolio_url: portfolioUrl.trim(),
      skills: submittedSkills,
      education: education.trim(),
      availability,
      claims_church_member: profile.claims_church_member,
      website: "",
    };

    const validation = profileSubmissionSchema.safeParse(payload);
    if (!validation.success) {
      for (const issue of validation.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !localErrors[key]) {
          localErrors[key] = issue.message;
        }
      }
    }

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      setSubmitError("Please review the highlighted fields before saving.");
      return;
    }

    setErrors({});
    if (pauseAction) {
      setIsTogglingPause(true);
    } else {
      setIsSaving(true);
    }

    try {
      const response = await fetch(`/api/edit/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...validation.data,
          pause_action: pauseAction,
        }),
      });

      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        slug?: string;
        status?: ProfileStatus;
        error?: string;
        fieldErrors?: Record<string, string[] | undefined>;
      };

      if (!response.ok) {
        if (result.fieldErrors) {
          const serverErrors: Record<string, string> = {};
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            if (messages && messages[0]) {
              serverErrors[key] = messages[0];
            }
          }
          if (Object.keys(serverErrors).length > 0) {
            setErrors(serverErrors);
          }
        }
        setSubmitError(
          result.error || "Could not save changes. Please try again.",
        );
        return;
      }

      if (result.status) {
        setStatus(result.status);
      }
      if (result.slug) {
        setSlug(result.slug);
      }

      if (pauseAction === "pause") {
        setSuccessMessage(
          "Listing paused. It is hidden from the public directory until you resume it.",
        );
      } else if (pauseAction === "unpause") {
        setSuccessMessage("Listing resumed and live in the directory.");
      } else {
        setSuccessMessage("Changes saved!");
      }

      router.refresh();
    } catch {
      setSubmitError("Network error while saving. Please try again.");
    } finally {
      setIsSaving(false);
      setIsTogglingPause(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isBusy) return;
    void submitEdit(null);
  }

  return (
    <div className="space-y-6">
      {/* Status Bar */}
      <div className="liquid-glass-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Listing status
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.badgeClass}`}
              >
                {statusInfo.label}
              </span>
            </div>
            <p className="text-sm text-slate-600">{statusInfo.note}</p>
          </div>

          {status === "approved" || status === "paused" ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                void submitEdit(status === "approved" ? "pause" : "unpause")
              }
              className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-transform duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${
                status === "approved"
                  ? "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  : "liquid-cta-sheen bg-brand-primary text-white hover:bg-brand-primary-hover"
              }`}
            >
              {isTogglingPause ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : status === "approved" ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>
                {isTogglingPause
                  ? "Updating..."
                  : status === "approved"
                    ? "Pause Listing"
                    : "Resume Listing"}
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Feedback Banners */}
      {successMessage ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span className="font-medium">{successMessage}</span>
          </div>

          {status === "approved" && slug ? (
            <Link
              href={`/member/${slug}`}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 text-sm font-semibold text-emerald-800 transition-transform duration-150 ease-out hover:bg-emerald-50 active:scale-[0.97]"
            >
              <span>View live listing</span>
              <ExternalLink className="h-4 w-4" />
            </Link>
          ) : null}
        </div>
      ) : null}

      {submitError ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {submitError}
        </div>
      ) : null}

      {/* Main Edit Form Card */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="liquid-glass-card space-y-6 rounded-2xl p-5 sm:p-8"
      >
        {/* Profile Photo */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-900">
            Profile Photo
          </label>
          <div className="flex flex-wrap items-center gap-4">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={fullName || "Profile photo"}
                className="h-20 w-20 shrink-0 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-xl font-bold text-brand-primary">
                {getInitials(fullName)}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleAvatarSelect(e.target.files?.[0])}
                className="hidden"
                id="edit-avatar-upload"
              />
              <label
                htmlFor="edit-avatar-upload"
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-out hover:bg-slate-50 active:scale-[0.97] ${
                  isUploadingAvatar ? "pointer-events-none opacity-60" : ""
                }`}
              >
                {isUploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4 text-slate-600" />
                )}
                <span>
                  {isUploadingAvatar
                    ? "Uploading..."
                    : avatarUrl
                      ? "Change photo"
                      : "Upload photo"}
                </span>
              </label>

              {avatarUrl ? (
                <button
                  type="button"
                  disabled={isUploadingAvatar}
                  onClick={() => {
                    setAvatarUrl(null);
                    clearFieldError("avatar_url");
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 text-sm font-semibold text-red-700 transition-transform duration-150 ease-out hover:bg-red-100 active:scale-[0.97] disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Remove</span>
                </button>
              ) : null}
            </div>
          </div>
          {errors.avatar_url ? (
            <p className="text-sm text-red-600">{errors.avatar_url}</p>
          ) : null}
        </div>

        {/* Name & WhatsApp */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-full-name"
              className="block text-sm font-semibold text-slate-900"
            >
              Name / Business Name
            </label>
            <input
              id="edit-full-name"
              type="text"
              maxLength={100}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearFieldError("full_name");
              }}
              placeholder="e.g. Tunde Electricals"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:min-h-[44px] sm:text-sm"
            />
            {errors.full_name ? (
              <p className="text-sm text-red-600">{errors.full_name}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-whatsapp"
              className="block text-sm font-semibold text-slate-900"
            >
              WhatsApp Number
            </label>
            <input
              id="edit-whatsapp"
              type="tel"
              value={phoneWhatsapp}
              onChange={(e) => {
                setPhoneWhatsapp(e.target.value);
                clearFieldError("phone_whatsapp");
              }}
              placeholder="e.g. 0803 123 4567"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:min-h-[44px] sm:text-sm"
            />
            {errors.phone_whatsapp ? (
              <p className="text-sm text-red-600">{errors.phone_whatsapp}</p>
            ) : null}
          </div>
        </div>

        {/* Category & Years of Experience */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-category"
              className="block text-sm font-semibold text-slate-900"
            >
              Category
            </label>
            <SearchableSelect
              id="edit-category"
              allowCustom
              title="Choose a category"
              placeholder="Choose a category"
              searchPlaceholder="Search categories..."
              customPrompt="Type your business or job category"
              options={categoryOptions}
              value={category}
              onChange={(val) => {
                setCategory(val);
                clearFieldError("category");
              }}
            />
            {errors.category ? (
              <p className="text-sm text-red-600">{errors.category}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-years"
              className="block text-sm font-semibold text-slate-900"
            >
              Years of Experience
            </label>
            <input
              id="edit-years"
              type="number"
              min={0}
              max={60}
              value={yearsExperience}
              onChange={(e) => {
                setYearsExperience(e.target.value);
                clearFieldError("years_experience");
              }}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 tabular-nums focus:border-brand-primary focus:outline-none sm:min-h-[44px] sm:text-sm"
            />
            {errors.years_experience ? (
              <p className="text-sm text-red-600">{errors.years_experience}</p>
            ) : null}
          </div>
        </div>

        {/* What you do / Title */}
        <div className="space-y-1.5">
          <label
            htmlFor="edit-headline"
            className="block text-sm font-semibold text-slate-900"
          >
            What you do / Title
          </label>
          <input
            id="edit-headline"
            type="text"
            maxLength={120}
            value={headline}
            onChange={(e) => {
              setHeadline(e.target.value);
              clearFieldError("headline");
            }}
            placeholder="e.g. Solar Inverter Technician & House Wiring"
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:min-h-[44px] sm:text-sm"
          />
          {errors.headline ? (
            <p className="text-sm text-red-600">{errors.headline}</p>
          ) : null}
        </div>

        {/* Locations */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-900">
            Locations you cover
          </label>
          <ServiceAreasPicker
            selected={serviceAreas}
            onChange={(nextAreas) => {
              setServiceAreas(nextAreas);
              clearFieldError("service_areas");
            }}
            error={errors.service_areas}
          />
        </div>

        {/* Summary */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="edit-bio"
              className="block text-sm font-semibold text-slate-900"
            >
              Summary
            </label>
            <span className="text-xs text-slate-500 tabular-nums">
              {bio.length}/1000
            </span>
          </div>
          <textarea
            id="edit-bio"
            rows={4}
            maxLength={1000}
            value={bio}
            onChange={(e) => {
              setBio(e.target.value);
              clearFieldError("bio");
            }}
            placeholder="Describe the services you provide, what makes your work reliable, and who you help."
            className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:text-sm"
          />
          {errors.bio ? (
            <p className="text-sm text-red-600">{errors.bio}</p>
          ) : null}
        </div>

        {/* Availability */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-900">
            Availability
          </label>
          <div className="flex flex-wrap gap-2">
            {AVAILABILITY_OPTIONS.map((option) => {
              const isSelected = availability.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggleAvailability(option)}
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-transform duration-150 ease-out active:scale-[0.97] ${
                    isSelected
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {isSelected ? <Check className="h-4 w-4 shrink-0" /> : null}
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Skills & Tools */}
        <div className="space-y-2">
          <label
            htmlFor="edit-skills"
            className="block text-sm font-semibold text-slate-900"
          >
            Skills &amp; Tools
          </label>

          {skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex min-h-[44px] max-w-full items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 pr-1 pl-3 text-sm font-medium text-slate-800"
                >
                  <span className="min-w-0 break-words">{skill}</span>
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    aria-label={`Remove ${skill}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-transform duration-150 ease-out hover:bg-slate-200 hover:text-slate-900 active:scale-[0.97]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <div className="flex gap-2">
            <input
              id="edit-skills"
              type="text"
              value={skillInput}
              onChange={(e) => handleSkillInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSkillsFromRaw(skillInput);
                }
              }}
              placeholder="Type a skill and press Enter or comma (e.g. Solar Panels, Inverter Repair)"
              className="min-h-[44px] w-full min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:text-sm"
            />
            <button
              type="button"
              onClick={() => addSkillsFromRaw(skillInput)}
              disabled={!skillInput.trim() || skills.length >= 15}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-out hover:bg-slate-50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </div>
          {errors.skills ? (
            <p className="text-sm text-red-600">{errors.skills}</p>
          ) : null}
        </div>

        {/* Education & Certifications */}
        <div className="space-y-1.5">
          <label
            htmlFor="edit-education"
            className="block text-sm font-semibold text-slate-900"
          >
            Education &amp; Certifications
          </label>
          <input
            id="edit-education"
            type="text"
            maxLength={300}
            value={education}
            onChange={(e) => {
              setEducation(e.target.value);
              clearFieldError("education");
            }}
            placeholder="e.g. Trade Test Grade 1, B.Sc. Accounting"
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:min-h-[44px] sm:text-sm"
          />
          {errors.education ? (
            <p className="text-sm text-red-600">{errors.education}</p>
          ) : null}
        </div>

        {/* Email & Portfolio */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="edit-email"
              className="block text-sm font-semibold text-slate-900"
            >
              Email
            </label>
            <input
              id="edit-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              placeholder="e.g. name@example.com"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:min-h-[44px] sm:text-sm"
            />
            {errors.email ? (
              <p className="text-sm text-red-600">{errors.email}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-portfolio"
              className="block text-sm font-semibold text-slate-900"
            >
              Portfolio / Link
            </label>
            <input
              id="edit-portfolio"
              type="text"
              value={portfolioUrl}
              onChange={(e) => {
                setPortfolioUrl(e.target.value);
                clearFieldError("portfolio_url");
              }}
              placeholder="e.g. instagram.com/yourbusiness"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:min-h-[44px] sm:text-sm"
            />
            {errors.portfolio_url ? (
              <p className="text-sm text-red-600">{errors.portfolio_url}</p>
            ) : null}
          </div>
        </div>

        {/* Work Photos */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-sm font-semibold text-slate-900">
              Work Photos
            </label>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {workPhotos.length}/3 photos
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {workPhotos.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Work sample ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeWorkPhoto(idx)}
                  aria-label={`Remove work photo ${idx + 1}`}
                  className="absolute top-1.5 right-1.5 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/75 text-white transition-transform duration-150 ease-out hover:bg-slate-900 active:scale-[0.97]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}

            {workPhotos.length < 3 ? (
              <label
                htmlFor="edit-work-photos-upload"
                className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-2 text-center text-xs font-semibold text-slate-600 transition-transform duration-150 ease-out hover:border-slate-400 hover:bg-slate-100 active:scale-[0.97] ${
                  isUploadingPhotos ? "pointer-events-none opacity-60" : ""
                }`}
              >
                {isUploadingPhotos ? (
                  <Loader2 className="h-5 w-5 animate-spin text-brand-primary" />
                ) : (
                  <Upload className="h-5 w-5 text-slate-500" />
                )}
                <span>{isUploadingPhotos ? "Uploading..." : "Add photo"}</span>
              </label>
            ) : null}
          </div>

          <input
            ref={workPhotosInputRef}
            id="edit-work-photos-upload"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => void handleAddWorkPhotos(e.target.files)}
            className="hidden"
          />

          {errors.work_photos ? (
            <p className="text-sm text-red-600">{errors.work_photos}</p>
          ) : null}
        </div>

        {/* Save Button */}
        <div className="border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={isBusy}
            className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 text-base font-semibold text-white transition-transform duration-150 ease-out hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            <span>{isSaving ? "Saving changes..." : "Save Changes"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
