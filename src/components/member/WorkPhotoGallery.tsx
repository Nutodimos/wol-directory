"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { optimizeImageUrl } from "@/lib/cloudinary";

interface WorkPhotoGalleryProps {
  photos: string[];
  memberName: string;
}

export function WorkPhotoGallery({
  photos,
  memberName,
}: WorkPhotoGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lightboxRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  const isOpen = activeIndex !== null;

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        lastTriggerRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveIndex(null);
        return;
      }

      if (e.key === "Tab" && lightboxRef.current) {
        const focusables = Array.from(
          lightboxRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (el) => !el.hasAttribute("disabled") && el.offsetParent !== null,
        );

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (
            !active ||
            active === first ||
            !lightboxRef.current.contains(active)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          !active ||
          active === last ||
          !lightboxRef.current.contains(active)
        ) {
          e.preventDefault();
          first.focus();
        }
        return;
      }

      if (e.key === "ArrowLeft" && photos.length > 1) {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length,
        );
      } else if (e.key === "ArrowRight" && photos.length > 1) {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % photos.length,
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, photos.length]);

  if (photos.length === 0) return null;

  const activePhoto = activeIndex !== null ? photos[activeIndex] ?? null : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {photos.map((url, idx) => (
          <button
            key={url}
            type="button"
            onClick={(e) => {
              lastTriggerRef.current = e.currentTarget;
              setActiveIndex(idx);
            }}
            className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={optimizeImageUrl(url, "gallery") ?? url}
              alt={`${memberName} work sample ${idx + 1}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover ring-1 ring-inset ring-black/5 transition-transform duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
            />
          </button>
        ))}
      </div>

      {activePhoto && activeIndex !== null ? (
        <div
          ref={lightboxRef}
          role="dialog"
          aria-modal="true"
          aria-label="Work photo preview"
          onClick={() => setActiveIndex(null)}
          className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
        >
          {photos.length > 1 ? (
            <div className="absolute top-4 left-4 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white tabular-nums">
              {activeIndex + 1} / {photos.length}
            </div>
          ) : null}

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Close photo preview"
            className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/25 active:scale-[0.95]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {photos.length > 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(
                  (activeIndex - 1 + photos.length) % photos.length,
                );
              }}
              aria-label="Previous photo"
              className="absolute left-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/25 active:scale-[0.95]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}

          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-enter flex max-h-[85vh] max-w-full items-center justify-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={optimizeImageUrl(activePhoto, "full") ?? activePhoto}
              alt={`${memberName} work preview ${activeIndex + 1} of ${photos.length}`}
              className="max-h-[85vh] max-w-full rounded-xl object-contain"
            />
          </div>

          {photos.length > 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex + 1) % photos.length);
              }}
              aria-label="Next photo"
              className="absolute right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-white/25 active:scale-[0.95]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
