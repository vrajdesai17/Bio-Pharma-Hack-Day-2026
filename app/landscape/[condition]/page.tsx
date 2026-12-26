import Link from "next/link";
import { fetchTrials, fetchTrialStats, STATUSES } from "@/lib/clinicaltrials";
import { fetchRecentLabels } from "@/lib/openfda";
import { fetchRecentNovelApprovals } from "@/lib/novelApprovals";
import { TrialExplorer } from "@/components/landscape/TrialExplorer";
import { PhotoBanner } from "@/components/PhotoBanner";
import parkWalk from "@/assets/photos/park-walk.jpg";

const STATUS_META: Record<(typeof STATUSES)[number], { label: string; color: string }> = {
  RECRUITING: { label: "Recruiting", color: "#059669" },
  ACTIVE_NOT_RECRUITING: { label: "Active, not recruiting", color: "#f59e0b" },
  COMPLETED: { label: "Completed", color: "#60a5fa" },
  TERMINATED: { label: "Terminated", color: "#e11d48" },
  NOT_YET_RECRUITING: { label: "Not yet recruiting", color: "#8ba397" },
};

function formatDate(yyyymmdd: string) {
  if (yyyymmdd.length !== 8) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

export default async function LandscapePage({
  params,
}: {
  params: Promise<{ condition: string }>;
}) {
  const { condition } = await params;
  const decoded = decodeURIComponent(condition);

  const [stats, recruitingTrials, recentLabels, novelApprovals] = await Promise.all([
    fetchTrialStats(decoded),
    fetchTrials(decoded, { status: "RECRUITING" }),
    fetchRecentLabels(decoded),
    fetchRecentNovelApprovals(decoded),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200">
          ← Back
        </Link>
        <Link href="/help" className="text-sm text-teal-800/70 hover:text-teal-700 hover:underline dark:text-teal-300/70 dark:hover:text-teal-200">
          Help
        </Link>
      </div>
      <PhotoBanner
        image={parkWalk}
        alt="People walking along a sunny path in a park"
        className="mt-4 h-60 sm:h-64"
        priority
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-teal-100/90">Treatment landscape overview</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{decoded}</h1>
          </div>
          <Link
            href={`/match?condition=${encodeURIComponent(decoded)}`}
            className="shrink-0 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-teal-900 shadow-sm transition-all hover:bg-teal-50 hover:shadow-md active:scale-[0.97]"
          >
            Find trials that match you →
          </Link>
        </div>
      </PhotoBanner>

      {/* Stat tiles */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Total trials found" value={stats.total} />
        {(["RECRUITING", "COMPLETED", "TERMINATED"] as const).map((status) => (
          <StatTile
            key={status}
            label={STATUS_META[status].label}
            value={stats.byStatus[status]}
            total={stats.total}
            color={STATUS_META[status].color}
          />
        ))}
      </div>

      {/* Status breakdown bar */}
      <section className="mt-10">
        <h2 className="text-sm font-medium text-teal-900/60 dark:text-teal-200/60">
          All trials by status
        </h2>
        <div className="mt-3 flex h-6 w-full rounded-[4px] bg-teal-50 dark:bg-teal-950/40">
          {STATUSES.map((status) => {
            const count = stats.byStatus[status];
            if (count === 0 || stats.total === 0) return null;
            const widthPct = (count / stats.total) * 100;
            const label = `${STATUS_META[status].label}: ${count.toLocaleString()} (${Math.round(widthPct)}%)`;
            return (
              <div
                key={status}
                tabIndex={0}
                aria-label={label}
                style={{ width: `${widthPct}%`, backgroundColor: STATUS_META[status].color }}
                className="group relative h-full cursor-default border-r-2 border-teal-50 transition-[filter,transform] first:rounded-l-[4px] last:rounded-r-[4px] last:border-r-0 hover:z-10 hover:scale-y-125 hover:brightness-110 focus-visible:z-10 focus-visible:scale-y-125 focus-visible:outline-none motion-reduce:transition-none dark:border-teal-950"
              >
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-teal-950 px-2 py-1 text-xs text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 dark:bg-teal-100 dark:text-teal-950"
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-teal-950/70 dark:text-teal-200/70">
          {STATUSES.map((status) => (
            <span key={status} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATUS_META[status].color }}
              />
              {STATUS_META[status].label} ({stats.byStatus[status]})
            </span>
          ))}
        </div>
      </section>

      {/* FDA novel drug approvals — real approval dates, from FDA.gov's own list */}
      <section className="mt-10">
        <h2 className="text-sm font-medium text-teal-900/60 dark:text-teal-200/60">
          Recently FDA-approved treatments
        </h2>
        <p className="mt-0.5 text-xs text-teal-900/40 dark:text-teal-300/40">
          Genuine new approvals from FDA&apos;s own novel drug approvals list, last two years,
          not a label-update proxy.
        </p>
        {novelApprovals.length === 0 ? (
          <p className="mt-3 text-sm text-teal-900/60 dark:text-teal-200/60">
            No newly approved treatments found for this condition in the last two years.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {novelApprovals.map((approval) => (
              <li
                key={approval.drugName}
                className="rounded-2xl border border-teal-100 bg-white/70 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md motion-reduce:transition-none dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-700"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-medium text-teal-950 dark:text-teal-50">
                    {approval.drugName}
                    {approval.activeIngredient && (
                      <span className="ml-1.5 font-normal text-teal-900/60 dark:text-teal-200/60">
                        ({approval.activeIngredient})
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-teal-900/60 dark:text-teal-200/60">
                    Approved {approval.approvalDate}
                  </span>
                </div>
                <p className="mt-2 text-sm text-teal-950/70 dark:text-teal-100/70">{approval.use}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* openFDA recent labels */}
      <section className="mt-10">
        <h2 className="text-sm font-medium text-teal-900/60 dark:text-teal-200/60">
          Recently updated FDA drug labels mentioning this condition
        </h2>
        {recentLabels.length === 0 ? (
          <p className="mt-3 text-sm text-teal-900/60 dark:text-teal-200/60">
            No matching FDA labels found.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {recentLabels.map((label, i) => (
              <li
                key={`${label.brandName}-${i}`}
                className="rounded-2xl border border-teal-100 bg-white/70 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md motion-reduce:transition-none dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-700"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-medium text-teal-950 dark:text-teal-50">
                    {label.brandName}
                    {label.genericName && label.genericName !== label.brandName && (
                      <span className="ml-1.5 font-normal text-teal-900/60 dark:text-teal-200/60">
                        ({label.genericName})
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-teal-900/60 dark:text-teal-200/60">
                    {formatDate(label.effectiveTime)}
                  </span>
                </div>
                {label.manufacturer && (
                  <p className="mt-0.5 text-xs text-teal-900/60 dark:text-teal-200/60">
                    {label.manufacturer}
                  </p>
                )}
                <p className="mt-2 text-sm text-teal-950/70 dark:text-teal-100/70">
                  {label.indicationSnippet}…
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Phase chart + filterable trial list (client-side interactivity) */}
      <TrialExplorer
        trials={recruitingTrials.map(({ nctId, title, status, phases, briefSummary, url }) => ({
          nctId,
          title,
          status,
          phases,
          briefSummary,
          url,
        }))}
        totalRecruiting={stats.byStatus.RECRUITING}
      />
    </div>
  );
}

function StatTile({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total?: number;
  color?: string;
}) {
  const pct = total && total > 0 ? Math.round((value / total) * 100) : null;
  return (
    <div className="rounded-2xl border border-teal-100 bg-white/70 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md motion-reduce:transition-none dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-700">
      <p className="text-xs text-teal-900/60 dark:text-teal-200/60">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-teal-950 dark:text-teal-50">
        {value.toLocaleString()}
      </p>
      {pct !== null && (
        <>
          <div className="mt-2 h-1.5 w-full rounded-full bg-teal-50 dark:bg-teal-950/40" aria-hidden="true">
            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
          </div>
          <p className="mt-1 text-xs text-teal-900/60 dark:text-teal-200/60">{pct}% of all trials</p>
        </>
      )}
    </div>
  );
}
