import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ExternalLink, Github, GraduationCap, MapPin, Star, Trash2 } from "lucide-react";
import { AIAnalysisCard } from "@/components/founder-analysis";
import { FounderMemo } from "@/components/founder-memo";
import { MemoryTab } from "@/components/founder-memory";
import { TrackedStatus } from "@/components/tracked-card";
import { useTrackedFounders, useTrackedMutations } from "@/hooks/use-tracked-founders";
import { enrichFounder, type EnrichResult } from "@/lib/enrich.functions";
import { toSnapshot } from "@/lib/founder-snapshot";
import { STAGES, type TrackedFounder, type TrackedStage } from "@/lib/tracked.functions";
import { cn } from "@/lib/utils";

const tabs = ["Overview", "Research", "Notes", "Memo"] as const;

export function TrackedWorkspace({ founderKey }: { founderKey: string }) {
  const query = useTrackedFounders();
  const founder = query.data?.find((f) => f.founderKey === founderKey);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        to="/founders"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All founders
      </Link>
      {founder ? (
        <Workspace founder={founder} />
      ) : (
        <TrackedStatus query={query} empty="You haven't saved this founder." />
      )}
    </div>
  );
}

function Workspace({ founder }: { founder: TrackedFounder }) {
  const p = founder.profile;
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const navigate = useNavigate();
  const { setStage, remove } = useTrackedMutations();
  const enrichFn = useServerFn(enrichFounder);
  const signals = useQuery<EnrichResult>({
    queryKey: ["enrich", founder.founderKey],
    queryFn: () => enrichFn({ data: { name: p.name, githubHandle: p.login } }),
    staleTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  return (
    <>
      <div className="mt-3 flex flex-wrap items-start gap-4 rounded-xl border border-border bg-card p-5">
        <img src={p.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{p.name}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <a
              href={p.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <Github className="h-3.5 w-3.5" /> @{p.login}
            </a>
            {p.company && <span>{p.company}</span>}
            {p.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {p.location}
              </span>
            )}
          </div>
          {p.bio && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{p.bio}</p>}
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Pipeline stage"
            value={founder.stage}
            disabled={setStage.isPending}
            onChange={(e) =>
              setStage.mutate({
                founderKey: founder.founderKey,
                stage: e.target.value as TrackedStage,
              })
            }
            className="h-9 rounded-md border border-border bg-surface px-2 text-sm"
          >
            {STAGES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            title="Stop tracking"
            aria-label="Stop tracking"
            disabled={remove.isPending}
            onClick={() => {
              if (!window.confirm(`Stop tracking ${p.name}? Notes, scores and memos are kept.`))
                return;
              remove.mutate(founder.founderKey, { onSuccess: () => navigate({ to: "/founders" }) });
            }}
            className="grid h-9 w-9 place-items-center rounded-md border border-border bg-surface text-muted-foreground hover:text-foreground"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-1 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              tab === t
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "Overview" && (
          <AIAnalysisCard snapshot={toSnapshot(founder, signals.data?.github)} />
        )}
        {tab === "Research" && (
          <Research
            data={signals.data}
            loading={signals.isLoading}
            error={signals.error}
            onRetry={() => signals.refetch()}
          />
        )}
        {tab === "Notes" && <MemoryTab founder={{ id: founder.founderKey, name: p.name }} />}
        {tab === "Memo" && (
          <FounderMemo founderKey={founder.founderKey} analyzed={founder.score !== null} />
        )}
      </div>
    </>
  );
}

function Research({
  data,
  loading,
  error,
  onRetry,
}: {
  data?: EnrichResult;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  if (loading)
    return <p className="text-sm text-muted-foreground">Fetching GitHub and Semantic Scholar…</p>;
  if (error || !data) {
    return (
      <p className="text-sm text-muted-foreground">
        Couldn't load research: {error?.message}{" "}
        <button onClick={onRetry} className="font-medium text-primary hover:underline">
          Try again
        </button>
      </p>
    );
  }
  const { github: gh, scholar: sc, errors } = data;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Github className="h-4 w-4" /> GitHub
        </h2>
        {gh ? (
          <>
            <p className="mt-1 text-xs text-muted-foreground">
              {gh.followers.toLocaleString()} followers · {gh.publicRepos} repos ·{" "}
              {gh.aggregateStars.toLocaleString()} stars on recent repos
            </p>
            <ul className="mt-3 space-y-2">
              {gh.topRepos.map((r) => (
                <li key={r.name} className="rounded-md border border-border bg-surface p-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate font-medium hover:text-primary"
                    >
                      {r.name}
                    </a>
                    <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
                      <Star className="h-3 w-3" /> {r.stars.toLocaleString()}
                    </span>
                  </div>
                  {r.description && (
                    <p className="mt-1 line-clamp-2 text-muted-foreground">{r.description}</p>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {errors.github ?? "No GitHub data found."}
          </p>
        )}
      </section>
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <GraduationCap className="h-4 w-4" /> Semantic Scholar
        </h2>
        {sc ? (
          <>
            <p className="mt-1 text-xs text-[color:var(--warning)]">
              Matched by name only, so this may be a different person. Not used in the AI analysis.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {sc.name} · {sc.paperCount} papers · {sc.citationCount.toLocaleString()} citations
            </p>
            <a
              href={sc.profileUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              View profile <ExternalLink className="h-3 w-3" />
            </a>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {errors.scholar ?? "No matching author found."}
          </p>
        )}
      </section>
    </div>
  );
}
