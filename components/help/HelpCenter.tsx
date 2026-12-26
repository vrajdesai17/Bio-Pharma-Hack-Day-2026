"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image, { type StaticImageData } from "next/image";
import { PhotoBanner } from "@/components/PhotoBanner";
import friendsCafe from "@/assets/photos/friends-cafe.jpg";
import ctgovShot from "@/assets/resources/clinicaltrials.jpg";
import learnShot from "@/assets/resources/learn-about-studies.jpg";
import nciShot from "@/assets/resources/nci.jpg";
import fdaShot from "@/assets/resources/fda.jpg";
import ctgovIcon from "@/assets/resources/icons/clinicaltrials.svg";
import nciIcon from "@/assets/resources/icons/nci.png";
import fdaIcon from "@/assets/resources/icons/fda.png";
import openfdaIcon from "@/assets/resources/icons/openfda.png";
import {
  FAQ_ENTRIES,
  FAQ_SECTION,
  HOW_IT_WORKS_SECTION,
  RESOURCES,
  type FaqEntryKey,
} from "@/lib/faq";
import { ConfidencePlayground } from "@/components/help/ConfidencePlayground";

// One stroke icon per "How it works" entry.
const STEP_ICON: Partial<Record<FaqEntryKey, string>> = {
  howSearchWorks: "M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z",
  howProfileCreated: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
  howForAgainstJudgeWorks: "M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0L5 7Zm14 0-3 7a3 3 0 0 0 6 0l-3-7Z",
  whatConfidenceMeans: "M3 20h18M6 16V10m6 6V5m6 11v-8",
  whyUnknown: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3m.1 4h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  howTrackingWorks: "M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z",
  howSourcesShown: "M9 12l2 2 4-4m5 2a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
};

// Each resource's own site: a screenshot of the linked page and the site's favicon, keyed by URL
// so lib/faq.ts stays plain data. Sites that block automated screenshots (NIH) or open behind a
// pop-up (openFDA) get a plain tile with their icon and address instead.
type ResourceSite = { shot?: StaticImageData; icon?: StaticImageData; iconOnDark?: boolean };
const RESOURCE_SITE: Record<string, ResourceSite> = {
  "https://clinicaltrials.gov/": { shot: ctgovShot, icon: ctgovIcon },
  "https://clinicaltrials.gov/study-basics/learn-about-studies": { shot: learnShot, icon: ctgovIcon },
  "https://www.nih.gov/health-information/nih-clinical-research-trials-you": {},
  "https://www.cancer.gov/research/participate/clinical-trials": { shot: nciShot, icon: nciIcon },
  "https://open.fda.gov/": { icon: openfdaIcon },
  "https://www.fda.gov/": { shot: fdaShot, icon: fdaIcon, iconOnDark: true },
};

function domainOf(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

function SiteIcon({ site, size }: { site: ResourceSite; size: "sm" | "lg" }) {
  const box = size === "sm" ? "h-6 w-6 rounded-md p-1" : "h-16 w-16 rounded-2xl p-3";
  const bg = site.iconOnDark ? "bg-[#0b3d6b]" : "bg-white ring-1 ring-teal-100 dark:ring-teal-800/60";
  if (!site.icon) {
    return (
      <span className={`flex shrink-0 items-center justify-center ${box} ${bg} text-teal-700 dark:text-teal-300`}>
        <Icon d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" className="h-full w-full" />
      </span>
    );
  }
  return (
    <span className={`relative flex shrink-0 ${box} ${bg}`}>
      <Image src={site.icon} alt="" unoptimized className="h-full w-full object-contain" />
    </span>
  );
}

const JUMP_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#confidence-playground", label: "Try the confidence rules" },
  { href: "#faq", label: "FAQ" },
  { href: "#resources", label: "Resources" },
];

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

// The URL hash, read as an external store so a "?" link elsewhere in the app (/help#some-id)
// opens and highlights that entry. The server has no hash, hence "".
function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
function useHash() {
  return useSyncExternalStore(subscribeToHash, () => window.location.hash, () => "");
}

function matches(key: FaqEntryKey, q: string) {
  const { question, answer } = FAQ_ENTRIES[key];
  return question.toLowerCase().includes(q) || answer.toLowerCase().includes(q);
}

export function HelpCenter() {
  const hash = useHash();
  const [query, setQuery] = useState("");
  // Entries the user opened or closed by hand; anything not in here falls back to "open if it's
  // the entry the URL points at".
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const searching = q !== "";
  const howItWorks = HOW_IT_WORKS_SECTION.filter((k) => !searching || matches(k, q));
  const faq = FAQ_SECTION.filter((k) => !searching || matches(k, q));
  const resources = RESOURCES.filter(
    (r) => !searching || r.label.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
  );
  const resultCount = howItWorks.length + faq.length + resources.length;

  // An entry can appear in both sections (e.g. "Why UNKNOWN?"); only its first appearance gets
  // the anchor id, so /help#id always lands in one place.
  const anchored = new Set(HOW_IT_WORKS_SECTION);

  function isOpen(key: FaqEntryKey) {
    if (searching) return true;
    const id = FAQ_ENTRIES[key].id;
    return overrides[id] ?? hash === `#${id}`;
  }

  function toggle(key: FaqEntryKey) {
    const id = FAQ_ENTRIES[key].id;
    setOverrides((current) => ({ ...current, [id]: !isOpen(key) }));
  }

  function setAll(open: boolean) {
    const next: Record<string, boolean> = {};
    for (const key of [...HOW_IT_WORKS_SECTION, ...FAQ_SECTION]) next[FAQ_ENTRIES[key].id] = open;
    setOverrides(next);
  }

  async function copyLink(id: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/help#${id}`);
      setCopied(id);
      window.setTimeout(() => setCopied((c) => (c === id ? null : c)), 1500);
    } catch {
      // Clipboard can be blocked (permissions, insecure context); the link still works by hand.
    }
  }

  // A plain render function, not a nested component: a component defined inside HelpCenter
  // would be a new type on every render, remounting each entry and killing the open animation.
  function renderEntry(entryKey: FaqEntryKey, withAnchor: boolean, index?: number) {
    const entry = FAQ_ENTRIES[entryKey];
    const open = isOpen(entryKey);
    const targeted = hash === `#${entry.id}`;
    const panelId = `panel-${entry.id}-${withAnchor ? "a" : "b"}`;
    const icon = STEP_ICON[entryKey];
    return (
      <li
        key={entryKey}
        id={withAnchor ? entry.id : undefined}
        className={`scroll-mt-24 rounded-2xl border bg-white/70 shadow-sm transition-all dark:bg-teal-950/20 ${
          targeted
            ? "border-teal-500 ring-4 ring-teal-200/70 dark:border-teal-400 dark:ring-teal-800/60"
            : "border-teal-100 hover:border-teal-300 hover:shadow-md dark:border-teal-900/40 dark:hover:border-teal-700"
        }`}
      >
        <div className="flex items-center gap-2 pr-3">
          <button
            type="button"
            onClick={() => toggle(entryKey)}
            aria-expanded={open}
            aria-controls={panelId}
            className="group flex flex-1 items-center gap-4 rounded-2xl p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
          >
            {icon !== undefined && (
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  open
                    ? "bg-teal-800 text-white dark:bg-teal-400 dark:text-teal-950"
                    : "bg-teal-100 text-teal-800 group-hover:bg-teal-200 dark:bg-teal-900/50 dark:text-teal-200"
                }`}
              >
                <Icon d={icon} />
              </span>
            )}
            <span className="flex-1">
              {index !== undefined && (
                <span className="block text-xs font-semibold text-teal-900/40 dark:text-teal-200/40">
                  Step {index + 1}
                </span>
              )}
              <span className="font-medium text-teal-950 dark:text-teal-50">{entry.question}</span>
            </span>
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
              className={`h-5 w-5 shrink-0 text-teal-700 transition-transform duration-300 motion-reduce:transition-none dark:text-teal-300 ${open ? "rotate-180" : ""}`}
            >
              <path d="M5.2 7.2a.75.75 0 0 1 1.06 0L10 10.94l3.74-3.74a.75.75 0 1 1 1.06 1.06l-4.27 4.27a.75.75 0 0 1-1.06 0L5.2 8.26a.75.75 0 0 1 0-1.06Z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => copyLink(entry.id)}
            aria-label={`Copy link to "${entry.question}"`}
            className="rounded-lg p-2 text-teal-800/50 transition-colors hover:bg-teal-50 hover:text-teal-800 dark:text-teal-200/50 dark:hover:bg-teal-900/40 dark:hover:text-teal-100"
          >
            {copied === entry.id ? (
              <span className="text-xs font-medium text-teal-800 dark:text-teal-200">Copied</span>
            ) : (
              <Icon d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" className="h-4 w-4" />
            )}
          </button>
        </div>
        {/* Animates height by transitioning grid rows 0fr -> 1fr; the text stays in the DOM so
            browser find-in-page and screen readers still reach it. */}
        <div
          id={panelId}
          role="region"
          aria-label={entry.question}
          className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <p
              className={`px-4 pb-5 text-sm leading-relaxed text-teal-950/75 dark:text-teal-200/75 ${icon !== undefined ? "sm:pl-[4.5rem]" : ""}`}
            >
              {entry.answer}
            </p>
          </div>
        </div>
      </li>
    );
  }

  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[800px] -translate-x-1/2 rounded-full bg-teal-200/40 blur-3xl dark:bg-teal-800/20"
      />
      <div className="relative mx-auto flex w-full max-w-3xl flex-col gap-12 px-6 py-16">
        {/* header */}
        <header className="flex animate-fade-up flex-col gap-4 motion-reduce:animate-none">
          <Link
            href="/"
            className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200"
          >
            ← Back
          </Link>
          <PhotoBanner image={friendsCafe} alt="Four friends chatting and laughing over coffee in a cafe" priority>
            <h1 className="text-4xl font-semibold tracking-tight">Help &amp; FAQ</h1>
            <p className="mt-1 max-w-lg text-teal-50/90">
              What Trial Compass does, how it works under the hood, and where its data comes from.
            </p>
          </PhotoBanner>

          <div className="relative mt-2">
            <Icon
              d="M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
              className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-teal-800/40 dark:text-teal-200/40"
            />
            <label htmlFor="help-search" className="sr-only">
              Search help
            </label>
            <input
              id="help-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search help, e.g. confidence, phases, tracking"
              className="w-full rounded-full border border-teal-200 bg-white py-3.5 pr-5 pl-12 text-base text-teal-950 shadow-sm outline-none placeholder:text-teal-900/35 focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-50 dark:placeholder:text-teal-100/30 dark:focus:ring-teal-900/50"
            />
          </div>

          {searching ? (
            <p className="text-sm text-teal-900/60 dark:text-teal-200/60" aria-live="polite">
              {resultCount} {resultCount === 1 ? "result" : "results"} for &ldquo;{query.trim()}&rdquo;
            </p>
          ) : (
            <nav aria-label="On this page" className="flex flex-wrap gap-2">
              {JUMP_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-full border border-teal-200 bg-white/60 px-3 py-1 text-sm text-teal-900/80 transition-all hover:-translate-y-0.5 hover:border-teal-400 hover:bg-teal-50 hover:shadow-sm motion-reduce:transition-none dark:border-teal-800/60 dark:bg-teal-950/30 dark:text-teal-100/80 dark:hover:bg-teal-900/40"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          )}
        </header>

        {/* how it works */}
        {howItWorks.length > 0 && (
          <section id="how-it-works" className="scroll-mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-2xl font-semibold tracking-tight text-teal-950 dark:text-teal-50">
                How Trial Compass works
              </h2>
              {!searching && (
                <div className="flex gap-3 text-sm">
                  <button type="button" onClick={() => setAll(true)} className="font-medium text-teal-800 hover:underline dark:text-teal-300">
                    Expand all
                  </button>
                  <button type="button" onClick={() => setAll(false)} className="font-medium text-teal-800 hover:underline dark:text-teal-300">
                    Collapse all
                  </button>
                </div>
              )}
            </div>
            <ol className="mt-5 flex flex-col gap-3">
              {howItWorks.map((key) => (
                renderEntry(key, true, HOW_IT_WORKS_SECTION.indexOf(key))
              ))}
            </ol>
          </section>
        )}

        {/* playground */}
        {!searching && (
          <section
            id="confidence-playground"
            className="scroll-mt-8 rounded-3xl border border-teal-100 bg-white/70 p-6 shadow-sm dark:border-teal-900/40 dark:bg-teal-950/20"
          >
            <h2 className="text-2xl font-semibold tracking-tight text-teal-950 dark:text-teal-50">
              Try the confidence rules
            </h2>
            <p className="mt-1 mb-6 text-teal-900/70 dark:text-teal-200/70">
              The AI judge reports its own confidence, but code has the final say. Move the controls
              to see when a confident-sounding answer gets capped.
            </p>
            <ConfidencePlayground />
          </section>
        )}

        {/* faq */}
        {faq.length > 0 && (
          <section id="faq" className="scroll-mt-8">
            <h2 className="text-2xl font-semibold tracking-tight text-teal-950 dark:text-teal-50">
              Frequently asked questions
            </h2>
            <ul className="mt-5 flex flex-col gap-3">
              {faq.map((key) => (
                renderEntry(key, !anchored.has(key))
              ))}
            </ul>
          </section>
        )}

        {/* resources */}
        {resources.length > 0 && (
          <section id="resources" className="scroll-mt-8">
            <h2 className="text-2xl font-semibold tracking-tight text-teal-950 dark:text-teal-50">Resources</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {resources.map((r) => (
                <li key={r.url}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-teal-100 bg-white/70 shadow-sm transition-all hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg motion-reduce:transition-none dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-700"
                  >
                    <span className="relative block h-40 overflow-hidden border-b border-teal-100 bg-teal-50 dark:border-teal-900/40 dark:bg-teal-900/30">
                      {RESOURCE_SITE[r.url]?.shot ? (
                        <Image
                          src={RESOURCE_SITE[r.url].shot!}
                          alt={`Screenshot of ${r.label}`}
                          fill
                          placeholder="blur"
                          sizes="(min-width: 640px) 360px, 100vw"
                          className="object-cover object-top transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                        />
                      ) : (
                        <span className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-teal-900/40 dark:to-teal-950/40">
                          <SiteIcon site={RESOURCE_SITE[r.url] ?? {}} size="lg" />
                          <span className="font-mono text-sm text-teal-900/70 dark:text-teal-200/70">{domainOf(r.url)}</span>
                        </span>
                      )}
                    </span>
                    <span className="flex flex-1 flex-col gap-2 p-5">
                    <span className="flex items-center gap-2 text-xs text-teal-900/60 dark:text-teal-200/60">
                      <SiteIcon site={RESOURCE_SITE[r.url] ?? {}} size="sm" />
                      {domainOf(r.url)}
                    </span>
                    <span className="flex items-start justify-between gap-3 font-medium text-teal-950 dark:text-teal-50">
                      {r.label}
                      <span className="text-teal-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-teal-300">
                        ↗
                      </span>
                    </span>
                    <span className="text-sm text-teal-900/70 dark:text-teal-200/70">{r.description}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {searching && resultCount === 0 && (
          <div className="rounded-2xl border border-dashed border-teal-200 p-8 text-center dark:border-teal-800/60">
            <p className="text-teal-900/70 dark:text-teal-200/70">Nothing matches &ldquo;{query.trim()}&rdquo;.</p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-3 rounded-full border border-teal-300 px-4 py-1.5 text-sm font-medium text-teal-800 transition-all hover:bg-teal-50 active:scale-95 dark:border-teal-700 dark:text-teal-200 dark:hover:bg-teal-900/40"
            >
              Clear search
            </button>
          </div>
        )}

        <p className="text-xs text-teal-900/50 dark:text-teal-300/50">
          Trial Compass is an informational tool, not medical advice. It does not decide eligibility.
          Only a trial&apos;s own study team can do that.
        </p>
      </div>
    </div>
  );
}
