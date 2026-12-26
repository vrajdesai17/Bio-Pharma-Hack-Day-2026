"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { TrialSnapshot, TrialChange } from "@/lib/trialDiff";

const STORAGE_KEY = "trial-compass:tracked-trials";
// localStorage only fires "storage" events in OTHER tabs, so writes in this tab announce
// themselves with this event to keep components in sync.
const CHANGE_EVENT = "trial-compass:tracked-trials-changed";

export type ChangeFeedEntry = {
  checkedAt: string;
  changes: (TrialChange & { message: string })[];
  simulated: boolean;
};

export type TrackedTrial = {
  nctId: string;
  condition: string;
  snapshot: TrialSnapshot;
  history: ChangeFeedEntry[];
};

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function parseTrackedTrials(raw: string | null): TrackedTrial[] {
  try {
    return raw ? (JSON.parse(raw) as TrackedTrial[]) : [];
  } catch {
    return [];
  }
}

export function getTrackedTrials(): TrackedTrial[] {
  if (!isBrowser()) return [];
  return parseTrackedTrials(window.localStorage.getItem(STORAGE_KEY));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

// React hook: the tracked trials, kept in sync with localStorage. The snapshot is the raw
// string (stable between reads, unlike a freshly parsed array); the server snapshot is null
// because localStorage doesn't exist there, so the first render matches the server's HTML.
export function useTrackedTrials(): TrackedTrial[] {
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(STORAGE_KEY),
    () => null
  );
  return useMemo(() => parseTrackedTrials(raw), [raw]);
}

function saveTrackedTrials(items: TrackedTrial[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function isTracked(nctId: string): boolean {
  return getTrackedTrials().some((t) => t.nctId === nctId);
}

export function trackTrial(nctId: string, condition: string, snapshot: TrialSnapshot): void {
  const items = getTrackedTrials();
  if (items.some((t) => t.nctId === nctId)) return;
  items.push({ nctId, condition, snapshot, history: [] });
  saveTrackedTrials(items);
}

export function untrackTrial(nctId: string): void {
  saveTrackedTrials(getTrackedTrials().filter((t) => t.nctId !== nctId));
}

export function recordCheck(nctId: string, newSnapshot: TrialSnapshot, entry: ChangeFeedEntry): void {
  const items = getTrackedTrials();
  const item = items.find((t) => t.nctId === nctId);
  if (!item) return;
  item.snapshot = newSnapshot;
  if (entry.changes.length > 0) item.history.unshift(entry);
  saveTrackedTrials(items);
}
