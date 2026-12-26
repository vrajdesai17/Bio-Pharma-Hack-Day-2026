"use client";

import { useMemo, useState } from "react";

// Only the fields this component shows: the server page strips the rest (eligibility text,
// locations) so they aren't serialized into the client payload.
export type ExplorerTrial = {
  nctId: string;
  title: string;
  status: string;
  phases: string[];
  briefSummary: string;
  url: string;
};

const PHASE_ORDER = ["EARLY_PHASE1", "PHASE1", "PHASE2", "PHASE3", "PHASE4", "NA"];
const PHASE_LABEL: Record<string, string> = {
  EARLY_PHASE1: "Early phase 1",
  PHASE1: "Phase 1",
  PHASE2: "Phase 2",
  PHASE3: "Phase 3",
  PHASE4: "Phase 4",
  NA: "Not applicable",
};
const PHASE_COLOR = ["#bbf1d6", "#7ee3b0", "#34d399", "#059669", "#065f46", "#8ba397"];

// A trial with no listed phase counts as "NA", the same rule the phase chart uses.
function phasesOf(trial: ExplorerTrial): string[] {
  return trial.phases.length > 0 ? trial.phases : ["NA"];
}

export function TrialExplorer({
  trials,
  totalRecruiting,
}: {
  trials: ExplorerTrial[];
  totalRecruiting: number;
}) {
  const [phase, setPhase] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const phaseCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const trial of trials) {
      for (const p of phasesOf(trial)) counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    return counts;
  }, [trials]);
  const maxPhaseCount = Math.max(1, ...phaseCounts.values());
  const phases = PHASE_ORDER.filter((p) => phaseCounts.has(p));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trials.filter((trial) => {
      if (phase && !phasesOf(trial).includes(phase)) return false;
      if (!q) return true;
      return (
        trial.title.toLowerCase().includes(q) ||
        trial.briefSummary.toLowerCase().includes(q) ||
        trial.nctId.toLowerCase().includes(q)
      );
    });
  }, [trials, phase, query]);

  const filtered = phase !== null || query.trim() !== "";

  function togglePhase(p: string) {
    setPhase((current) => (current === p ? null : p));
  }

  function toggleSummary(nctId: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(nctId)) next.delete(nctId);
      else next.add(nctId);
      return next;
    });
  }

  function clearFilters() {
    setPhase(null);
    setQuery("");
  }

  return (
    <>
      {phases.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-medium text-teal-900/60 dark:text-teal-200/60">
            Recruiting trials by phase
          </h2>
          <p className="mt-0.5 text-xs text-teal-900/40 dark:text-teal-300/40">
            Based on the {trials.length} recruiting trials listed below, not all{" "}
            {totalRecruiting.toLocaleString()} recruiting trials. Click a phase to filter the list.
          </p>
          <div className="mt-3 flex flex-col gap-1">
            {phases.map((p) => {
              const count = phaseCounts.get(p) ?? 0;
              const widthPct = (count / maxPhaseCount) * 100;
              const color = PHASE_COLOR[PHASE_ORDER.indexOf(p)];
              const selected = phase === p;
              const dimmed = phase !== null && !selected;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePhase(p)}
                  aria-pressed={selected}
                  className={`group flex items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-all hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 motion-reduce:transition-none dark:hover:bg-teal-900/30 ${
                    selected ? "bg-teal-50 ring-1 ring-teal-300 dark:bg-teal-900/30 dark:ring-teal-700" : ""
                  } ${dimmed ? "opacity-40 hover:opacity-80" : ""}`}
                >
                  <span className="w-32 shrink-0 text-xs text-teal-950/70 dark:text-teal-200/70">
                    {PHASE_LABEL[p]}
                  </span>
                  <span className="h-4 flex-1 rounded-r-[4px] bg-teal-50 dark:bg-teal-950/40">
                    <span
                      style={{ width: `${widthPct}%`, backgroundColor: color }}
                      className="block h-full rounded-r-[4px] transition-[filter] group-hover:brightness-95"
                    />
                  </span>
                  <span className="w-6 shrink-0 text-xs text-teal-900/60 dark:text-teal-200/60">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section id="trials" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-sm font-medium text-teal-900/60 dark:text-teal-200/60">
            Recruiting trials
          </h2>
          <p className="text-xs text-teal-900/60 dark:text-teal-200/60" aria-live="polite">
            Showing {visible.length} of {trials.length}
          </p>
        </div>

        {trials.length > 0 && (
          <div className="mt-3 flex flex-col gap-3">
            <label className="sr-only" htmlFor="trial-search">
              Filter trials by keyword
            </label>
            <input
              id="trial-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by keyword, drug or NCT ID"
              className="w-full rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm text-teal-950 outline-none transition-shadow placeholder:text-teal-900/35 focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-50 dark:placeholder:text-teal-100/30 dark:focus:ring-teal-900/50"
            />
            {phases.length > 1 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by phase">
                <PhaseChip label="All phases" active={phase === null} onClick={() => setPhase(null)} />
                {phases.map((p) => (
                  <PhaseChip
                    key={p}
                    label={`${PHASE_LABEL[p]} (${phaseCounts.get(p)})`}
                    active={phase === p}
                    onClick={() => togglePhase(p)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <ul className="mt-4 flex flex-col gap-4">
          {visible.map((trial) => {
            const isOpen = expanded.has(trial.nctId);
            return (
              <li
                key={trial.nctId}
                className="animate-fade-up rounded-2xl border border-teal-100 bg-white/70 p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md motion-reduce:animate-none motion-reduce:transition-none dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-700"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-900 dark:bg-teal-900/40 dark:text-teal-100">
                    {trial.status.replaceAll("_", " ")}
                  </span>
                  {trial.phases.length > 0 && (
                    <span className="text-xs text-teal-900/60 dark:text-teal-200/60">
                      {trial.phases.join(", ")}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-medium text-teal-950 dark:text-teal-50">{trial.title}</h3>

                {isOpen && trial.briefSummary && (
                  <p
                    id={`summary-${trial.nctId}`}
                    className="mt-2 animate-fade-up text-sm leading-relaxed text-teal-950/70 motion-reduce:animate-none dark:text-teal-100/70"
                  >
                    {trial.briefSummary}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  {trial.briefSummary && (
                    <button
                      type="button"
                      onClick={() => toggleSummary(trial.nctId)}
                      aria-expanded={isOpen}
                      aria-controls={`summary-${trial.nctId}`}
                      className="text-sm font-medium text-teal-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:text-teal-300"
                    >
                      {isOpen ? "Hide summary ▴" : "Show summary ▾"}
                    </button>
                  )}
                  <a
                    href={trial.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200"
                  >
                    {trial.nctId} on ClinicalTrials.gov ↗
                  </a>
                </div>
              </li>
            );
          })}
        </ul>

        {trials.length === 0 && (
          <p className="mt-4 text-teal-900/60 dark:text-teal-200/60">
            No recruiting trials found for this condition.
          </p>
        )}

        {trials.length > 0 && visible.length === 0 && (
          <div className="mt-4 rounded-2xl border border-dashed border-teal-200 p-6 text-center dark:border-teal-800/60">
            <p className="text-sm text-teal-900/60 dark:text-teal-200/60">No trials match these filters.</p>
            {filtered && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 rounded-full border border-teal-300 px-4 py-1.5 text-sm font-medium text-teal-800 transition-all hover:bg-teal-50 active:scale-95 dark:border-teal-700 dark:text-teal-200 dark:hover:bg-teal-900/40"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>
    </>
  );
}

function PhaseChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-all active:scale-95 motion-reduce:transition-none ${
        active
          ? "border-teal-800 bg-teal-800 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-teal-950"
          : "border-teal-200 bg-white/60 text-teal-900/80 hover:border-teal-400 hover:bg-teal-50 dark:border-teal-800/60 dark:bg-teal-950/30 dark:text-teal-100/80 dark:hover:bg-teal-900/40"
      }`}
    >
      {label}
    </button>
  );
}
