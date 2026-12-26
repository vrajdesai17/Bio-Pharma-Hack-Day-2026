"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const EXAMPLES = ["Pancreatic cancer", "ALS", "Cystic fibrosis", "Multiple sclerosis"];

const STEPS = [
  {
    title: "Describe yourself",
    body: "Age, diagnosis, stage, past treatments — in your own words.",
    icon: "M4 6h16M4 12h10M4 18h7",
  },
  {
    title: "Two agents argue",
    body: "One makes the case that you qualify, the other that you don't, side by side.",
    icon: "M7 8h10M7 12h6m-9 8 3-3h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2",
  },
  {
    title: "A judge decides",
    body: "It weighs both sides against the trial's real criteria and gives a verdict.",
    icon: "M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0L5 7Zm14 0-3 7a3 3 0 0 0 6 0l-3-7Z",
  },
  {
    title: "Every quote is checked",
    body: "Cited criteria must exist in the trial text, or confidence is capped.",
    icon: "M9 12l2 2 4-4m5 2a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  },
];

const SOURCES = ["ClinicalTrials.gov", "FDA novel drug approvals", "openFDA drug labels"];

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

export default function Home() {
  const router = useRouter();
  const [condition, setCondition] = useState("");

  function goToLandscape(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    router.push(`/landscape/${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* soft background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-teal-200/40 blur-3xl dark:bg-teal-800/20"
      />

      {/* nav */}
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2 font-semibold text-teal-950 dark:text-teal-50">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-800 text-white dark:bg-teal-400 dark:text-teal-950">
            <Icon d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5-2 5-5 2 2-5 5-2Z" className="h-5 w-5" />
          </span>
          Trial Compass
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/tracked" className="text-teal-900/70 hover:text-teal-800 dark:text-teal-200/70 dark:hover:text-teal-100">
            Tracked trials
          </Link>
          <Link href="/help" className="text-teal-900/70 hover:text-teal-800 dark:text-teal-200/70 dark:hover:text-teal-100">
            Help &amp; FAQ
          </Link>
        </nav>
      </header>

      <main className="relative mx-auto w-full max-w-6xl px-6">
        {/* hero */}
        <section className="grid animate-fade-up items-center gap-12 pt-10 pb-16 motion-reduce:animate-none lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
          <div className="flex flex-col gap-6">
            <span className="self-start rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-xs font-medium text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-200">
              Free · Plain language · Cites its sources
            </span>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight text-teal-950 sm:text-5xl dark:text-teal-50">
              Find clinical trials you actually qualify for — and see why.
            </h1>
            <p className="max-w-xl text-lg text-teal-900/70 dark:text-teal-200/70">
              See every active trial and recently approved treatment for a condition, in plain
              language. Then check your eligibility against each trial&apos;s real criteria.
            </p>

            <form
              className="flex w-full max-w-xl flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                goToLandscape(condition);
              }}
            >
              <label htmlFor="condition" className="sr-only">
                Condition
              </label>
              <input
                id="condition"
                type="text"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                placeholder="Enter a condition (e.g. pancreatic cancer)"
                className="flex-1 rounded-full border border-teal-200 bg-white px-5 py-3 text-base text-teal-950 shadow-sm outline-none placeholder:text-teal-900/35 focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-50 dark:placeholder:text-teal-100/30 dark:focus:ring-teal-900/50"
              />
              <button
                type="submit"
                className="rounded-full bg-teal-800 px-6 py-3 font-medium text-white shadow-sm transition-all hover:bg-teal-900 hover:shadow-md active:scale-[0.97] dark:bg-teal-400 dark:text-teal-950 dark:hover:bg-teal-300"
              >
                Explore
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-sm text-teal-900/60 dark:text-teal-200/60">
              <span>Try:</span>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  onClick={() => goToLandscape(example)}
                  className="rounded-full border border-teal-200 bg-white/60 px-3 py-1 text-teal-900/80 transition-all hover:-translate-y-0.5 hover:border-teal-400 hover:bg-teal-50 hover:shadow-sm active:translate-y-0 active:scale-95 motion-reduce:transition-none dark:border-teal-800/60 dark:bg-teal-950/30 dark:text-teal-100/80 dark:hover:bg-teal-900/40"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {/* example result card */}
          <div className="relative mx-auto w-full max-w-md" aria-label="Example match result">
            <div
              aria-hidden="true"
              className="absolute -inset-3 -z-10 rotate-2 rounded-3xl bg-teal-100/70 dark:bg-teal-900/30"
            />
            <div className="rounded-3xl border border-teal-100 bg-white p-6 shadow-xl shadow-teal-900/5 dark:border-teal-900/40 dark:bg-teal-950/60">
              <p className="text-xs font-medium uppercase tracking-wide text-teal-900/50 dark:text-teal-200/50">
                Example result
              </p>
              <div className="mt-3 flex items-start justify-between gap-3">
                <h2 className="font-medium text-teal-950 dark:text-teal-50">
                  Immunotherapy trial for stage IV lung cancer
                </h2>
                <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800 dark:bg-green-900/40 dark:text-green-200">
                  ✓ Likely match
                </span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-teal-900/60 dark:text-teal-200/60">
                  <span>Confidence</span>
                  <span>82%</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-teal-50 dark:bg-teal-900/40">
                  <div className="h-full w-[82%] rounded-full bg-teal-700 dark:bg-teal-400" />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-green-50 p-3 text-green-900 dark:bg-green-900/20 dark:text-green-100">
                  <p className="font-semibold">FOR</p>
                  <p className="mt-1 opacity-80">Stage IV diagnosis and ECOG 0 meet the inclusion criteria.</p>
                </div>
                <div className="rounded-xl bg-rose-50 p-3 text-rose-900 dark:bg-rose-900/20 dark:text-rose-100">
                  <p className="font-semibold">AGAINST</p>
                  <p className="mt-1 opacity-80">No prior PD-1 therapy stated, so no exclusion applies.</p>
                </div>
              </div>

              <blockquote className="mt-4 rounded-xl border-l-4 border-teal-700 bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:border-teal-400 dark:bg-teal-900/30 dark:text-teal-100">
                &ldquo;Histologically confirmed Stage IV non-small cell lung cancer&rdquo;
                <span className="mt-1 flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300">
                  <Icon d="M9 12l2 2 4-4" className="h-3.5 w-3.5" />
                  Verified in the trial&apos;s own criteria
                </span>
              </blockquote>
            </div>
          </div>
        </section>

        {/* two paths */}
        <section className="grid gap-4 pb-16 sm:grid-cols-2">
          <PathCard
            href="/match"
            title="Check if I qualify"
            body="Describe your situation and get a verdict for each trial, with the exact criteria behind it."
            cta="Find my matches"
            icon="M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
          />
          <PathCard
            href="/tracked"
            title="Track trials over time"
            body="Save trials you care about and come back to see what changed, like new eligibility criteria or status."
            cta="View tracked trials"
            icon="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"
          />
        </section>

        {/* how it works */}
        <section className="pb-16">
          <h2 className="text-2xl font-semibold tracking-tight text-teal-950 dark:text-teal-50">How matching works</h2>
          <p className="mt-2 max-w-2xl text-teal-900/70 dark:text-teal-200/70">
            An AI answer you can&apos;t check isn&apos;t much use for a decision this serious, so every
            verdict shows its reasoning and its sources.
          </p>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="group relative rounded-2xl border border-teal-100 bg-white/70 p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-teal-300 hover:shadow-md motion-reduce:transition-none dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-700"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-800 transition-colors group-hover:bg-teal-800 group-hover:text-white dark:bg-teal-900/50 dark:text-teal-200">
                    <Icon d={step.icon} />
                  </span>
                  <span className="text-sm font-semibold text-teal-900/30 dark:text-teal-200/30">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-medium text-teal-950 dark:text-teal-50">{step.title}</h3>
                <p className="mt-1 text-sm text-teal-900/70 dark:text-teal-200/70">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* sources */}
        <section className="flex flex-col items-center gap-3 border-t border-teal-100 py-10 text-center dark:border-teal-900/40">
          <p className="text-xs font-medium uppercase tracking-wide text-teal-900/50 dark:text-teal-200/50">
            Live data from
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {SOURCES.map((source) => (
              <span
                key={source}
                className="rounded-full border border-teal-200 bg-white/70 px-4 py-1.5 text-sm text-teal-900 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-100"
              >
                {source}
              </span>
            ))}
          </div>
          <p className="mt-4 max-w-xl text-xs text-teal-900/50 dark:text-teal-200/50">
            AI-assisted information, not medical advice. Always confirm eligibility with your doctor
            or the trial&apos;s study team.
          </p>
        </section>
      </main>
    </div>
  );
}

function PathCard({
  href,
  title,
  body,
  cta,
  icon,
}: {
  href: string;
  title: string;
  body: string;
  cta: string;
  icon: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-3 rounded-2xl border border-teal-100 bg-white/70 p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg motion-reduce:transition-none dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-700"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-800 text-white dark:bg-teal-400 dark:text-teal-950">
        <Icon d={icon} />
      </span>
      <h2 className="text-lg font-semibold text-teal-950 dark:text-teal-50">{title}</h2>
      <p className="text-sm text-teal-900/70 dark:text-teal-200/70">{body}</p>
      <span className="mt-auto text-sm font-medium text-teal-800 dark:text-teal-300">
        {cta} <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
      </span>
    </Link>
  );
}
