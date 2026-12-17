"use client";

import { useCallback, useEffect, useState } from "react";

const SHORTLIST_STORAGE_KEY = "kingdomlink-shortlist-v1";
const SHORTLIST_EVENT = "kingdomlink:shortlist-change";

function readShortlistIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function writeShortlistIds(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(SHORTLIST_EVENT));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function useShortlist() {
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    setSavedIds(readShortlistIds());

    function handleSync() {
      setSavedIds(readShortlistIds());
    }

    window.addEventListener("storage", handleSync);
    window.addEventListener(SHORTLIST_EVENT, handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(SHORTLIST_EVENT, handleSync);
    };
  }, []);

  const isSaved = useCallback(
    (profileId: string) => savedIds.includes(profileId),
    [savedIds],
  );

  const toggleSaved = useCallback((profileId: string) => {
    const current = readShortlistIds();
    const exists = current.includes(profileId);
    const next = exists
      ? current.filter((id) => id !== profileId)
      : [profileId, ...current].slice(0, 20);
    writeShortlistIds(next);
    setSavedIds(next);
    return !exists;
  }, []);

  const removeSaved = useCallback((profileId: string) => {
    const current = readShortlistIds();
    const next = current.filter((id) => id !== profileId);
    writeShortlistIds(next);
    setSavedIds(next);
  }, []);

  const clearSaved = useCallback(() => {
    writeShortlistIds([]);
    setSavedIds([]);
  }, []);

  return {
    savedIds,
    savedCount: savedIds.length,
    isSaved,
    toggleSaved,
    removeSaved,
    clearSaved,
  };
}
