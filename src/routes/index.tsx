import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, FileText, TrendingUp, Users } from "lucide-react";
import { KpiCard } from "@/components/kpi-card";
import { Pipeline } from "@/components/pipeline";
import { TrackedCard, TrackedStatus } from "@/components/tracked-card";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useTrackedFounders } from "@/hooks/use-tracked-founders";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · New Founders" },
      { name: "description", content: "Mission control for your investment pipeline." },
    ],
  }),
  component: Dashboard,
});

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function Dashboard() {
  const { firstName } = useCurrentUser();
  const query = useTrackedFounders();
  const founders = query.data ?? [];
  const scores = founders.flatMap((f) => (f.score === null ? [] : [f.score]));
  const average = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : null;
  const newThisWeek = founders.filter(
    (f) => Date.now() - new Date(f.createdAt).getTime() < WEEK_MS,
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Mission control
      </div>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
        Welcome back, {firstName}
      </h1>

      {founders.length === 0 ? (
        <>
          <TrackedStatus
            query={query}
            empty="Save your first founder to start building a pipeline."
          />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Looking for an investor instead?{" "}
            <Link to="/my-startup" className="font-medium text-primary hover:underline">
              Add your startup
            </Link>
          </p>
        </>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard label="Founders saved" value={founders.length} icon={Users} />
            <KpiCard label="New this week" value={newThisWeek} icon={TrendingUp} />
            <KpiCard
              label="With a memo"
              value={founders.filter((f) => f.hasMemo).length}
              icon={FileText}
            />
            {average !== null && (
              <KpiCard label="Average AI score" value={average} suffix="/100" icon={Activity} />
            )}
          </div>

          <div className="mt-6">
            <Pipeline founders={founders} />
          </div>

          <div className="mt-8 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold tracking-tight">Recently saved</h2>
            <Link to="/founders" className="text-xs font-medium text-primary hover:underline">
              See all
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {founders.slice(0, 6).map((f) => (
              <TrackedCard key={f.founderKey} founder={f} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
