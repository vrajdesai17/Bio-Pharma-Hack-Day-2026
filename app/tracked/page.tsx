"use client";

import { useState } from "react";
import Link from "next/link";
import type { TrialSnapshot, TrialChange } from "@/lib/trialDiff";
import { useTrackedTrials, untrackTrial, recordCheck, type TrackedTrial, type ChangeFeedEntry } from "@/lib/tracking";
import { HelpLink } from "@/components/HelpLink";
import Image from "next/image";
import laptop from "@/assets/photos/laptop.jpg";

function buildSimulatedSnapshot(current: TrialSnapshot): TrialSnapshot {
  const nextStatus = current.status === "RECRUITING" ? "ACTIVE_NOT_RECRUITING" : "RECRUITING";
  const fakeLocation = { city: "Cambridge", state: "Massachusetts", country: "United States" };
  const hasFakeLocation = current.locations.some((l) => l.city === fakeLocation.city && l.state === fakeLocation.state);

  return {
    ...current,
    status: nextStatus,
    locations: hasFakeLocation ? current.locations : [...current.locations, fakeLocation],
    eligibilityCriteria:
      current.eligibilityCriteria +
      "\n\n* Note: Extended 6-month follow-up visit now required after treatment completion.",
    enrollmentCount: current.enrollmentCount !== null ? current.enrollmentCount + 25 : 100,
  };
}

function formatChangeType(change: TrialChange): string {
  switch (change.type) {
    case "status":
      return "Status";
    case "location_added":
    case "location_removed":
      return "Location";
    case "eligibility_changed":
      return "Eligibility";
    case "enrollment_changed":
      return "Enrollment";
    case "date_changed":
      return "Dates";
  }
}

export default function TrackedPage() {
  const items = useTrackedTrials();
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [checkError, setCheckError] = useState<Record<string, string>>({});

  async function runCheck(item: TrackedTrial, simulated: boolean) {
    setBusy((prev) => ({ ...prev, [item.nctId]: true }));
    setCheckError((prev) => ({ ...prev, [item.nctId]: "" }));
    try {
      const body: { nctId: string; previousSnapshot: TrialSnapshot; simulatedAfter?: TrialSnapshot } = {
        nctId: item.nctId,
        previousSnapshot: item.snapshot,
      };
      if (simulated) body.simulatedAfter = buildSimulatedSnapshot(item.snapshot);

      const res = await fetch("/api/track/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      const data: { snapshot: TrialSnapshot; changes: ChangeFeedEntry["changes"] } = await res.json();

      const entry: ChangeFeedEntry = { checkedAt: new Date().toISOString(), changes: data.changes, simulated };
      recordCheck(item.nctId, data.snapshot, entry);
    } catch {
      setCheckError((prev) => ({ ...prev, [item.nctId]: "Something went wrong checking for updates. Try again." }));
    } finally {
      setBusy((prev) => ({ ...prev, [item.nctId]: false }));
    }
  }

  function handleUntrack(nctId: string) {
    untrackTrial(nctId);
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-16">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200">
          ← Back
        </Link>
        <Link href="/help" className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200">
          Help
        </Link>
      </div>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-teal-950 dark:text-teal-50">
        Tracked trials
      </h1>
      <p className="mt-2 flex items-center gap-1 text-teal-900/60 dark:text-teal-200/60">
        Trial Compass doesn&apos;t just show you trials today. Check back here to see what&apos;s
        changed since you last looked. Tracking is stored in this browser only.
        <HelpLink entry="howTrackingWorks" />
      </p>

      {items.length === 0 && (
        <div className="mt-8 grid animate-fade-up overflow-hidden rounded-3xl border border-teal-100 bg-white/70 shadow-sm motion-reduce:animate-none sm:grid-cols-2 dark:border-teal-900/40 dark:bg-teal-950/20">
          <div className="relative h-48 sm:h-auto">
            <Image
              src={laptop}
              alt="Someone typing on a laptop at a wooden desk, with a coffee mug and notebook"
              fill
              placeholder="blur"
              sizes="(min-width: 640px) 384px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center gap-3 p-6">
            <h2 className="text-lg font-semibold text-teal-950 dark:text-teal-50">No trials tracked yet</h2>
            <p className="text-sm text-teal-900/70 dark:text-teal-200/70">
              Find a trial on the match page and click &ldquo;Track this trial.&rdquo; It&apos;ll show
              up here, and you can check back any time to see what changed.
            </p>
            <Link
              href="/match"
              className="self-start rounded-full bg-teal-800 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-teal-900 hover:shadow-md active:scale-[0.97] dark:bg-teal-400 dark:text-teal-950 dark:hover:bg-teal-300"
            >
              Find trials to track →
            </Link>
          </div>
        </div>
      )}

      <ul className="mt-8 flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.nctId} className="rounded-2xl border border-teal-100 bg-white/70 p-5 shadow-sm dark:border-teal-900/40 dark:bg-teal-950/20">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-medium text-teal-950 dark:text-teal-50">{item.snapshot.title}</h2>
                <p className="mt-0.5 text-xs text-teal-900/60 dark:text-teal-200/60">
                  {item.condition} · {item.nctId} · last checked{" "}
                  {new Date(item.snapshot.capturedAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => handleUntrack(item.nctId)}
                className="shrink-0 text-xs text-teal-900/40 hover:underline dark:text-teal-300/40"
              >
                Untrack
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <button
                onClick={() => runCheck(item, false)}
                disabled={busy[item.nctId]}
                className="rounded-full bg-teal-800 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-teal-900 hover:shadow-md active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-teal-400 dark:text-teal-950 dark:hover:bg-teal-300"
              >
                {busy[item.nctId] ? "Checking…" : "Check for updates"}
              </button>
              <button
                onClick={() => runCheck(item, true)}
                disabled={busy[item.nctId]}
                className="rounded-full border border-teal-200 px-4 py-2 text-sm font-medium text-teal-950/85 transition-colors hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-teal-800/60 dark:text-teal-100/85 dark:hover:bg-teal-900/30"
              >
                Fast-forward (simulate changes)
              </button>
            </div>

            {checkError[item.nctId] && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">{checkError[item.nctId]}</p>
            )}

            {item.history.length === 0 ? (
              <p className="mt-3 text-xs text-teal-900/40 dark:text-teal-300/40">
                No changes detected yet. Check back later, or use fast-forward to see how this
                works.
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                {item.history.map((entry, i) => (
                  <div key={i} className="border-l-2 border-teal-100 pl-3 dark:border-teal-800/60">
                    <p className="text-xs text-teal-900/40 dark:text-teal-300/40">
                      {new Date(entry.checkedAt).toLocaleString()}
                      {entry.simulated && " · simulated"}
                    </p>
                    <ul className="mt-1 flex flex-col gap-1">
                      {entry.changes.map((change, j) => (
                        <li key={j} className="text-sm text-teal-950/85 dark:text-teal-100/85">
                          <span className="text-xs text-teal-900/40 dark:text-teal-300/40">
                            [{formatChangeType(change)}]
                          </span>{" "}
                          {change.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
