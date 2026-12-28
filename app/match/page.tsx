"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { PatientProfile, TrialMatch, MissingInfoItem } from "@/lib/llm";
import type { Trial, TrialLocation } from "@/lib/clinicaltrials";
import { snapshotFromTrial } from "@/lib/trialDiff";
import { trackTrial, getTrackedTrials } from "@/lib/tracking";
import {
  getSavedSearch,
  saveSearch,
  searchKey,
  type EligibilityResults,
  type MatchResult,
  type SimplifyResult,
} from "@/lib/matchCache";
import { HelpLink } from "@/components/HelpLink";
import { findNearbyLocation, applyTrialFilters, DEFAULT_FILTERS, type TrialFilters } from "@/lib/trialFilters";

function formatLocation(loc: TrialLocation): string {
  return [loc.city, loc.state || loc.country].filter(Boolean).join(", ");
}

const VERDICT_META: Record<TrialMatch["verdict"], { label: string; color: string }> = {
  PASS: { label: "Likely match", color: "#15803d" },
  UNKNOWN: { label: "Possible match", color: "#f59e0b" },
  FAIL: { label: "Unlikely match", color: "#e11d48" },
};

const CRITERION_STATUS_META: Record<TrialMatch["criteria"][number]["status"], { label: string; color: string }> = {
  met: { label: "Met", color: "#15803d" },
  not_met: { label: "Not met", color: "#e11d48" },
  unknown: { label: "Unknown", color: "#94a3b8" },
};

const PROFILE_FIELD_LABELS: Record<keyof PatientProfile, string> = {
  age: "Age",
  diagnosis: "Diagnosis",
  stage: "Stage",
  priorTreatments: "Prior treatments",
  biomarkers: "Biomarkers",
  comorbidities: "Comorbidities",
  location: "Location",
};

function formatFieldValue(value: PatientProfile[keyof PatientProfile]): string {
  if (value === null) return "not mentioned";
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : "not mentioned";
  return String(value);
}

// Rounded pill for the actions on a trial card; filled in while the section it opens is showing.
function actionPill(active: boolean): string {
  return `rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 motion-reduce:transition-none ${
    active
      ? "border-teal-800 bg-teal-800 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-teal-950"
      : "border-teal-200 bg-teal-50 text-teal-900 hover:border-teal-400 hover:bg-teal-100 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-100 dark:hover:bg-teal-900/50"
  }`;
}

type LanguageMode = "original" | "standard" | "simple";
type CacheEntry<T> = T | "loading" | "error";

function resolveText(mode: LanguageMode, originalText: string, cache: CacheEntry<SimplifyResult> | undefined): string {
  if (mode === "original" || !cache || cache === "loading" || cache === "error") return originalText;
  const idx = cache.criteria.indexOf(originalText);
  if (idx === -1) return originalText;
  return mode === "simple" ? cache.simple[idx] : cache.standard[idx];
}

function MatchForm() {
  const searchParams = useSearchParams();
  const [condition, setCondition] = useState(searchParams.get("condition") ?? "");
  const [profile, setProfile] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackedIds, setTrackedIds] = useState<Set<string>>(
    () => new Set(getTrackedTrials().map((t) => t.nctId))
  );

  function handleTrack(trial: Trial, forCondition: string) {
    trackTrial(trial.nctId, forCondition, snapshotFromTrial(trial, new Date().toISOString()));
    setTrackedIds((prev) => new Set(prev).add(trial.nctId));
  }

  // The text the current results are for. The form can be edited afterwards, so it isn't reliable.
  const [submittedText, setSubmittedText] = useState("");
  const [eligibility, setEligibility] = useState<EligibilityResults | null>(null);
  const [fromSaved, setFromSaved] = useState(false);
  // When the current results arrived. Date filters ("updated recently", "started recently")
  // measure from this fixed time, so re-renders don't shift the cutoff.
  const [resultsAt, setResultsAt] = useState(0);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [eligibilityError, setEligibilityError] = useState<string | null>(null);
  const [expandedTrials, setExpandedTrials] = useState<Set<string>>(new Set());
  const [expandedArguments, setExpandedArguments] = useState<Set<string>>(new Set());
  const [expandedCriteria, setExpandedCriteria] = useState<Set<string>>(new Set());
  const [expandedMissingInfo, setExpandedMissingInfo] = useState<Set<string>>(new Set());
  const [languageMode, setLanguageMode] = useState<Record<string, LanguageMode>>({});
  const [simplifiedCache, setSimplifiedCache] = useState<Record<string, CacheEntry<SimplifyResult>>>({});
  const [missingInfoCache, setMissingInfoCache] = useState<Record<string, CacheEntry<MissingInfoItem[]>>>({});
  const [filters, setFilters] = useState<TrialFilters>(DEFAULT_FILTERS);

  function toggleInSet(set: Set<string>, setSet: (s: Set<string>) => void, key: string) {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSet(next);
  }

  async function selectLanguage(nctId: string, mode: LanguageMode, trial: Trial, criteria: TrialMatch["criteria"]) {
    setLanguageMode((prev) => ({ ...prev, [nctId]: mode }));
    if (mode === "original" || simplifiedCache[nctId]) return;
    setSimplifiedCache((prev) => ({ ...prev, [nctId]: "loading" }));
    try {
      const res = await fetch("/api/trial-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "simplify",
          trial: { title: trial.title, eligibilityCriteria: trial.eligibilityCriteria },
          criteria,
        }),
      });
      if (!res.ok) throw new Error();
      const data: SimplifyResult = await res.json();
      if (result) {
        const key = searchKey(result.condition, submittedText);
        saveSearch(key, { simplified: { ...getSavedSearch(key)?.simplified, [nctId]: data } });
      }
      setSimplifiedCache((prev) => ({ ...prev, [nctId]: data }));
    } catch {
      setSimplifiedCache((prev) => ({ ...prev, [nctId]: "error" }));
    }
  }

  async function toggleMissingInfo(
    nctId: string,
    trial: Trial,
    criteria: TrialMatch["criteria"],
    patientProfile: PatientProfile | null | undefined
  ) {
    const wasExpanded = expandedMissingInfo.has(nctId);
    toggleInSet(expandedMissingInfo, setExpandedMissingInfo, nctId);
    if (wasExpanded || missingInfoCache[nctId] || !patientProfile) return;

    setMissingInfoCache((prev) => ({ ...prev, [nctId]: "loading" }));
    try {
      const res = await fetch("/api/trial-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "missing_info",
          trial: { title: trial.title, eligibilityCriteria: trial.eligibilityCriteria },
          criteria,
          profile: patientProfile,
        }),
      });
      if (!res.ok) throw new Error();
      const data: { items: MissingInfoItem[] } = await res.json();
      if (result) {
        const key = searchKey(result.condition, submittedText);
        saveSearch(key, { missingInfo: { ...getSavedSearch(key)?.missingInfo, [nctId]: data.items } });
      }
      setMissingInfoCache((prev) => ({ ...prev, [nctId]: data.items }));
    } catch {
      setMissingInfoCache((prev) => ({ ...prev, [nctId]: "error" }));
    }
  }

  const canSubmit = condition.trim().length > 0 && profile.trim().length > 0 && !loading && !eligibilityLoading;

  async function extractPatientProfile() {
    const profileText = profile.trim();
    const key = searchKey(condition, profileText);
    // Clear the last search first, so one patient's results never show under another's profile.
    setResult(null);
    setEligibility(null);
    setEligibilityError(null);
    setError(null);
    setSubmittedText(profileText);

    const saved = getSavedSearch(key)?.result;
    if (saved) {
      setResult(saved);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ condition: condition.trim(), profileText }),
      });
      if (!res.ok) throw new Error();
      const data: MatchResult = await res.json();
      setResult(data);
      if (!data.stubbed) saveSearch(key, { result: data });
    } catch {
      setError("Something went wrong extracting your profile. Try again.");
    } finally {
      setLoading(false);
    }
  }

  // Shows the saved results for this search if there are any. `runAgain` skips them.
  async function findMatchingTrials(runAgain: boolean) {
    if (!result || result.stubbed) return;
    const key = searchKey(result.condition, submittedText);
    const saved = runAgain ? undefined : getSavedSearch(key);
    if (saved?.eligibility) {
      setEligibility(saved.eligibility);
      setResultsAt(saved.resultsAt ?? 0);
      setSimplifiedCache(saved.simplified ?? {});
      setMissingInfoCache(saved.missingInfo ?? {});
      setFromSaved(true);
      return;
    }

    setEligibilityLoading(true);
    setEligibilityError(null);
    try {
      const res = await fetch("/api/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ condition: result.condition, profileText: submittedText, profile: result.profile }),
      });
      if (!res.ok) throw new Error();
      const data: EligibilityResults = await res.json();
      const now = Date.now();
      setEligibility(data);
      setResultsAt(now);
      setSimplifiedCache({});
      setMissingInfoCache({});
      setFromSaved(false);
      saveSearch(key, { eligibility: data, resultsAt: now, simplified: {}, missingInfo: {} });
    } catch {
      setEligibilityError("Something went wrong checking trial eligibility. Try again.");
    } finally {
      setEligibilityLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-16">
      <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200">
          ← Back
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/help" className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200">
            Help
          </Link>
          <Link href="/tracked" className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200">
            Tracked trials →
          </Link>
        </div>
      </div>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-teal-950 dark:text-teal-50">
        Find trials that match you
      </h1>
      <p className="mt-2 text-teal-900/60 dark:text-teal-200/60">
        Describe yourself in your own words. We&apos;ll check what you say against the actual
        eligibility criteria of real trials, and show you exactly why each one matched or
        didn&apos;t.
      </p>

      <p className="mt-4 rounded-xl border-l-2 border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500 dark:bg-amber-950/30 dark:text-amber-200">
        This is AI-assisted information, not medical advice. Match results can be wrong or
        incomplete. Always confirm eligibility with your doctor or the trial&apos;s own study team
        before acting on anything shown here.
      </p>

      <form
        className="mt-8 flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSubmit) extractPatientProfile();
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-teal-950/85 dark:text-teal-100/85">Condition</span>
          <input
            type="text"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            placeholder="e.g. pancreatic cancer"
            className="rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-base text-teal-950 outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-50 dark:focus:ring-teal-900/50"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-teal-950/85 dark:text-teal-100/85">
            Tell us about your situation
          </span>
          <textarea
            value={profile}
            onChange={(e) => setProfile(e.target.value)}
            rows={6}
            placeholder="e.g. I'm 62, diagnosed with stage 3 pancreatic cancer, had one round of chemo (FOLFIRINOX), no diabetes, based in Boston."
            className="resize-none rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-base text-teal-950 outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-50 dark:focus:ring-teal-900/50"
          />
          <span className="text-xs text-teal-900/40 dark:text-teal-300/40">
            Age, diagnosis details, stage, prior treatments, and anything else you think matters.
            Plain language is fine.
          </span>
        </label>

        <button
          type="submit"
          disabled={!canSubmit}
          className="self-start rounded-full bg-teal-800 px-6 py-3 font-medium text-white shadow-sm transition-all hover:bg-teal-900 hover:shadow-md active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-teal-400 dark:text-teal-950 dark:hover:bg-teal-300"
        >
          {loading ? "Extracting…" : "Find my matches"}
        </button>
      </form>

      {error && <p className="mt-6 text-sm text-red-600 dark:text-red-400">{error}</p>}

      {result && (
        <div className="mt-8 rounded-2xl border border-teal-100 bg-white/70 p-5 shadow-sm dark:border-teal-900/40 dark:bg-teal-950/20">
          {result.stubbed ? (
            <>
              <p className="text-sm font-medium text-teal-950/85 dark:text-teal-100/85">
                LLM not configured yet
              </p>
              <p className="mt-2 text-sm text-teal-900/60 dark:text-teal-200/60">
                No <code>OPENAI_API_KEY</code> is set, so the profile below is an empty
                placeholder. The request path is wired up and ready, it just has nothing to call.
              </p>
            </>
          ) : (
            <p className="text-sm font-medium text-teal-950/85 dark:text-teal-100/85">
              Structured profile for {result.condition}
            </p>
          )}
          <dl className="mt-3 flex flex-col gap-2">
            {(Object.keys(PROFILE_FIELD_LABELS) as (keyof PatientProfile)[]).map((key) => (
              <div key={key} className="flex gap-2 text-sm">
                <dt className="w-36 shrink-0 text-teal-900/60 dark:text-teal-200/60">
                  {PROFILE_FIELD_LABELS[key]}
                </dt>
                <dd className="text-teal-950 dark:text-teal-100">
                  {formatFieldValue(result.profile[key])}
                </dd>
              </div>
            ))}
          </dl>

          {!result.stubbed && (
            <button
              onClick={() => findMatchingTrials(false)}
              disabled={eligibilityLoading}
              className="mt-5 rounded-full bg-teal-800 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-teal-900 hover:shadow-md active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-teal-400 dark:text-teal-950 dark:hover:bg-teal-300"
            >
              {eligibilityLoading ? "Checking trials…" : "See matching trials →"}
            </button>
          )}
        </div>
      )}

      {eligibilityError && (
        <p className="mt-6 text-sm text-red-600 dark:text-red-400">{eligibilityError}</p>
      )}
      </div>

      {eligibility && (
        <div className="mt-8">
          <h2 className="text-sm font-medium text-teal-900/60 dark:text-teal-200/60">
            Trial matches
          </h2>
          <p className="mt-0.5 text-xs text-teal-900/40 dark:text-teal-300/40">
            Based on the {eligibility.trialsConsidered} recruiting trials for this condition. Each was
            argued for and against by two independent agents, then judged against the trial&apos;s
            own eligibility criteria. AI-generated, so verify with your care team before acting on any
            result below. Confidence reflects how sure the judge is in <em>this assessment</em>, not
            the odds of enrolling or a treatment working.
          </p>
          {fromSaved && (
            <p className="mt-2 text-xs text-teal-900/60 dark:text-teal-200/60">
              Saved result from {new Date(resultsAt).toLocaleString()}. Trials may have changed since.{" "}
              <button
                onClick={() => findMatchingTrials(true)}
                disabled={eligibilityLoading}
                className="underline hover:text-teal-700 disabled:opacity-40 dark:hover:text-teal-100"
              >
                {eligibilityLoading ? "Checking trials…" : "Run again"}
              </button>
            </p>
          )}

          {(() => {
            const patientLocation = result?.profile.location ?? null;
            const filtered = applyTrialFilters(eligibility.results, filters, patientLocation, resultsAt);
            return (
              <>
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-teal-100 bg-white/60 p-3 text-xs dark:border-teal-900/40 dark:bg-teal-950/20">
                  <label className="flex items-center gap-1.5">
                    Confidence
                    <select
                      value={filters.confidence}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, confidence: e.target.value as TrialFilters["confidence"] }))
                      }
                      className="rounded-md border border-teal-200 bg-white px-1.5 py-1 dark:border-teal-800/60 dark:bg-teal-950/40"
                    >
                      <option value="all">All</option>
                      <option value="highMedium">High + Medium (≥50%)</option>
                      <option value="high">High only (≥75%)</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5">
                    Recruitment
                    <select
                      value={filters.recruitment}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, recruitment: e.target.value as TrialFilters["recruitment"] }))
                      }
                      className="rounded-md border border-teal-200 bg-white px-1.5 py-1 dark:border-teal-800/60 dark:bg-teal-950/40"
                    >
                      <option value="all">All</option>
                      <option value="recruiting">Recruiting</option>
                      <option value="notYetRecruiting">Not yet recruiting</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5">
                    Updated within
                    <select
                      value={filters.recentUpdate}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, recentUpdate: e.target.value as TrialFilters["recentUpdate"] }))
                      }
                      className="rounded-md border border-teal-200 bg-white px-1.5 py-1 dark:border-teal-800/60 dark:bg-teal-950/40"
                    >
                      <option value="any">Any time</option>
                      <option value="30">30 days</option>
                      <option value="90">90 days</option>
                      <option value="180">180 days</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5">
                    Study start
                    <select
                      value={filters.studyStart}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, studyStart: e.target.value as TrialFilters["studyStart"] }))
                      }
                      className="rounded-md border border-teal-200 bg-white px-1.5 py-1 dark:border-teal-800/60 dark:bg-teal-950/40"
                    >
                      <option value="any">Any time</option>
                      <option value="30">Within 30 days</option>
                      <option value="90">Within 90 days</option>
                      <option value="started">Already started</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={filters.nearbyOnly}
                      disabled={!patientLocation}
                      onChange={(e) => setFilters((f) => ({ ...f, nearbyOnly: e.target.checked }))}
                    />
                    Has a nearby site{!patientLocation && " (no location given)"}
                  </label>

                  {filters !== DEFAULT_FILTERS && (
                    <button
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="text-teal-800/70 underline hover:text-teal-700 dark:text-teal-300/70 dark:hover:text-teal-100"
                    >
                      Reset filters
                    </button>
                  )}
                </div>

                <p className="mt-2 text-xs text-teal-900/40 dark:text-teal-300/40">
                  Showing {filtered.length} of {eligibility.results.length} trials
                </p>

                <ul className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filtered.map(({ trial, match }) => {
                    const meta = VERDICT_META[match.verdict];
                    const nearby = findNearbyLocation(patientLocation, trial.locations);
              const mode = languageMode[trial.nctId] ?? "original";
              const langCache = simplifiedCache[trial.nctId];
              const missingInfo = missingInfoCache[trial.nctId];
              const showArguments = expandedArguments.has(trial.nctId);
              return (
                <li
                  key={trial.nctId}
                  className="rounded-2xl border border-teal-100 bg-white/70 p-5 shadow-sm dark:border-teal-900/40 dark:bg-teal-950/20"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-xs font-medium">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="text-teal-950/85 dark:text-teal-100/85">{meta.label}</span>
                      <HelpLink entry="whyUnknown" />
                    </span>
                    <span className="flex items-center gap-1 text-xs text-teal-900/60 dark:text-teal-200/60">
                      {match.confidence}% confidence
                      <HelpLink entry="whatConfidenceMeans" />
                    </span>
                  </div>
                  {match.verdictAdjusted && (
                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      Adjusted from the judge&apos;s original verdict because it didn&apos;t logically
                      follow from its own criterion-by-criterion breakdown below.
                    </p>
                  )}

                  <h3 className="mt-2 font-medium text-teal-950 dark:text-teal-50">{trial.title}</h3>

                  <div className="mt-3 flex flex-col gap-1.5 text-sm">
                    <p className={`text-teal-950/70 dark:text-teal-100/70 ${showArguments ? "" : "line-clamp-3"}`}>
                      <span className="font-medium text-green-700 dark:text-green-400">FOR: </span>
                      {match.forArgument}
                    </p>
                    <p className={`text-teal-950/70 dark:text-teal-100/70 ${showArguments ? "" : "line-clamp-3"}`}>
                      <span className="font-medium text-rose-600 dark:text-rose-400">AGAINST: </span>
                      {match.againstArgument}
                    </p>
                    <button
                      onClick={() => toggleInSet(expandedArguments, setExpandedArguments, trial.nctId)}
                      aria-expanded={showArguments}
                      className="self-start text-xs text-teal-800/70 underline hover:text-teal-700 dark:text-teal-300/70 dark:hover:text-teal-100"
                    >
                      {showArguments ? "Show less" : "Read both arguments in full"}
                    </button>
                    <p className="text-teal-950/85 dark:text-teal-100">
                      <span className="font-medium">JUDGE: </span>
                      {match.reasoning}
                      <span className="ml-1 inline-flex align-middle">
                        <HelpLink entry="howForAgainstJudgeWorks" />
                      </span>
                    </p>
                  </div>

                  <p className="mt-2 flex items-center gap-1 text-xs text-teal-900/60 dark:text-teal-200/60">
                    Evidence coverage: {match.evidenceCoverage.checkable}/{match.evidenceCoverage.total} criteria
                    checkable from what you said
                    <HelpLink entry="howSourcesShown" />
                  </p>

                  <div className="mt-3 flex items-center gap-1 text-xs">
                    {(["original", "standard", "simple"] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => selectLanguage(trial.nctId, m, trial, match.criteria)}
                        className={`rounded-full px-2.5 py-1 capitalize transition-colors ${
                          mode === m
                            ? "bg-teal-800 text-white dark:bg-teal-400 dark:text-teal-950"
                            : "text-teal-900/60 hover:bg-teal-100 dark:text-teal-200/60 dark:hover:bg-teal-900/40"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                    {langCache === "loading" && <span className="text-teal-900/40 dark:text-teal-300/40">Rewriting…</span>}
                    {langCache === "error" && <span className="text-rose-600 dark:text-rose-400">Couldn&apos;t rewrite, showing original</span>}
                  </div>

                  <blockquote className="mt-2 border-l-2 border-teal-200 pl-3 text-sm italic text-teal-900/60 dark:border-teal-800/60 dark:text-teal-200/60">
                    &ldquo;{resolveText(mode, match.citedCriteria, langCache)}&rdquo;
                  </blockquote>
                  {!match.citationVerified && (
                    <p className="mt-1.5 pl-3 text-xs text-rose-600 dark:text-rose-400">
                      Could not automatically verify this quote appears in the trial&apos;s
                      criteria text. Check the full criteria below before relying on it.
                    </p>
                  )}

                  <div className="mt-3 text-sm">
                    {trial.locations.length === 0 ? (
                      <span className="text-teal-900/40 dark:text-teal-300/40">
                        No site location data available for this trial.
                      </span>
                    ) : nearby ? (
                      <span className="font-medium text-teal-700 dark:text-teal-400">
                        Has a site near &ldquo;{patientLocation}&rdquo;: {formatLocation(nearby)}
                      </span>
                    ) : (
                      <span className="text-teal-900/60 dark:text-teal-200/60">
                        {trial.locations.length} site{trial.locations.length === 1 ? "" : "s"}
                        {patientLocation && `, none matching "${patientLocation}"`}
                      </span>
                    )}
                    <p className="mt-1 text-xs text-teal-900/40 dark:text-teal-300/40">
                      {trial.locations.slice(0, 6).map(formatLocation).join(" · ")}
                      {trial.locations.length > 6 && ` +${trial.locations.length - 6} more`}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-teal-100 pt-4 dark:border-teal-900/40">
                    <a
                      href={trial.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={actionPill(false)}
                    >
                      View on ClinicalTrials.gov ↗
                    </a>
                    <button
                      onClick={() => toggleInSet(expandedTrials, setExpandedTrials, trial.nctId)}
                      aria-expanded={expandedTrials.has(trial.nctId)}
                      className={actionPill(expandedTrials.has(trial.nctId))}
                    >
                      Full criteria {expandedTrials.has(trial.nctId) ? "▴" : "▾"}
                    </button>
                    <button
                      onClick={() => toggleInSet(expandedCriteria, setExpandedCriteria, trial.nctId)}
                      aria-expanded={expandedCriteria.has(trial.nctId)}
                      className={actionPill(expandedCriteria.has(trial.nctId))}
                    >
                      Rule-by-rule check {expandedCriteria.has(trial.nctId) ? "▴" : "▾"}
                    </button>
                    <button
                      onClick={() => toggleMissingInfo(trial.nctId, trial, match.criteria, result?.profile)}
                      aria-expanded={expandedMissingInfo.has(trial.nctId)}
                      className={actionPill(expandedMissingInfo.has(trial.nctId))}
                    >
                      What&apos;s still missing? {expandedMissingInfo.has(trial.nctId) ? "▴" : "▾"}
                    </button>
                    {trackedIds.has(trial.nctId) ? (
                      <span className="px-3 py-1.5 text-xs font-medium text-teal-700 dark:text-teal-400">✓ Tracking</span>
                    ) : (
                      <button
                        onClick={() => handleTrack(trial, result?.condition ?? condition)}
                        className={actionPill(false)}
                      >
                        + Track this trial
                      </button>
                    )}
                  </div>

                  {expandedMissingInfo.has(trial.nctId) && (
                    <div className="mt-3 rounded-lg bg-teal-50/70 p-3 dark:bg-teal-950/30">
                      {missingInfo === "loading" && (
                        <p className="text-xs text-teal-900/40 dark:text-teal-300/40">Checking what matters most…</p>
                      )}
                      {missingInfo === "error" && (
                        <p className="text-xs text-rose-600 dark:text-rose-400">Couldn&apos;t load this. Try again.</p>
                      )}
                      {Array.isArray(missingInfo) && missingInfo.length === 0 && (
                        <p className="text-xs text-teal-900/60 dark:text-teal-200/60">
                          Nothing unknown here stands out as especially critical to this assessment.
                        </p>
                      )}
                      {Array.isArray(missingInfo) && missingInfo.length > 0 && (
                        <>
                          <p className="text-xs font-medium text-teal-950/85 dark:text-teal-100/85">
                            Here&apos;s what we still need to know:
                          </p>
                          <ul className="mt-1.5 flex flex-col gap-1.5">
                            {missingInfo.map((item, i) => (
                              <li key={i} className="text-xs text-teal-950/70 dark:text-teal-200/70">
                                <span className="font-medium text-teal-950/85 dark:text-teal-100/85">
                                  {item.criterion}:
                                </span>{" "}
                                {item.whyItMatters}
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  )}

                  {expandedTrials.has(trial.nctId) && (
                    <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg bg-teal-50/70 p-3 font-sans text-xs text-teal-950/70 dark:bg-teal-950/30 dark:text-teal-100/70">
                      {trial.eligibilityCriteria || "No eligibility criteria text is available for this trial."}
                    </pre>
                  )}

                  {expandedCriteria.has(trial.nctId) && (
                    <ul className="mt-3 flex flex-col gap-2 rounded-lg bg-teal-50/70 p-3 dark:bg-teal-950/30">
                      {match.criteria.length === 0 ? (
                        <li className="text-xs text-teal-900/60 dark:text-teal-200/60">
                          The judge didn&apos;t break this trial into individual criteria.
                        </li>
                      ) : (
                        match.criteria.map((c, i) => {
                          const statusMeta = CRITERION_STATUS_META[c.status];
                          return (
                            <li key={i} className="flex items-start gap-2 text-xs">
                              <span
                                className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: statusMeta.color }}
                              />
                              <span>
                                <span className="font-medium text-teal-950/85 dark:text-teal-100/85">
                                  {statusMeta.label}:
                                </span>{" "}
                                <span className="text-teal-950/70 dark:text-teal-200/70">
                                  {resolveText(mode, c.criterion, langCache)}
                                </span>
                              </span>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  )}
                </li>
              );
                  })}
                </ul>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}

export default function MatchPage() {
  return (
    <Suspense>
      <MatchForm />
    </Suspense>
  );
}
