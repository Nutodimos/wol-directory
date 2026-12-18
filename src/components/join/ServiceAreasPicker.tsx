"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { LAGOS_SERVICE_AREAS, PRIMARY_LAGOS_AREAS } from "@/lib/constants";

interface ServiceAreasPickerProps {
  id?: string;
  selected: string[];
  onChange: (areas: string[]) => void;
  error?: string;
}

export function ServiceAreasPicker({
  id = "service-areas-picker",
  selected,
  onChange,
  error,
}: ServiceAreasPickerProps) {
  const [customArea, setCustomArea] = useState("");
  const [showAllAreas, setShowAllAreas] = useState(false);

  const primarySet = new Set<string>(PRIMARY_LAGOS_AREAS);
  const allAreaSet = new Set<string>(LAGOS_SERVICE_AREAS);

  const extraSelected = selected.filter((area) => !primarySet.has(area));
  const customSelected = selected.filter((area) => !allAreaSet.has(area));

  const visibleAreas = showAllAreas
    ? [...LAGOS_SERVICE_AREAS, ...customSelected]
    : [...PRIMARY_LAGOS_AREAS, ...extraSelected];

  const hiddenCount = LAGOS_SERVICE_AREAS.length - PRIMARY_LAGOS_AREAS.length;

  function toggleArea(area: string) {
    if (selected.includes(area)) {
      onChange(selected.filter((item) => item !== area));
    } else if (selected.length < 12) {
      onChange([...selected, area]);
    }
  }

  function addCustomArea() {
    const trimmed = customArea.trim();
    if (!trimmed || trimmed.length < 2) return;
    const alreadyExists = selected.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!alreadyExists && selected.length < 12) {
      onChange([...selected, trimmed]);
    }
    setCustomArea("");
  }

  return (
    <div
      id={id}
      tabIndex={-1}
      className="space-y-3 focus:outline-none"
    >
      <div className="flex flex-wrap gap-2">
        {visibleAreas.map((area) => {
          const isSelected = selected.includes(area);
          return (
            <button
              key={area}
              type="button"
              onClick={() => toggleArea(area)}
              aria-pressed={isSelected}
              className={`inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-left text-sm font-medium break-words transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                isSelected
                  ? "border-brand-navy bg-brand-navy text-white"
                  : "border-border-hairline bg-bg-surface text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
              }`}
            >
              {isSelected ? <Check className="h-4 w-4 shrink-0" /> : null}
              <span className="min-w-0 break-words">{area}</span>
            </button>
          );
        })}
      </div>

      {hiddenCount > 0 ? (
        <div>
          <button
            type="button"
            onClick={() => setShowAllAreas((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
          >
            {showAllAreas ? (
              <>
                <ChevronUp className="h-4 w-4" />
                <span>Hide extra areas</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                <span>Show more areas</span>
              </>
            )}
          </button>
        </div>
      ) : null}

      <div className="flex gap-2">
        <input
          type="text"
          value={customArea}
          onChange={(e) => setCustomArea(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustomArea();
            }
          }}
          aria-label="Add another service area"
          placeholder="Add another area (e.g. Festac)"
          className="min-h-[44px] w-full min-w-0 flex-1 rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-brand-navy placeholder:text-ink-muted/70 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
        />
        <button
          type="button"
          onClick={addCustomArea}
          disabled={customArea.trim().length < 2 || selected.length >= 12}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
        >
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
