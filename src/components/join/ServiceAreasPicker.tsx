"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { LAGOS_SERVICE_AREAS, PRIMARY_LAGOS_AREAS } from "@/lib/constants";

interface ServiceAreasPickerProps {
  selected: string[];
  onChange: (areas: string[]) => void;
  error?: string;
}

export function ServiceAreasPicker({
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
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {visibleAreas.map((area) => {
          const isSelected = selected.includes(area);
          return (
            <button
              key={area}
              type="button"
              onClick={() => toggleArea(area)}
              aria-pressed={isSelected}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-transform duration-150 ease-out active:scale-[0.97] ${
                isSelected
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {isSelected ? <Check className="h-4 w-4 shrink-0" /> : null}
              <span>{area}</span>
            </button>
          );
        })}
      </div>

      {hiddenCount > 0 ? (
        <div>
          <button
            type="button"
            onClick={() => setShowAllAreas((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand-primary hover:bg-slate-100"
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
          placeholder="Add another area (e.g. Festac)"
          className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none sm:text-sm"
        />
        <button
          type="button"
          onClick={addCustomArea}
          disabled={customArea.trim().length < 2 || selected.length >= 12}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-transform duration-150 ease-out hover:bg-slate-50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
