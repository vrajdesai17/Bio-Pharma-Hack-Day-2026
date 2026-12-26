"use client";

import { useState } from "react";
import { applyConfidenceGuardrails, type Verdict } from "@/lib/confidence";

const TOTAL_CRITERIA = 10;

const VERDICT_STYLE: Record<Verdict, { label: string; active: string }> = {
  PASS: { label: "PASS", active: "bg-green-700 text-white border-green-700" },
  FAIL: { label: "FAIL", active: "bg-rose-700 text-white border-rose-700" },
  UNKNOWN: { label: "UNKNOWN", active: "bg-amber-600 text-white border-amber-600" },
};

// Runs the matcher's real applyConfidenceGuardrails in the browser, so the rules shown here
// can never drift from the rules the app actually applies.
export function ConfidencePlayground() {
  const [verdict, setVerdict] = useState<Verdict>("PASS");
  const [rawConfidence, setRawConfidence] = useState(90);
  const [citationVerified, setCitationVerified] = useState(true);
  const [checkable, setCheckable] = useState(8);

  const final = applyConfidenceGuardrails(verdict, rawConfidence, citationVerified, checkable, TOTAL_CRITERIA);
  const capped = final < rawConfidence;

  // Which rules are in force right now, for the checklist. The number itself always comes from
  // the real function above; this list only explains it.
  const rules = [
    { text: "UNKNOWN verdicts are capped at 40", active: verdict === "UNKNOWN" },
    { text: "An unverified citation caps confidence at 50", active: !citationVerified },
    {
      text: "A PASS with fewer than half the criteria checked is capped at 50",
      active: verdict === "PASS" && checkable / TOTAL_CRITERIA < 0.5,
    },
  ];

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col gap-5">
        <fieldset>
          <legend className="text-sm font-medium text-teal-950 dark:text-teal-50">Judge&apos;s verdict</legend>
          <div className="mt-2 flex gap-2">
            {(Object.keys(VERDICT_STYLE) as Verdict[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVerdict(v)}
                aria-pressed={verdict === v}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                  verdict === v
                    ? VERDICT_STYLE[v].active
                    : "border-teal-200 bg-white text-teal-900/80 hover:border-teal-400 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-100/80"
                }`}
              >
                {VERDICT_STYLE[v].label}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-2">
          <span className="flex justify-between text-sm font-medium text-teal-950 dark:text-teal-50">
            Confidence the judge reports
            <span className="tabular-nums text-teal-800 dark:text-teal-300">{rawConfidence}</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={rawConfidence}
            onChange={(e) => setRawConfidence(Number(e.target.value))}
            className="accent-teal-700"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="flex justify-between text-sm font-medium text-teal-950 dark:text-teal-50">
            Criteria it could actually check
            <span className="tabular-nums text-teal-800 dark:text-teal-300">
              {checkable} of {TOTAL_CRITERIA}
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={TOTAL_CRITERIA}
            value={checkable}
            onChange={(e) => setCheckable(Number(e.target.value))}
            className="accent-teal-700"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-teal-100 bg-white/70 px-4 py-3 dark:border-teal-900/40 dark:bg-teal-950/30">
          <span className="text-sm font-medium text-teal-950 dark:text-teal-50">
            Its main citation was found in the trial text
          </span>
          <span className="relative inline-flex">
            <input
              type="checkbox"
              checked={citationVerified}
              onChange={(e) => setCitationVerified(e.target.checked)}
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full bg-teal-200 transition-colors peer-checked:bg-teal-700 peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500 dark:bg-teal-800" />
            <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl bg-teal-950 p-6 text-white dark:bg-teal-900/60">
        <p className="text-xs font-medium uppercase tracking-wide text-teal-200/80">Confidence shown to the user</p>
        <div className="flex items-end gap-3" aria-live="polite">
          <span className="text-6xl font-semibold tabular-nums">{final}</span>
          {capped && (
            <span className="mb-2 text-sm text-teal-200/80">
              capped from <span className="line-through">{rawConfidence}</span>
            </span>
          )}
        </div>
        <div className="relative h-2.5 rounded-full bg-white/15">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white/25 transition-[width] duration-300"
            style={{ width: `${rawConfidence}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-teal-300 transition-[width] duration-300"
            style={{ width: `${final}%` }}
          />
        </div>
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {rules.map((rule) => (
            <li
              key={rule.text}
              className={`flex items-start gap-2 transition-opacity ${rule.active ? "opacity-100" : "opacity-45"}`}
            >
              <span
                className={`mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${rule.active ? "bg-amber-300" : "bg-white/40"}`}
                aria-hidden="true"
              />
              <span>
                {rule.text}
                {rule.active && <span className="sr-only"> (applied)</span>}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-auto text-xs text-teal-200/70">
          This runs the same <code className="font-mono">applyConfidenceGuardrails</code> function the matcher uses.
        </p>
      </div>
    </div>
  );
}
