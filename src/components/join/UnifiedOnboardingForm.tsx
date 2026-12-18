"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import type { PastJob, ProfileTrack } from "@/types/database";
import {
  AVAILABILITY_OPTIONS,
  BUSINESS_CATEGORIES,
  CORPORATE_CATEGORIES,
} from "@/lib/constants";
import { formatDisplayPhone, normalizeNigerianWhatsApp } from "@/lib/phone";
import { uploadImageAsset, uploadPdfCv } from "@/lib/uploads";
import { extractCvDetails } from "@/lib/pdf/extractCvDetails";
import type { TradespersonCvData } from "@/lib/pdf/generateTradespersonCv";
import { pastJobSchema, profileSubmissionSchema } from "@/lib/validation/profile";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ServiceAreasPicker } from "@/components/join/ServiceAreasPicker";
import { SearchableSelect } from "@/components/ui/SearchableSelect";

export interface UnifiedOnboardingResult {
  fullName: string;
  hasUploadedCv: boolean;
  editToken: string | null;
  phoneWhatsapp: string;
  cvData: TradespersonCvData;
}

interface UnifiedOnboardingFormProps {
  initialCategory?: string;
  onSuccess: (result: UnifiedOnboardingResult) => void;
}

type OnboardingIntent = "business" | "jobs";

const DRAFT_STORAGE_KEY = "kingdomlink-onboarding-draft-v1";

interface OnboardingDraft {
  intent?: OnboardingIntent;
  fullName?: string;
  phoneWhatsapp?: string;
  category?: string;
  headline?: string;
  claimsChurchMember?: boolean;
  yearsExperience?: string;
  serviceAreas?: string[];
  bio?: string;
  availability?: string[];
  skills?: string[];
  education?: string;
  email?: string;
  portfolioUrl?: string;
  pastJobs?: PastJob[];
}

const STEP_TITLES = [
  "About You",
  "Skills & Experience",
  "Preview & Submit",
] as const;

interface WorkPhotoItem {
  id: string;
  file: File;
  previewUrl: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "B";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface LiveMemberCardPreviewProps {
  fullName: string;
  headline: string;
  finalCategory: string;
  serviceAreas: string[];
  parsedYears: number;
  skills: string[];
  previewThumbnail: string | null;
  claimsChurchMember: boolean;
  isJobSeeker: boolean;
}

function LiveMemberCardPreview({
  fullName,
  headline,
  finalCategory,
  serviceAreas,
  parsedYears,
  skills,
  previewThumbnail,
  claimsChurchMember,
  isJobSeeker,
}: LiveMemberCardPreviewProps) {
  const trimmedName = fullName.trim();
  const trimmedHeadline = headline.trim();
  const displayedPreviewAreas = serviceAreas.slice(0, 2);
  const extraPreviewAreas = serviceAreas.length - displayedPreviewAreas.length;
  const displayedPreviewSkills = skills.slice(0, 3);
  const extraPreviewSkills = skills.length - displayedPreviewSkills.length;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-border-hairline bg-bg-surface p-4 shadow-[var(--surface-shadow)] sm:p-5">
      <div>
        <div className="flex items-start gap-3.5">
          {/* Left Square Thumbnail */}
          <div
            className={`size-20 shrink-0 overflow-hidden rounded-xl border border-border-hairline/70 sm:size-[88px] ${
              previewThumbnail
                ? "bg-brand-primary-soft"
                : isJobSeeker
                  ? "flex items-center justify-center bg-brand-gold-soft text-brand-gold-text"
                  : "flex items-center justify-center bg-brand-primary-soft text-brand-navy"
            }`}
          >
            {previewThumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewThumbnail}
                alt={trimmedName || "Profile preview"}
                className="h-full w-full object-cover object-top"
              />
            ) : trimmedName ? (
              <span className="text-lg font-bold tracking-tight">
                {getInitials(trimmedName)}
              </span>
            ) : (
              <User className="size-7 opacity-60" aria-hidden="true" />
            )}
          </div>

          {/* Right Text Stack */}
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <h3
                className={`truncate text-base font-bold ${
                  trimmedName ? "text-brand-navy" : "text-ink-muted/65"
                }`}
              >
                {trimmedName || "Your name or business"}
              </h3>
              {claimsChurchMember ? (
                <span className="inline-flex shrink-0 items-center rounded-md bg-brand-gold-soft px-2 py-0.5 text-[11px] font-medium text-brand-gold-text">
                  Verification requested
                </span>
              ) : null}
            </div>

            <p
              className={`mt-0.5 line-clamp-1 text-sm font-medium ${
                trimmedHeadline || finalCategory
                  ? "text-ink-muted"
                  : "text-ink-muted/60"
              }`}
            >
              {trimmedHeadline ||
                finalCategory ||
                (isJobSeeker ? "Target role or title" : "Service you offer")}
            </p>

            {displayedPreviewAreas.length > 0 ? (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
                <MapPin
                  className="size-3.5 shrink-0 text-brand-navy/70"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {displayedPreviewAreas.join(", ")}
                  {extraPreviewAreas > 0 ? ` +${extraPreviewAreas}` : ""}
                </span>
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted/60">
                <MapPin
                  className="size-3.5 shrink-0 text-ink-muted/50"
                  aria-hidden="true"
                />
                <span className="truncate">Service areas</span>
              </div>
            )}

            <div
              className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${
                finalCategory ? "text-brand-navy/85" : "text-ink-muted/60"
              }`}
            >
              <CategoryIcon
                category={finalCategory}
                className={`size-3.5 shrink-0 ${
                  finalCategory ? "text-brand-navy/75" : "text-ink-muted/50"
                }`}
              />
              <span className="truncate">
                {finalCategory || "Choose category"}
              </span>
              {parsedYears > 0 ? (
                <span className="shrink-0 text-ink-muted tabular-nums">
                  · {parsedYears} {parsedYears === 1 ? "yr" : "yrs"}
                </span>
              ) : isJobSeeker && finalCategory ? (
                <span className="shrink-0 text-ink-muted">· Entry-level</span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Compact Skills Row */}
        {displayedPreviewSkills.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {displayedPreviewSkills.map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-bg-subtle px-2 py-0.5 text-[11px] font-medium text-brand-navy/85"
              >
                {skill}
              </span>
            ))}
            {extraPreviewSkills > 0 ? (
              <span className="text-[11px] font-medium text-ink-muted tabular-nums">
                +{extraPreviewSkills}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Realistic 2-Button Disabled Preview Footer */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-border-hairline/70 pt-3">
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="inline-flex min-h-[42px] cursor-default items-center justify-center rounded-xl border border-brand-navy/35 bg-bg-surface px-3 text-xs font-semibold text-brand-navy/75 sm:text-sm"
        >
          View profile
        </button>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="inline-flex min-h-[42px] cursor-default items-center justify-center gap-1.5 rounded-xl bg-whatsapp/85 px-3 text-xs font-semibold text-white sm:text-sm"
        >
          <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>Message</span>
        </button>
      </div>
    </article>
  );
}

export function UnifiedOnboardingForm({
  initialCategory,
  onSuccess,
}: UnifiedOnboardingFormProps) {
  const [step, setStep] = useState(1);
  const [intent, setIntent] = useState<OnboardingIntent>(
    initialCategory &&
      (CORPORATE_CATEGORIES as readonly string[]).includes(initialCategory)
      ? "jobs"
      : "business",
  );

  // Step 1 — About You
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [isReadingCv, setIsReadingCv] = useState(false);
  const [cvBannerMessage, setCvBannerMessage] = useState<string | null>(null);
  const cvInputRef = useRef<HTMLInputElement | null>(null);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [category, setCategory] = useState(initialCategory ?? "");
  const [headline, setHeadline] = useState("");
  const [claimsChurchMember, setClaimsChurchMember] = useState(false);

  // Step 2 — Skills & Experience
  const [yearsExperience, setYearsExperience] = useState("");
  const [serviceAreas, setServiceAreas] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [availability, setAvailability] = useState<string[]>([]);
  const [careerDetailsExpanded, setCareerDetailsExpanded] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [education, setEducation] = useState("");
  const [email, setEmail] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [workPhotos, setWorkPhotos] = useState<WorkPhotoItem[]>([]);
  const [pastJobs, setPastJobs] = useState<PastJob[]>([]);

  const isJobSeeker = intent === "jobs";
  const showCareerDetails = isJobSeeker || careerDetailsExpanded;

  // Honeypot & submit state
  const [website, setWebsite] = useState("");
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [stepValidationFailed, setStepValidationFailed] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitStage, setSubmitStage] = useState<string | null>(null);
  const draftHydratedRef = useRef(false);
  const uploadedAssetCacheRef = useRef<{
    avatar?: { file: File; url: string };
    cv?: { file: File; url: string };
    workPhotos: Map<string, string>;
  }>({ workPhotos: new Map() });

  const finalCategory = category.trim();

  const categoryOptions = useMemo(() => {
    if (intent === "jobs") {
      const corporateSet = new Set<string>(CORPORATE_CATEGORIES);
      const remaining = BUSINESS_CATEGORIES.filter((c) => !corporateSet.has(c));
      return [...CORPORATE_CATEGORIES, ...remaining].map((c) => ({
        value: c,
        label: c,
      }));
    }
    return BUSINESS_CATEGORIES.map((c) => ({ value: c, label: c }));
  }, [intent]);

  // Restore saved text draft so mobile app-switching never wipes form progress
  useEffect(() => {
    if (draftHydratedRef.current) {
      if (initialCategory) {
        setCategory(initialCategory);
        setIntent(
          (CORPORATE_CATEGORIES as readonly string[]).includes(initialCategory)
            ? "jobs"
            : "business",
        );
      }
      return;
    }
    try {
      const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as OnboardingDraft;
        if (
          !initialCategory &&
          (draft.intent === "business" || draft.intent === "jobs")
        ) {
          setIntent(draft.intent);
        }
        if (typeof draft.fullName === "string") setFullName(draft.fullName);
        if (typeof draft.phoneWhatsapp === "string") {
          setPhoneWhatsapp(draft.phoneWhatsapp);
        }
        if (!initialCategory && typeof draft.category === "string") {
          setCategory(draft.category);
        }
        if (typeof draft.headline === "string") setHeadline(draft.headline);
        if (typeof draft.claimsChurchMember === "boolean") {
          setClaimsChurchMember(draft.claimsChurchMember);
        }
        if (typeof draft.yearsExperience === "string") {
          setYearsExperience(draft.yearsExperience);
        }
        if (Array.isArray(draft.serviceAreas)) {
          setServiceAreas(draft.serviceAreas);
        }
        if (typeof draft.bio === "string") setBio(draft.bio);
        if (Array.isArray(draft.availability)) {
          setAvailability(draft.availability);
        }
        if (Array.isArray(draft.skills)) setSkills(draft.skills);
        if (typeof draft.education === "string") setEducation(draft.education);
        if (typeof draft.email === "string") setEmail(draft.email);
        if (typeof draft.portfolioUrl === "string") {
          setPortfolioUrl(draft.portfolioUrl);
        }
        if (Array.isArray(draft.pastJobs)) setPastJobs(draft.pastJobs);
      }
    } catch {
      // Ignore storage read errors
    } finally {
      draftHydratedRef.current = true;
    }
  }, [initialCategory]);

  useEffect(() => {
    if (!draftHydratedRef.current) return;
    try {
      const draft: OnboardingDraft = {
        intent,
        fullName,
        phoneWhatsapp,
        category,
        headline,
        claimsChurchMember,
        yearsExperience,
        serviceAreas,
        bio,
        availability,
        skills,
        education,
        email,
        portfolioUrl,
        pastJobs,
      };
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    intent,
    fullName,
    phoneWhatsapp,
    category,
    headline,
    claimsChurchMember,
    yearsExperience,
    serviceAreas,
    bio,
    availability,
    skills,
    education,
    email,
    portfolioUrl,
    pastJobs,
  ]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      workPhotos.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCvChange(file: File | undefined) {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setStepErrors((prev) => ({
        ...prev,
        cv: "Please select a PDF file.",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStepErrors((prev) => ({
        ...prev,
        cv: "PDF CV must be 5MB or smaller.",
      }));
      return;
    }

    setStepErrors((prev) => {
      const next = { ...prev };
      delete next.cv;
      return next;
    });
    setCvFile(file);
    setCvBannerMessage(null);
    setIsReadingCv(true);

    try {
      const extracted = await extractCvDetails(file);
      const { fields } = extracted;

      let filledAny = false;
      if (fields.fullName) {
        filledAny = true;
        setFullName((prev) => (prev.trim() ? prev : fields.fullName!));
      }
      if (fields.phoneWhatsapp) {
        filledAny = true;
        setPhoneWhatsapp((prev) =>
          prev.trim() ? prev : fields.phoneWhatsapp!,
        );
      }
      if (fields.headline) {
        filledAny = true;
        setHeadline((prev) => (prev.trim() ? prev : fields.headline!));
      }
      if (fields.yearsExperience !== undefined) {
        filledAny = true;
        setYearsExperience((prev) =>
          prev.trim() ? prev : String(fields.yearsExperience),
        );
      }
      if (fields.serviceAreas && fields.serviceAreas.length > 0) {
        filledAny = true;
        setServiceAreas((prev) => {
          if (prev.length === 0) return fields.serviceAreas!.slice(0, 12);
          const merged = [...prev];
          for (const area of fields.serviceAreas!) {
            if (!merged.includes(area) && merged.length < 12) {
              merged.push(area);
            }
          }
          return merged;
        });
      }
      if (fields.bio) {
        filledAny = true;
        setBio((prev) => (prev.trim() ? prev : fields.bio!));
      }

      let filledCareerFields = false;
      if (fields.email) {
        filledAny = true;
        filledCareerFields = true;
        setEmail((prev) => (prev.trim() ? prev : fields.email!));
      }
      if (fields.portfolioUrl) {
        filledAny = true;
        filledCareerFields = true;
        setPortfolioUrl((prev) => (prev.trim() ? prev : fields.portfolioUrl!));
      }
      if (fields.skills && fields.skills.length > 0) {
        filledAny = true;
        filledCareerFields = true;
        setSkills((prev) => {
          const merged = [...prev];
          for (const skill of fields.skills!) {
            const clean = skill.trim();
            if (
              clean.length >= 1 &&
              clean.length <= 40 &&
              !merged.some((s) => s.toLowerCase() === clean.toLowerCase()) &&
              merged.length < 15
            ) {
              merged.push(clean);
            }
          }
          return merged;
        });
      }
      if (fields.education) {
        filledAny = true;
        filledCareerFields = true;
        setEducation((prev) => (prev.trim() ? prev : fields.education!));
      }
      if (filledCareerFields) {
        setCareerDetailsExpanded(true);
      }

      if (extracted.hasText && filledAny) {
        setCvBannerMessage(
          "We filled in a few details from your CV. Please check and edit below.",
        );
      } else {
        setCvBannerMessage(
          "CV attached. Please fill in your details below.",
        );
      }
    } catch {
      setCvBannerMessage("CV attached. Please fill in your details below.");
    } finally {
      setIsReadingCv(false);
    }
  }

  function removeCv() {
    setCvFile(null);
    setCvBannerMessage(null);
    if (cvInputRef.current) {
      cvInputRef.current.value = "";
    }
  }

  function handleAvatarChange(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStepErrors((prev) => ({
        ...prev,
        avatar: "Please select an image file (JPG or PNG).",
      }));
      return;
    }
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setStepErrors((prev) => {
      const next = { ...prev };
      delete next.avatar;
      return next;
    });
  }

  function removeAvatar() {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null);
    setAvatarPreview(null);
  }

  function handleAddWorkPhotos(files: FileList | null) {
    if (!files || files.length === 0) return;
    const remaining = 3 - workPhotos.length;
    if (remaining <= 0) return;

    const nextItems: WorkPhotoItem[] = [];
    for (const file of Array.from(files).slice(0, remaining)) {
      if (!file.type.startsWith("image/")) {
        setStepErrors((prev) => ({
          ...prev,
          work_photos: "Only image files (JPG or PNG) are allowed.",
        }));
        continue;
      }
      nextItems.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (nextItems.length > 0) {
      setWorkPhotos((prev) => [...prev, ...nextItems]);
      setStepErrors((prev) => {
        const next = { ...prev };
        delete next.work_photos;
        return next;
      });
    }
  }

  function removeWorkPhoto(id: string) {
    setWorkPhotos((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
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

  function addJobCard() {
    if (pastJobs.length >= 3) return;
    setPastJobs((prev) => [...prev, { title: "", description: "" }]);
  }

  function updateJob(index: number, field: keyof PastJob, value: string) {
    setPastJobs((prev) =>
      prev.map((job, idx) => (idx === index ? { ...job, [field]: value } : job)),
    );
  }

  function removeJobCard(index: number) {
    setPastJobs((prev) => prev.filter((_, idx) => idx !== index));
    setStepErrors((prev) => {
      const next = { ...prev };
      delete next[`job_${index}`];
      return next;
    });
  }

  function validateStep(targetStep: number): boolean {
    const errors: Record<string, string> = {};

    if (targetStep === 1) {
      if (fullName.trim().length < 2) {
        errors.full_name = isJobSeeker
          ? "Enter your full name."
          : "Enter your name or business name.";
      } else if (fullName.trim().length > 100) {
        errors.full_name = "Name must be under 100 characters.";
      }

      const digits = normalizeNigerianWhatsApp(phoneWhatsapp);
      if (digits.length < 10 || digits.length > 15) {
        errors.phone_whatsapp =
          "Enter a valid Nigerian WhatsApp number (e.g. 0803 123 4567).";
      }

      if (!finalCategory) {
        errors.category = "Select or type a category.";
      } else if (finalCategory.length < 2) {
        errors.category = isJobSeeker
          ? "Type your field or category (at least 2 characters)."
          : "Type your business or skill (at least 2 characters).";
      } else if (finalCategory.length > 80) {
        errors.category = "Category must be under 80 characters.";
      }

      if (headline.trim().length < 3) {
        errors.headline = isJobSeeker
          ? "Enter your target role or title (at least 3 characters)."
          : "Tell people what you do (at least 3 characters).";
      } else if (headline.trim().length > 120) {
        errors.headline = "Keep this under 120 characters.";
      }
    }

    if (targetStep === 2) {
      const yrs = Number(yearsExperience);
      if (
        yearsExperience.trim() === "" ||
        Number.isNaN(yrs) ||
        !Number.isInteger(yrs) ||
        yrs < 0 ||
        yrs > 60
      ) {
        errors.years_experience = "Enter your years of experience (0 or more).";
      }

      if (serviceAreas.length === 0) {
        errors.service_areas = "Select at least one location or Remote.";
      }

      if (bio.trim().length < 10) {
        errors.bio = isJobSeeker
          ? "Write a short summary of your skills and experience (at least 10 characters)."
          : "Write a short sentence about your work (at least 10 characters).";
      } else if (bio.trim().length > 1000) {
        errors.bio = "Keep this under 1,000 characters.";
      }

      const emailCheck = profileSubmissionSchema.shape.email.safeParse(email);
      if (!emailCheck.success) {
        errors.email =
          emailCheck.error.issues[0]?.message ?? "Enter a valid email address.";
      }

      const portfolioCheck =
        profileSubmissionSchema.shape.portfolio_url.safeParse(portfolioUrl);
      if (!portfolioCheck.success) {
        errors.portfolio_url =
          portfolioCheck.error.issues[0]?.message ??
          "Enter a valid link (e.g. github.com/yourname).";
      }

      if (education.trim().length > 300) {
        errors.education = "Keep education under 300 characters.";
      }

      pastJobs.forEach((job, idx) => {
        const res = pastJobSchema.safeParse(job);
        if (!res.success) {
          const firstIssue = res.error.issues[0];
          errors[`job_${idx}`] =
            firstIssue?.message ?? "Complete both title and description.";
        }
      });
    }

    setStepErrors(errors);

    if (Object.keys(errors).length > 0) {
      if (
        !isJobSeeker &&
        (errors.education || errors.email || errors.portfolio_url)
      ) {
        setCareerDetailsExpanded(true);
      }

      const orderedFieldIds: Array<[string, string]> =
        targetStep === 1
          ? [
              ["full_name", "join-full-name"],
              ["phone_whatsapp", "join-whatsapp"],
              ["category", "join-category"],
              ["headline", "join-headline"],
            ]
          : [
              ["years_experience", "join-years"],
              ["service_areas", "join-service-areas"],
              ["bio", "join-bio"],
              ["education", "join-education"],
              ["email", "join-email"],
              ["portfolio_url", "join-portfolio"],
              ...pastJobs.map(
                (_, idx): [string, string] => [
                  `job_${idx}`,
                  `job-title-${idx}`,
                ],
              ),
            ];

      const firstMatch = orderedFieldIds.find(([key]) => Boolean(errors[key]));
      if (firstMatch) {
        const [, targetId] = firstMatch;
        window.setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.focus({ preventScroll: true });
          }
        }, 20);
      }
      return false;
    }

    return true;
  }

  function advanceFromCurrentStep() {
    if (!validateStep(step)) {
      setStepValidationFailed(true);
      return;
    }
    setStepValidationFailed(false);
    if (step === 2 && skillInput.trim()) {
      addSkillsFromRaw(skillInput);
    }
    setStep((prev) => Math.min(3, prev + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleNext(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    advanceFromCurrentStep();
  }

  function handleBack() {
    setStepErrors({});
    setStepValidationFailed(false);
    setSubmitError(null);
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function jumpToStep(targetStep: number) {
    setStepErrors({});
    setStepValidationFailed(false);
    setSubmitError(null);
    setStep(targetStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step < 3) {
      advanceFromCurrentStep();
      return;
    }

    setSubmitError(null);

    const cleanedJobs: PastJob[] = pastJobs.map((job) => ({
      title: job.title.trim(),
      description: job.description.trim(),
    }));

    const pendingSkill = skillInput.trim();
    const submittedSkills =
      pendingSkill &&
      !skills.some((item) => item.toLowerCase() === pendingSkill.toLowerCase()) &&
      skills.length < 15
        ? [...skills, pendingSkill.slice(0, 40)]
        : skills;

    const inferredTrack: ProfileTrack = isJobSeeker ? "corporate" : "trade";

    const draftPayload = {
      track: inferredTrack,
      full_name: fullName.trim(),
      phone_whatsapp: phoneWhatsapp.trim(),
      category: finalCategory,
      headline: headline.trim(),
      years_experience: Number(yearsExperience || 0),
      service_areas: serviceAreas,
      bio: bio.trim(),
      past_jobs: cleanedJobs,
      avatar_url: null,
      work_photos: [],
      cv_url: null,
      email: email.trim(),
      portfolio_url: portfolioUrl.trim(),
      skills: submittedSkills,
      education: education.trim(),
      availability,
      claims_church_member: claimsChurchMember,
      website,
    };

    const validation = profileSubmissionSchema.safeParse(draftPayload);
    if (!validation.success) {
      setSubmitError(
        validation.error.issues[0]?.message ??
          "Please review your details before submitting.",
      );
      return;
    }

    try {
      let avatarUrl: string | null = null;
      const uploadedWorkUrls: string[] = [];
      let cvUrl: string | null = null;

      if (avatarFile) {
        if (uploadedAssetCacheRef.current.avatar?.file === avatarFile) {
          avatarUrl = uploadedAssetCacheRef.current.avatar.url;
        } else {
          setSubmitStage("Uploading profile photo...");
          avatarUrl = await uploadImageAsset(avatarFile, "avatars");
          uploadedAssetCacheRef.current.avatar = {
            file: avatarFile,
            url: avatarUrl,
          };
        }
      }

      for (let i = 0; i < workPhotos.length; i += 1) {
        const item = workPhotos[i];
        const cachedUrl = uploadedAssetCacheRef.current.workPhotos.get(item.id);
        if (cachedUrl) {
          uploadedWorkUrls.push(cachedUrl);
        } else {
          setSubmitStage(
            `Uploading work photo ${i + 1} of ${workPhotos.length}...`,
          );
          const url = await uploadImageAsset(item.file, "work-photos");
          uploadedAssetCacheRef.current.workPhotos.set(item.id, url);
          uploadedWorkUrls.push(url);
        }
      }

      if (cvFile) {
        if (uploadedAssetCacheRef.current.cv?.file === cvFile) {
          cvUrl = uploadedAssetCacheRef.current.cv.url;
        } else {
          setSubmitStage("Uploading PDF CV...");
          cvUrl = await uploadPdfCv(cvFile);
          uploadedAssetCacheRef.current.cv = { file: cvFile, url: cvUrl };
        }
      }

      setSubmitStage("Submitting listing...");
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...validation.data,
          avatar_url: avatarUrl,
          work_photos: uploadedWorkUrls,
          cv_url: cvUrl,
        }),
      });

      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        slug?: string;
        editToken?: string | null;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok) {
        setSubmitError(
          result.error || "Could not submit your listing. Please try again.",
        );
        setSubmitStage(null);
        return;
      }

      try {
        window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage cleanup errors
      }

      onSuccess({
        fullName: validation.data.full_name,
        hasUploadedCv: Boolean(cvFile),
        editToken: result.editToken ?? null,
        phoneWhatsapp: validation.data.phone_whatsapp,
        cvData: {
          fullName: validation.data.full_name,
          headline: validation.data.headline,
          category: validation.data.category,
          phoneWhatsapp: validation.data.phone_whatsapp,
          yearsExperience: validation.data.years_experience,
          serviceAreas: validation.data.service_areas,
          bio: validation.data.bio,
          pastJobs: validation.data.past_jobs,
          email: validation.data.email || null,
          portfolioUrl: validation.data.portfolio_url || null,
          skills: validation.data.skills,
          education: validation.data.education || null,
          availability: validation.data.availability,
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
      setSubmitStage(null);
    }
  }

  const isSubmitting = submitStage !== null;
  const parsedYears = Number(yearsExperience || 0);
  const previewThumbnail = avatarPreview || workPhotos[0]?.previewUrl || null;

  // Profile Strength Meter (0%–100%)
  const hasValidBasicName = fullName.trim().length >= 2;
  const hasValidPhone = normalizeNigerianWhatsApp(phoneWhatsapp).length >= 10;
  const hasValidCategory = finalCategory.length >= 2;
  const hasValidHeadline = headline.trim().length >= 3;

  const basicScore =
    (hasValidBasicName ? 9 : 0) +
    (hasValidPhone ? 9 : 0) +
    (hasValidCategory ? 8 : 0) +
    (hasValidHeadline ? 9 : 0);

  const photoScore = avatarPreview ? 15 : 0;
  const areasAndBioScore =
    (serviceAreas.length > 0 ? 10 : 0) + (bio.trim().length >= 10 ? 10 : 0);
  const skillsOrAvailabilityScore =
    skills.length > 0 || availability.length > 0 ? 15 : 0;
  const hasValidPastJob = pastJobs.some(
    (job) => job.title.trim().length >= 2 && job.description.trim().length >= 5,
  );
  const workEvidenceScore =
    workPhotos.length > 0 || hasValidPastJob ? 15 : 0;

  const profileStrength =
    basicScore +
    photoScore +
    areasAndBioScore +
    skillsOrAvailabilityScore +
    workEvidenceScore;

  const strengthBarColor =
    profileStrength === 100
      ? "bg-brand-signal"
      : profileStrength >= 60
        ? "bg-brand-gold"
        : "bg-brand-navy";

  const strengthBoosters: string[] = [];
  if (!avatarPreview) {
    strengthBoosters.push("Add a profile photo to build instant trust");
  }
  if (workPhotos.length === 0 && !hasValidPastJob) {
    strengthBoosters.push("Add 1–3 work photos or past projects to stand out");
  }
  if (skills.length === 0 && availability.length === 0) {
    strengthBoosters.push("Add skills or availability in Step 2");
  }
  if (serviceAreas.length === 0 || bio.trim().length < 10) {
    strengthBoosters.push("Add your service areas and short bio in Step 2");
  }
  const visibleBoosters = strengthBoosters.slice(0, 2);

  return (
    <div
      className={
        step < 3
          ? "lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6"
          : "mx-auto max-w-3xl"
      }
    >
      <div className="liquid-glass-card min-w-0 rounded-2xl p-5 sm:p-8">
      {/* 3-Step Progress Header */}
      <div className="space-y-3 border-b border-border-hairline pb-5">
        <div className="flex items-center justify-between gap-3 text-xs font-semibold text-ink-muted sm:text-sm">
          <span className="tabular-nums">
            Step {step} of 3 ·{" "}
            <span className="text-brand-navy">{STEP_TITLES[step - 1]}</span>
          </span>
        </div>
        <div
          className="grid grid-cols-3 gap-1.5"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={3}
          aria-label={`Step ${step} of 3 · ${STEP_TITLES[step - 1]}`}
        >
          {STEP_TITLES.map((title, idx) => {
            const stepNum = idx + 1;
            const active = stepNum <= step;
            return (
              <div
                key={title}
                className={`h-2 rounded-full transition-colors duration-150 ${
                  active ? "bg-brand-navy" : "bg-border-hairline"
                }`}
              />
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
        {/* Honeypot */}
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        {/* STEP 1: About You */}
        {step === 1 ? (
          <div className="space-y-5">
            {/* Segmented Intent Toggle */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-brand-navy">
                What are you listing?
              </span>
              <div
                role="group"
                aria-label="Listing type"
                className="grid grid-cols-2 gap-1.5 rounded-xl border border-border-hairline bg-bg-subtle p-1"
              >
                <button
                  type="button"
                  onClick={() => setIntent("business")}
                  aria-pressed={intent === "business"}
                  className={`min-h-[44px] min-w-0 truncate rounded-lg px-2 text-xs font-semibold transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] sm:px-2.5 sm:text-sm ${
                    intent === "business"
                      ? "bg-bg-surface text-brand-navy shadow-xs"
                      : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                  }`}
                >
                  Business / Trade
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIntent("jobs");
                    setCareerDetailsExpanded(true);
                  }}
                  aria-pressed={intent === "jobs"}
                  className={`min-h-[44px] min-w-0 truncate rounded-lg px-2 text-xs font-semibold transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] sm:px-2.5 sm:text-sm ${
                    intent === "jobs"
                      ? "bg-bg-surface text-brand-navy shadow-xs"
                      : "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                  }`}
                >
                  Seeking Jobs
                </button>
              </div>
            </div>

            {/* Optional CV Auto-Fill Card */}
            <div className="rounded-xl border border-border-hairline bg-bg-subtle/60 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-hairline bg-bg-surface text-brand-navy">
                    {isReadingCv ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-brand-navy">
                      Have a CV? Upload PDF to auto-fill
                    </p>
                    <p className="text-xs text-ink-muted">
                      Optional. Saves time and attaches your CV (max 5MB).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle">
                    <Upload className="h-4 w-4 text-ink-muted" />
                    <span>{cvFile ? "Replace PDF" : "Upload PDF"}</span>
                    <input
                      ref={cvInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(e) => handleCvChange(e.target.files?.[0])}
                      className="sr-only"
                    />
                  </label>
                  {cvFile ? (
                    <button
                      type="button"
                      onClick={removeCv}
                      aria-label="Remove CV"
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-medium text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                    >
                      <X className="h-4 w-4" />
                      <span>Remove</span>
                    </button>
                  ) : null}
                </div>
              </div>

              {cvFile ? (
                <p className="mt-2.5 truncate text-xs font-medium text-ink-muted">
                  Selected: {cvFile.name}
                </p>
              ) : null}

              {cvBannerMessage ? (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-brand-lime-fill/25 bg-brand-lime-soft px-3 py-2 text-xs font-medium text-brand-lime-text">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-lime-text" />
                  <span>{cvBannerMessage}</span>
                </div>
              ) : null}

              {stepErrors.cv ? (
                <p className="mt-2 text-sm text-red-600">{stepErrors.cv}</p>
              ) : null}
            </div>

            {/* Profile Photo */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-brand-navy">
                Profile Photo (optional)
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-hairline bg-bg-subtle text-ink-muted">
                  {avatarPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarPreview}
                      alt="Profile preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-7 w-7" />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-medium text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle">
                    <Upload className="h-4 w-4 text-ink-muted" />
                    <span>{avatarFile ? "Change Photo" : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleAvatarChange(e.target.files?.[0])}
                      className="sr-only"
                    />
                  </label>
                  {avatarFile ? (
                    <button
                      type="button"
                      onClick={removeAvatar}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-medium text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                    >
                      <X className="h-4 w-4" />
                      <span>Remove</span>
                    </button>
                  ) : null}
                </div>
              </div>
              {stepErrors.avatar ? (
                <p className="text-sm text-red-600">{stepErrors.avatar}</p>
              ) : null}
            </div>

            {/* Name & WhatsApp */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="join-full-name"
                  className="block text-sm font-semibold text-brand-navy"
                >
                  {isJobSeeker ? "Your Full Name *" : "Business or Your Name *"}
                </label>
                <input
                  id="join-full-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  aria-invalid={Boolean(stepErrors.full_name)}
                  aria-describedby={
                    stepErrors.full_name ? "join-full-name-error" : undefined
                  }
                  placeholder={
                    isJobSeeker
                      ? "e.g. Tolu Adeyemi"
                      : "e.g. Tolu's Cakes or Chidi Okafor"
                  }
                  className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                />
                {stepErrors.full_name ? (
                  <p id="join-full-name-error" className="text-sm text-red-600">
                    {stepErrors.full_name}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="join-whatsapp"
                  className="block text-sm font-semibold text-brand-navy"
                >
                  WhatsApp Number *
                </label>
                <input
                  id="join-whatsapp"
                  type="tel"
                  autoComplete="tel"
                  value={phoneWhatsapp}
                  onChange={(e) => setPhoneWhatsapp(e.target.value)}
                  aria-invalid={Boolean(stepErrors.phone_whatsapp)}
                  aria-describedby={
                    stepErrors.phone_whatsapp ? "join-whatsapp-error" : undefined
                  }
                  placeholder="e.g. 0803 123 4567"
                  className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                />
                {stepErrors.phone_whatsapp ? (
                  <p id="join-whatsapp-error" className="text-sm text-red-600">
                    {stepErrors.phone_whatsapp}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label
                htmlFor="join-category"
                className="block text-sm font-semibold text-brand-navy"
              >
                Category *
              </label>
              <SearchableSelect
                id="join-category"
                value={category}
                onChange={setCategory}
                options={categoryOptions}
                allowCustom={true}
                placeholder="Choose or type your category"
                searchPlaceholder="Search or type what you do..."
                title="Choose Category"
                customPrompt="Type your business or skill category"
              />
              {stepErrors.category ? (
                <p id="join-category-error" className="text-sm text-red-600">
                  {stepErrors.category}
                </p>
              ) : null}
            </div>

            {/* Role / Service Headline */}
            <div className="space-y-1.5">
              <label
                htmlFor="join-headline"
                className="block text-sm font-semibold text-brand-navy"
              >
                {isJobSeeker
                  ? "Target role or title *"
                  : "What service do you offer? *"}
              </label>
              <input
                id="join-headline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                aria-invalid={Boolean(stepErrors.headline)}
                aria-describedby={
                  stepErrors.headline ? "join-headline-error" : undefined
                }
                placeholder={
                  isJobSeeker
                    ? "e.g. Entry-Level Software Engineer"
                    : "e.g. Custom cakes or Solar wiring"
                }
                className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
              />
              {stepErrors.headline ? (
                <p id="join-headline-error" className="text-sm text-red-600">
                  {stepErrors.headline}
                </p>
              ) : null}
            </div>

            {/* Verified Member Request */}
            <label
              htmlFor="join-claims-church-member"
              className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-border-hairline bg-bg-subtle/60 p-4 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
            >
              <input
                id="join-claims-church-member"
                type="checkbox"
                checked={claimsChurchMember}
                onChange={(e) => setClaimsChurchMember(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-border-hairline text-brand-navy accent-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
              />
              <div className="space-y-1">
                <span className="block text-sm font-semibold text-brand-navy">
                  Request a Verified Member badge
                </span>
                <span className="block text-xs leading-relaxed text-ink-muted">
                  Verified members get a Verified badge and appear first in the
                  directory once confirmed by our review team.
                </span>
              </div>
            </label>
          </div>
        ) : null}

        {/* STEP 2: Skills & Experience */}
        {step === 2 ? (
          <div className="space-y-6">
            {/* Years of experience */}
            <div className="space-y-1.5 sm:max-w-xs">
              <label
                htmlFor="join-years"
                className="block text-sm font-semibold text-brand-navy"
              >
                Years of experience *
              </label>
              <input
                id="join-years"
                type="number"
                min={0}
                max={60}
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                aria-invalid={Boolean(stepErrors.years_experience)}
                aria-describedby={
                  stepErrors.years_experience ? "join-years-error" : undefined
                }
                placeholder="e.g. 0 for entry-level, or 3"
                className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
              />
              {stepErrors.years_experience ? (
                <p id="join-years-error" className="text-sm text-red-600">
                  {stepErrors.years_experience}
                </p>
              ) : null}
            </div>

            {/* Where are you based / work? */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-brand-navy">
                Where are you based / work? *
              </label>
              <ServiceAreasPicker
                id="join-service-areas"
                selected={serviceAreas}
                onChange={setServiceAreas}
                error={stepErrors.service_areas}
              />
            </div>

            {/* Summary */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="join-bio"
                  className="block text-sm font-semibold text-brand-navy"
                >
                  {isJobSeeker ? "Professional summary *" : "About your business *"}
                </label>
                <span className="text-xs text-ink-muted tabular-nums">
                  {bio.length} / 1000
                </span>
              </div>
              <textarea
                id="join-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                aria-invalid={Boolean(stepErrors.bio)}
                aria-describedby={stepErrors.bio ? "join-bio-error" : undefined}
                placeholder={
                  isJobSeeker
                    ? "Share your background, key strengths, and the kind of role you are looking for..."
                    : "Tell community members what you offer, pricing style, or turnaround..."
                }
                className="w-full rounded-xl border border-border-hairline bg-bg-surface p-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
              />
              {stepErrors.bio ? (
                <p id="join-bio-error" className="text-sm text-red-600">
                  {stepErrors.bio}
                </p>
              ) : null}
            </div>

            {/* Availability Chips */}
            <div className="space-y-2">
              <div>
                <span className="block text-sm font-semibold text-brand-navy">
                  Availability (optional)
                </span>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Select what you are open to.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {AVAILABILITY_OPTIONS.map((option) => {
                  const isSelected = availability.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => toggleAvailability(option)}
                      aria-pressed={isSelected}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                        isSelected
                          ? "border-brand-navy bg-brand-navy text-white"
                          : "border-border-hairline bg-bg-surface text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                      }`}
                    >
                      {isSelected ? <Check className="h-4 w-4 shrink-0" /> : null}
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Career & CV Details */}
            <div className="space-y-4 border-t border-border-hairline pt-5">
              {!isJobSeeker ? (
                <button
                  type="button"
                  onClick={() => setCareerDetailsExpanded((prev) => !prev)}
                  aria-expanded={showCareerDetails}
                  className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-border-hairline bg-bg-subtle/60 px-4 text-left text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                >
                  <span>Add skills, education &amp; links (for your CV)</span>
                  {showCareerDetails ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-ink-muted" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-ink-muted" />
                  )}
                </button>
              ) : (
                <div>
                  <p className="text-sm font-semibold text-brand-navy">
                    Career &amp; CV details
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Used on your profile and included in your PDF CV.
                  </p>
                </div>
              )}

              {showCareerDetails ? (
                <div className="space-y-5 rounded-xl border border-border-hairline bg-bg-subtle/50 p-4">
                  {/* Skills & Tools */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="join-skills"
                        className="block text-sm font-semibold text-brand-navy"
                      >
                        Skills &amp; Tools (optional)
                      </label>
                      <span className="text-xs text-ink-muted tabular-nums">
                        {skills.length} / 15
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <input
                        id="join-skills"
                        type="text"
                        value={skillInput}
                        onChange={(e) => handleSkillInputChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === ",") {
                            e.preventDefault();
                            addSkillsFromRaw(skillInput);
                          }
                        }}
                        disabled={skills.length >= 15}
                        placeholder="e.g. React, Python, AutoCAD, Solar Wiring"
                        className="min-h-[44px] w-full min-w-0 flex-1 rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none disabled:bg-bg-subtle sm:text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => addSkillsFromRaw(skillInput)}
                        disabled={!skillInput.trim() || skills.length >= 15}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add</span>
                      </button>
                    </div>

                    {skills.length > 0 ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {skills.map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex min-h-[44px] max-w-full items-center gap-1 rounded-xl border border-border-hairline bg-bg-surface pl-3 pr-1 text-sm font-medium text-brand-navy"
                          >
                            <span className="min-w-0 break-words">{skill}</span>
                            <button
                              type="button"
                              onClick={() => removeSkill(skill)}
                              aria-label={`Remove ${skill}`}
                              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {/* Education & Certifications */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="join-education"
                        className="block text-sm font-semibold text-brand-navy"
                      >
                        Education &amp; Certifications (optional)
                      </label>
                      <span className="text-xs text-ink-muted tabular-nums">
                        {education.length} / 300
                      </span>
                    </div>
                    <textarea
                      id="join-education"
                      rows={2}
                      maxLength={300}
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                      aria-invalid={Boolean(stepErrors.education)}
                      aria-describedby={
                        stepErrors.education ? "join-education-error" : undefined
                      }
                      placeholder="e.g. B.Sc. Computer Science, UNILAG (2025) · NYSC Completed"
                      className="w-full rounded-xl border border-border-hairline bg-bg-surface p-3 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                    />
                    {stepErrors.education ? (
                      <p
                        id="join-education-error"
                        className="text-sm text-red-600"
                      >
                        {stepErrors.education}
                      </p>
                    ) : null}
                  </div>

                  {/* Email & Portfolio */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-email"
                        className="block text-sm font-semibold text-brand-navy"
                      >
                        Email (optional)
                      </label>
                      <input
                        id="join-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={Boolean(stepErrors.email)}
                        aria-describedby={
                          stepErrors.email ? "join-email-error" : undefined
                        }
                        placeholder="e.g. name@email.com"
                        className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                      />
                      {stepErrors.email ? (
                        <p id="join-email-error" className="text-sm text-red-600">
                          {stepErrors.email}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-portfolio"
                        className="block text-sm font-semibold text-brand-navy"
                      >
                        Portfolio / GitHub / LinkedIn (optional)
                      </label>
                      <input
                        id="join-portfolio"
                        type="text"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        aria-invalid={Boolean(stepErrors.portfolio_url)}
                        aria-describedby={
                          stepErrors.portfolio_url
                            ? "join-portfolio-error"
                            : undefined
                        }
                        placeholder="e.g. github.com/yourname"
                        className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                      />
                      {stepErrors.portfolio_url ? (
                        <p
                          id="join-portfolio-error"
                          className="text-sm text-red-600"
                        >
                          {stepErrors.portfolio_url}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Projects / Recent Work (optional, up to 3) */}
            <div className="space-y-3 border-t border-border-hairline pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-brand-navy">
                    {isJobSeeker
                      ? "Projects & experience (optional)"
                      : "Recent work (optional)"}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {isJobSeeker
                      ? "Add up to 3 projects, internships, or volunteer roles."
                      : "Share up to 3 examples of work you recently completed."}
                  </p>
                </div>

                {pastJobs.length < 3 ? (
                  <button
                    type="button"
                    onClick={addJobCard}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add project / work</span>
                  </button>
                ) : null}
              </div>

              {pastJobs.length > 0 ? (
                <div className="space-y-3">
                  {pastJobs.map((job, idx) => (
                    <div
                      key={idx}
                      className="space-y-3 rounded-xl border border-border-hairline bg-bg-subtle/60 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-brand-navy tabular-nums">
                          {isJobSeeker
                            ? `Project ${idx + 1}`
                            : `Recent work ${idx + 1}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeJobCard(idx)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-xs font-medium text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor={`job-title-${idx}`}
                          className="block text-xs font-semibold text-brand-navy"
                        >
                          Title *
                        </label>
                        <input
                          id={`job-title-${idx}`}
                          type="text"
                          value={job.title}
                          onChange={(e) =>
                            updateJob(idx, "title", e.target.value)
                          }
                          aria-invalid={Boolean(stepErrors[`job_${idx}`])}
                          placeholder={
                            isJobSeeker
                              ? "e.g. Community Event Booking App"
                              : "e.g. Birthday cake for 60 guests in Lekki"
                          }
                          className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor={`job-desc-${idx}`}
                          className="block text-xs font-semibold text-brand-navy"
                        >
                          Short Description *
                        </label>
                        <textarea
                          id={`job-desc-${idx}`}
                          rows={2}
                          value={job.description}
                          onChange={(e) =>
                            updateJob(idx, "description", e.target.value)
                          }
                          aria-invalid={Boolean(stepErrors[`job_${idx}`])}
                          placeholder={
                            isJobSeeker
                              ? "e.g. Built a React and TypeScript check-in dashboard for weekly services."
                              : "e.g. Baked and delivered a 3-tier vanilla and red velvet cake."
                          }
                          className="w-full rounded-xl border border-border-hairline bg-bg-surface p-3 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                        />
                      </div>

                      {stepErrors[`job_${idx}`] ? (
                        <p className="text-sm text-red-600">
                          {stepErrors[`job_${idx}`]}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Photos of your work (optional, up to 3) */}
            <div className="space-y-3 border-t border-border-hairline pt-5">
              <div>
                <label className="block text-sm font-semibold text-brand-navy">
                  Work photos (optional, up to 3)
                </label>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Show examples of finished work, designs, or products.
                </p>
              </div>

              {workPhotos.length < 3 ? (
                <label className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border-hairline bg-bg-subtle/60 p-5 text-center transition-[background-color,border-color] duration-150 ease-[var(--ease-out)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle">
                  <Camera className="h-6 w-6 text-brand-navy" />
                  <span className="text-sm font-semibold text-brand-navy tabular-nums">
                    Tap to add photos ({workPhotos.length} of 3)
                  </span>
                  <span className="text-xs text-ink-muted">
                    JPG or PNG from your device
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleAddWorkPhotos(e.target.files)}
                    className="sr-only"
                  />
                </label>
              ) : (
                <p className="text-sm font-medium text-brand-navy tabular-nums">
                  3 of 3 work photos added.
                </p>
              )}

              {stepErrors.work_photos ? (
                <p className="text-sm text-red-600">{stepErrors.work_photos}</p>
              ) : null}

              {workPhotos.length > 0 ? (
                <div className="grid grid-cols-3 gap-3">
                  {workPhotos.map((item) => (
                    <div
                      key={item.id}
                      className="relative aspect-square overflow-hidden rounded-xl border border-border-hairline bg-bg-subtle"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt="Work sample preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeWorkPhoto(item.id)}
                        aria-label="Remove work photo"
                        className="absolute top-1 right-1 flex h-11 w-11 items-center justify-center rounded-full bg-brand-navy/80 text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-navy"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* STEP 3: Preview & Submit */}
        {step === 3 ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-brand-navy sm:text-xl">
                Live Preview
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                This is how your listing will look in the directory.
              </p>
            </div>

            {/* Realistic Directory Card Preview (mirrors MemberCard) */}
            <LiveMemberCardPreview
              fullName={fullName}
              headline={headline}
              finalCategory={finalCategory}
              serviceAreas={serviceAreas}
              parsedYears={parsedYears}
              skills={skills}
              previewThumbnail={previewThumbnail}
              claimsChurchMember={claimsChurchMember}
              isJobSeeker={isJobSeeker}
            />

            {/* Extra Details Summary + Quick Edit Shortcuts */}
            <div className="divide-y divide-border-hairline rounded-xl border border-border-hairline bg-bg-subtle/60">
              <div className="flex items-start justify-between gap-4 p-4">
                <div className="min-w-0 space-y-1 text-sm break-words [overflow-wrap:anywhere]">
                  <p className="font-semibold text-brand-navy">
                    About You &amp; Contact
                  </p>
                  <p className="text-ink-muted">
                    WhatsApp: {formatDisplayPhone(phoneWhatsapp)}
                  </p>
                  {email.trim() ? (
                    <p className="truncate text-ink-muted">
                      Email: {email.trim()}
                    </p>
                  ) : null}
                  {portfolioUrl.trim() ? (
                    <p className="truncate text-ink-muted">
                      Link: {portfolioUrl.trim()}
                    </p>
                  ) : null}
                  {cvFile ? (
                    <p className="truncate text-ink-muted">
                      PDF CV: {cvFile.name}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => jumpToStep(1)}
                  className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-2 text-sm font-semibold text-brand-navy transition-[transform,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                >
                  Edit
                </button>
              </div>

              <div className="flex items-start justify-between gap-4 p-4">
                <div className="min-w-0 space-y-1 text-sm break-words [overflow-wrap:anywhere]">
                  <p className="font-semibold text-brand-navy">
                    Skills &amp; Experience
                  </p>
                  <p className="text-ink-muted">
                    Areas: {serviceAreas.join(", ")}
                  </p>
                  {availability.length > 0 ? (
                    <p className="text-ink-muted">
                      Open to: {availability.join(", ")}
                    </p>
                  ) : null}
                  {skills.length > 0 ? (
                    <p className="text-ink-muted">
                      Skills: {skills.join(", ")}
                    </p>
                  ) : null}
                  {education.trim() ? (
                    <p className="text-ink-muted">
                      Education: {education.trim()}
                    </p>
                  ) : null}
                  <p className="text-ink-muted tabular-nums">
                    {workPhotos.length} work{" "}
                    {workPhotos.length === 1 ? "photo" : "photos"} ·{" "}
                    {pastJobs.length}{" "}
                    {pastJobs.length === 1 ? "project / work" : "projects / work"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToStep(2)}
                  className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-2 text-sm font-semibold text-brand-navy transition-[transform,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {step < 3 &&
        stepValidationFailed &&
        Object.keys(stepErrors).length > 0 ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            Please fix the highlighted fields above to continue.
          </div>
        ) : null}

        {submitError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {submitError}
          </div>
        ) : null}

        {/* Navigation Footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-border-hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={isSubmitting}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-5 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          ) : (
            <div className="hidden sm:block" />
          )}

          {step < 3 ? (
            <button
              key="step-next"
              type="button"
              onClick={handleNext}
              className="liquid-cta-sheen inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand-navy px-6 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              key="step-submit"
              type="submit"
              disabled={isSubmitting}
              className="liquid-cta-sheen inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand-navy px-6 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{submitStage ?? "Submit Listing"}</span>
            </button>
          )}
        </div>
      </form>
      </div>

      {/* Desktop Sticky Live Preview Studio (Steps 1 & 2) */}
      {step < 3 ? (
        <aside
          aria-label="Live listing preview"
          className="hidden space-y-4 lg:sticky lg:top-24 lg:block"
        >
          {/* Profile Strength Meter */}
          <div className="liquid-glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-brand-navy">
                Profile strength
              </span>
              <span className="text-sm font-bold text-brand-navy tabular-nums">
                {profileStrength}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={profileStrength}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile strength"
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-bg-subtle"
            >
              <div
                style={{ width: `${profileStrength}%` }}
                className={`h-full rounded-full transition-[width,background-color] duration-200 ease-[var(--ease-out)] ${strengthBarColor}`}
              />
            </div>

            {profileStrength === 100 ? (
              <div className="mt-3 flex items-start gap-2 text-xs font-medium text-brand-lime-text">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-brand-signal"
                  aria-hidden="true"
                />
                <span>All sections complete — ready to stand out.</span>
              </div>
            ) : visibleBoosters.length > 0 ? (
              <ul className="mt-3 space-y-1.5">
                {visibleBoosters.map((booster) => (
                  <li
                    key={booster}
                    className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted"
                  >
                    <Plus
                      className="mt-0.5 size-3.5 shrink-0 text-brand-gold-text"
                      aria-hidden="true"
                    />
                    <span>{booster}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {/* Real-Time MemberCard Preview */}
          <div className="space-y-2.5">
            <p className="px-1 text-xs font-semibold text-ink-muted">
              Live directory card preview
            </p>
            <LiveMemberCardPreview
              fullName={fullName}
              headline={headline}
              finalCategory={finalCategory}
              serviceAreas={serviceAreas}
              parsedYears={parsedYears}
              skills={skills}
              previewThumbnail={previewThumbnail}
              claimsChurchMember={claimsChurchMember}
              isJobSeeker={isJobSeeker}
            />
          </div>
        </aside>
      ) : null}
    </div>
  );
}
