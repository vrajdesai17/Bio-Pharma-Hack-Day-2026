import type { Trial } from "./clinicaltrials";
import type { MissingInfoItem, PatientProfile, TrialMatch } from "./llm";

// Remembers past searches in this browser, so repeating the same condition + description shows the
// saved answer instead of paying for (and waiting on) the same LLM calls again. Like tracked trials,
// it never leaves the browser. Trials change over time, so the page always shows when a saved result
// was made and offers to run it again.
const STORAGE_KEY = "trial-compass:saved-searches";
const MAX_SEARCHES = 5;

export type MatchResult = { condition: string; profile: PatientProfile; stubbed: boolean };
export type EligibilityResults = { results: { trial: Trial; match: TrialMatch }[]; trialsConsidered: number };
export type SimplifyResult = { criteria: string[]; standard: string[]; simple: string[] };

export type SavedSearch = {
  key: string;
  result?: MatchResult;
  eligibility?: EligibilityResults;
  resultsAt?: number;
  // Per-trial extras, keyed by NCT ID.
  simplified?: Record<string, SimplifyResult>;
  missingInfo?: Record<string, MissingInfoItem[]>;
};

// Ignores case and extra spaces. Any other change to the text counts as a new search.
export function searchKey(condition: string, profileText: string): string {
  const clean = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  return JSON.stringify([clean(condition), clean(profileText)]);
}

function readAll(): SavedSearch[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getSavedSearch(key: string): SavedSearch | undefined {
  return readAll().find((s) => s.key === key);
}

// Merges `changes` into the saved search and moves it to the front; the oldest ones drop off the end.
export function saveSearch(key: string, changes: Omit<SavedSearch, "key">): void {
  const all = readAll();
  const existing = all.find((s) => s.key === key);
  const next = [{ ...existing, ...changes, key }, ...all.filter((s) => s.key !== key)].slice(0, MAX_SEARCHES);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: the search still works, it just isn't remembered.
  }
}
