"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
}

interface SearchableSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  title?: string;
  allowCustom?: boolean;
  customPrompt?: string;
  leadingIcon?: React.ReactNode;
  ariaLabel?: string;
  searchable?: boolean;
  align?: "left" | "right";
  triggerClassName?: string;
}

interface PopoverPosition {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  minWidth: number;
  maxHeight: number;
  transformOrigin: string;
}

export function SearchableSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  title = "Choose an option",
  allowCustom = false,
  customPrompt = "Type your own",
  leadingIcon,
  ariaLabel,
  searchable = true,
  align = "left",
  triggerClassName,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [popoverPos, setPopoverPos] = useState<PopoverPosition | null>(null);
  const [query, setQuery] = useState("");
  const [customMode, setCustomMode] = useState(false);
  const [customDraft, setCustomDraft] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value],
  );

  const displayLabel = selectedOption?.label ?? (value.trim() || "");

  const filteredOptions = useMemo(() => {
    if (!searchable) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q)) ||
        (opt.badge && opt.badge.toLowerCase().includes(q)),
    );
  }, [options, query, searchable]);

  const exactMatchExists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return options.some((opt) => opt.label.toLowerCase() === q);
  }, [options, query]);

  const safeActiveIndex =
    filteredOptions.length > 0
      ? Math.min(Math.max(activeIndex, 0), filteredOptions.length - 1)
      : -1;

  const updatePosition = useCallback(() => {
    const desktop = window.innerWidth >= 768;
    setIsDesktop(desktop);
    if (!desktop || !triggerRef.current) {
      setPopoverPos(null);
      return;
    }

    const rect = triggerRef.current.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const gap = 6;
    const margin = 12;
    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const preferTop = spaceBelow < 240 && spaceAbove > spaceBelow;
    const availableHeight = preferTop ? spaceAbove - gap : spaceBelow - gap;
    const maxHeight = Math.max(180, Math.min(340, availableHeight));
    const minWidth = Math.max(rect.width, searchable ? 260 : 210);

    if (align === "right") {
      const rightOffset = Math.max(margin, viewportW - rect.right);
      setPopoverPos({
        top: preferTop ? undefined : rect.bottom + gap,
        bottom: preferTop ? viewportH - rect.top + gap : undefined,
        right: rightOffset,
        minWidth,
        maxHeight,
        transformOrigin: preferTop ? "bottom right" : "top right",
      });
    } else {
      const clampedLeft = Math.min(
        Math.max(margin, rect.left),
        Math.max(margin, viewportW - minWidth - margin),
      );
      setPopoverPos({
        top: preferTop ? undefined : rect.bottom + gap,
        bottom: preferTop ? viewportH - rect.top + gap : undefined,
        left: clampedLeft,
        minWidth,
        maxHeight,
        transformOrigin: preferTop ? "bottom left" : "top left",
      });
    }
  }, [align, searchable]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  const closePicker = useCallback((restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    setCustomMode(false);
    setCustomDraft("");
    setActiveIndex(0);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const handleSelect = useCallback(
    (val: string) => {
      onChange(val);
      closePicker(true);
    },
    [onChange, closePicker],
  );

  const commitCustomValue = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (trimmed.length < 2) return;
      onChange(trimmed);
      closePicker(true);
    },
    [onChange, closePicker],
  );

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      if (customMode) {
        customInputRef.current?.focus();
      } else if (searchable) {
        searchInputRef.current?.focus();
      } else {
        panelRef.current?.focus();
      }
    }, 25);
    return () => window.clearTimeout(timer);
  }, [open, customMode, searchable]);

  useEffect(() => {
    if (!open || window.innerWidth >= 768) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        closePicker(true);
        return;
      }

      if (!searchable && !customMode) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (filteredOptions.length === 0) return;
          const next = (safeActiveIndex + 1) % filteredOptions.length;
          setActiveIndex(next);
          optionRefs.current[next]?.scrollIntoView({ block: "nearest" });
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          if (filteredOptions.length === 0) return;
          const next =
            safeActiveIndex <= 0
              ? filteredOptions.length - 1
              : safeActiveIndex - 1;
          setActiveIndex(next);
          optionRefs.current[next]?.scrollIntoView({ block: "nearest" });
          return;
        }
        if (e.key === "Home") {
          if (filteredOptions.length === 0) return;
          e.preventDefault();
          setActiveIndex(0);
          optionRefs.current[0]?.scrollIntoView({ block: "nearest" });
          return;
        }
        if (e.key === "End") {
          if (filteredOptions.length === 0) return;
          e.preventDefault();
          const last = filteredOptions.length - 1;
          setActiveIndex(last);
          optionRefs.current[last]?.scrollIntoView({ block: "nearest" });
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          if (safeActiveIndex >= 0 && filteredOptions[safeActiveIndex]) {
            e.preventDefault();
            handleSelect(filteredOptions[safeActiveIndex].value);
            return;
          }
        }
      }

      if (e.key === "Tab" && window.innerWidth < 768 && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (el) =>
            el.getClientRects().length > 0 &&
            window.getComputedStyle(el).visibility !== "hidden",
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
            !panelRef.current.contains(active)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          !active ||
          active === last ||
          !panelRef.current.contains(active)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const inTrigger = containerRef.current?.contains(target) ?? false;
      const inPanel = panelRef.current?.contains(target) ?? false;
      if (!inTrigger && !inPanel) {
        closePicker(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [
    open,
    searchable,
    customMode,
    filteredOptions,
    safeActiveIndex,
    closePicker,
    handleSelect,
  ]);

  const portalContent =
    open && mounted ? (
      <>
        {/* Mobile frosted backdrop */}
        {!isDesktop ? (
          <div
            onClick={() => closePicker(false)}
            className="backdrop-enter fixed inset-0 z-[70] bg-ink-primary/35 backdrop-blur-[3px]"
          />
        ) : null}

        {/* Mobile bottom sheet / Desktop origin-aware portal popover */}
        <div
          ref={panelRef}
          role="dialog"
          aria-modal={!isDesktop}
          aria-label={title}
          tabIndex={-1}
          style={
            isDesktop && popoverPos
              ? {
                  top: popoverPos.top,
                  bottom: popoverPos.bottom,
                  left: popoverPos.left,
                  right: popoverPos.right,
                  minWidth: popoverPos.minWidth,
                  maxHeight: popoverPos.maxHeight,
                  transformOrigin: popoverPos.transformOrigin,
                }
              : undefined
          }
          className={
            isDesktop
              ? "popover-enter liquid-glass-sheet fixed z-[75] flex flex-col overflow-hidden rounded-2xl outline-none"
              : "sheet-enter liquid-glass-sheet fixed inset-x-0 bottom-0 z-[75] flex max-h-[82dvh] flex-col overflow-hidden rounded-t-[28px] border-b-0 outline-none"
          }
        >
          {/* Mobile grab handle + header */}
          {!isDesktop ? (
            <div className="shrink-0 border-b border-border-hairline/70 px-4 pt-2.5 pb-3">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-ink-primary/15" />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-ink-primary">
                  {title}
                </span>
                <button
                  type="button"
                  onClick={() => closePicker(true)}
                  aria-label="Close"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink-primary"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

          {customMode ? (
            <div className="space-y-3 p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-4">
              <p className="text-xs font-semibold text-ink-muted">
                {customPrompt}
              </p>
              <input
                ref={customInputRef}
                type="text"
                value={customDraft}
                onChange={(e) => setCustomDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitCustomValue(customDraft);
                  }
                }}
                placeholder="e.g. Shoe Maker, Video Editor, Solar Engineer"
                className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-white/85 px-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-primary focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomMode(false);
                    setCustomDraft("");
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-xl px-3 text-sm font-medium text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink-primary"
                >
                  Back to list
                </button>
                <button
                  type="button"
                  disabled={customDraft.trim().length < 2}
                  onClick={() => commitCustomValue(customDraft)}
                  className="liquid-cta-sheen inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover"
                >
                  Use this
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Search input */}
              {searchable ? (
                <div className="shrink-0 border-b border-border-hairline/70 p-2.5">
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted/70"
                    />
                    <input
                      ref={searchInputRef}
                      type="text"
                      role="combobox"
                      aria-expanded={open}
                      aria-controls={listboxId}
                      aria-activedescendant={
                        safeActiveIndex >= 0
                          ? `${listboxId}-option-${safeActiveIndex}`
                          : undefined
                      }
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActiveIndex(0);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          if (filteredOptions.length === 0) return;
                          const next =
                            (safeActiveIndex + 1) % filteredOptions.length;
                          setActiveIndex(next);
                          optionRefs.current[next]?.scrollIntoView({
                            block: "nearest",
                          });
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          if (filteredOptions.length === 0) return;
                          const next =
                            safeActiveIndex <= 0
                              ? filteredOptions.length - 1
                              : safeActiveIndex - 1;
                          setActiveIndex(next);
                          optionRefs.current[next]?.scrollIntoView({
                            block: "nearest",
                          });
                        } else if (e.key === "Home") {
                          if (filteredOptions.length === 0) return;
                          e.preventDefault();
                          setActiveIndex(0);
                          optionRefs.current[0]?.scrollIntoView({
                            block: "nearest",
                          });
                        } else if (e.key === "End") {
                          if (filteredOptions.length === 0) return;
                          e.preventDefault();
                          const last = filteredOptions.length - 1;
                          setActiveIndex(last);
                          optionRefs.current[last]?.scrollIntoView({
                            block: "nearest",
                          });
                        } else if (e.key === "Enter") {
                          e.preventDefault();
                          if (
                            safeActiveIndex >= 0 &&
                            filteredOptions[safeActiveIndex]
                          ) {
                            handleSelect(filteredOptions[safeActiveIndex].value);
                          } else if (
                            allowCustom &&
                            query.trim().length >= 2 &&
                            !exactMatchExists &&
                            filteredOptions.length === 0
                          ) {
                            commitCustomValue(query);
                          }
                        }
                      }}
                      placeholder={searchPlaceholder}
                      className="min-h-[40px] w-full rounded-xl border border-white/80 bg-white/70 pr-8 pl-9 text-base text-ink-primary placeholder:text-ink-muted/65 transition-[background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:border-brand-primary focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          setActiveIndex(0);
                        }}
                        aria-label="Clear search"
                        className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted/70 transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink-primary"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* Options list */}
              <div
                id={listboxId}
                role="listbox"
                className="flex-1 overflow-y-auto p-1.5 pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-1.5"
              >
                {allowCustom &&
                query.trim().length >= 2 &&
                !exactMatchExists ? (
                  <button
                    type="button"
                    onClick={() => commitCustomValue(query)}
                    className="mb-1 flex min-h-[42px] w-full items-center gap-2 rounded-xl bg-brand-primary-soft/85 px-3 py-2 text-left text-sm font-semibold text-brand-primary transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft"
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Use &ldquo;{query.trim()}&rdquo;
                    </span>
                  </button>
                ) : null}

                {filteredOptions.length === 0 ? (
                  <div className="px-3 py-6 text-center text-sm text-ink-muted">
                    No matching options
                  </div>
                ) : (
                  filteredOptions.map((opt, index) => {
                    const isSelected = opt.value === value;
                    const isActive = index === safeActiveIndex;
                    return (
                      <button
                        key={opt.value}
                        ref={(el) => {
                          optionRefs.current[index] = el;
                        }}
                        id={`${listboxId}-option-${index}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => handleSelect(opt.value)}
                        className={`flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-[transform,background-color,color] duration-100 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.99] ${
                          isSelected
                            ? isActive
                              ? "bg-brand-primary-soft text-brand-primary"
                              : "bg-brand-primary-soft/75 text-brand-primary"
                            : isActive
                              ? "bg-bg-subtle text-brand-navy"
                              : "text-ink-primary/85 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                        }`}
                      >
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block truncate text-sm ${
                              isSelected ? "font-semibold" : "font-medium"
                            }`}
                          >
                            {opt.label}
                          </span>
                          {opt.subtitle ? (
                            <span className="block truncate text-xs text-ink-muted">
                              {opt.subtitle}
                            </span>
                          ) : null}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          {opt.badge ? (
                            <span className="rounded-md bg-brand-primary-soft px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
                              {opt.badge}
                            </span>
                          ) : null}
                          {isSelected ? (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary/12 text-brand-primary">
                              <Check
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                                strokeWidth={2.5}
                              />
                            </span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })
                )}

                {allowCustom ? (
                  <div className="mt-1 border-t border-border-hairline/70 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCustomDraft(query.trim());
                        setCustomMode(true);
                      }}
                      className="flex min-h-[42px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-brand-primary transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Other: type your own</span>
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </>
    ) : null;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => {
          setOpen((prev) => {
            if (!prev) {
              const selectedIdx = options.findIndex((o) => o.value === value);
              setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
            }
            return !prev;
          });
        }}
        className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border bg-white/90 px-3.5 text-left text-base transition-[transform,border-color,box-shadow,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.985] focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:min-h-[44px] sm:text-sm ${
          open
            ? "border-brand-primary bg-white ring-3 ring-brand-primary/15"
            : "border-border-hairline [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-primary/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white"
        } ${triggerClassName ?? ""}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {leadingIcon ? (
            <span
              className={`shrink-0 transition-colors duration-150 ${
                open ? "text-brand-primary" : "text-ink-muted/70"
              }`}
            >
              {leadingIcon}
            </span>
          ) : null}
          <span
            className={`truncate ${
              displayLabel ? "font-medium text-ink-primary" : "text-ink-muted/70"
            }`}
          >
            {displayLabel || placeholder}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-ink-muted/70 transition-transform duration-150 ease-[var(--ease-out)] ${
            open ? "rotate-180 text-brand-primary" : ""
          }`}
        />
      </button>

      {mounted && portalContent ? createPortal(portalContent, document.body) : null}
    </div>
  );
}
