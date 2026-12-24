import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Github, Sparkles } from "lucide-react";
import { TrackedStatus } from "@/components/tracked-card";
import { TRACKED_KEY, useTrackedFounders } from "@/hooks/use-tracked-founders";
import { toSnapshot } from "@/lib/founder-snapshot";
import { analyzeFounder, getLatestAnalysis } from "@/lib/scoring.functions";
import type { TrackedFounder } from "@/lib/tracked.functions";

export const Route = createFileRoute("/screening")({
  head: () => ({
    meta: [
      { title: "Screening · New Founders" },
      { name: "description", content: "Three independent panels: Founder, Market, Idea-Market fit." },
    ],
  }),
  component: Screening,
});

type AxisView = {
  score: number;
  confidence: number;
  strengths: string[];
  weaknesses: string[];
  evidence: string[];
};

function Screening() {
  const query = useTrackedFounders();
  const founders = query.data ?? [];
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected = founders.find((f) => f.founderKey === selectedKey) ?? founders[0] ?? null;

  const qc = useQueryClient();
  const analyzeFn = useServerFn(analyzeFounder);
  const latestFn = useServerFn(getLatestAnalysis);
  const latest = useQuery({
    queryKey: ["analysis", selected?.founderKey],
    queryFn: () => latestFn({ data: { founder_key: selected!.founderKey } }),
    enabled: selected !== null,
  });
  const mutation = useMutation({
    mutationFn: (f: TrackedFounder) =>
      analyzeFn({ data: { founder_key: f.founderKey, snapshot: toSnapshot(f) } }),
    onSuccess: async (_res, f) => {
      await qc.invalidateQueries({ queryKey: ["analysis", f.founderKey] });
      await qc.invalidateQueries({ queryKey: TRACKED_KEY });
    },
  });

  const axes = latest.data?.axes;
  const current = axes?.founder ? axes : null;
  const company = selected?.profile.company || selected?.profile.login || "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Screening
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Independent evaluation
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Score each saved founder on separate founder, market and idea panels.
          </p>
        </div>
      </div>

      {founders.length === 0 && <TrackedStatus query={query} />}

      {founders.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {founders.map((x) => {
            const active = selected?.founderKey === x.founderKey;
            return (
              <button
                key={x.founderKey}
                onClick={() => setSelectedKey(x.founderKey)}
                className={
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors " +
                  (active
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground")
                }
              >
                <img src={x.profile.avatarUrl} alt="" className="h-4 w-4 rounded-full" />
                {x.profile.name}
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="mt-6 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src={selected.profile.avatarUrl} alt={selected.profile.name} className="h-10 w-10 rounded-full" />
              <div>
                <div className="text-sm font-semibold">{selected.profile.name}</div>
                <div className="text-xs text-muted-foreground">
                  {selected.profile.bio || `@${selected.profile.login} · ${selected.profile.followers} followers`}
                </div>
              </div>
              <a
                href={selected.profile.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
              >
                <Github className="h-3 w-3" /> Profile
              </a>
            </div>
            <button
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(selected)}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {mutation.isPending ? "Analyzing…" : current ? "Re-run AI screening" : "Run AI screening"}
            </button>
          </div>
          {mutation.isError && (
            <div className="mt-3 text-xs text-destructive">
              {(mutation.error as Error)?.message ?? "Analysis failed"}
            </div>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {current ? (
          <>
            <Panel title="Founder" axisView={axis(current.founder)} company={company} />
            <Panel title="Market" axisView={axis(current.market)} company={company} />
            <Panel title="Idea vs Market" axisView={axis(current.idea)} company={company} />
          </>
        ) : (
          <div className="lg:col-span-3 rounded-xl border border-dashed border-border bg-card/40 p-10 text-center text-sm text-muted-foreground">
            {selected
              ? latest.isLoading
                ? "Loading previous results…"
                : latest.error
                  ? `Couldn't load results: ${latest.error.message}`
                  : "Run AI screening to score this founder on all three panels."
              : "Select a founder above to begin."}
          </div>
        )}
      </div>
    </div>
  );
}

function axis(a: {
  score?: number; confidence?: number; strengths?: string[]; weaknesses?: string[]; evidence?: string[];
} | null): AxisView {
  return {
    score: Math.max(0, Math.min(100, Math.round(a?.score ?? 0))),
    confidence: Math.max(0, Math.min(100, Math.round(a?.confidence ?? 0))),
    strengths: a?.strengths ?? [],
    weaknesses: a?.weaknesses ?? [],
    evidence: a?.evidence ?? [],
  };
}

function Panel({ title, axisView: e, company }: { title: string; axisView: AxisView; company: string }) {
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {title} panel
        </div>
        <div className="text-[11px] text-muted-foreground">{company}</div>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-semibold tabular-nums">{e.score}</span>
        <span className="text-xs text-muted-foreground">/100 · {e.confidence}% confidence</span>
      </div>
      <div className="mt-3 h-1 rounded-full bg-border">
        <div className="h-1 rounded-full bg-primary" style={{ width: `${e.score}%` }} />
      </div>

      <div className="mt-5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[color:var(--success)]">
          Strengths
        </div>
        <ul className="mt-1.5 space-y-1.5">
          {e.strengths.length ? e.strengths.map((s) => (
            <li key={s} className="flex gap-2 text-sm">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--success)]" />
              <span className="text-muted-foreground">{s}</span>
            </li>
          )) : <li className="text-xs text-muted-foreground/70">None cited</li>}
        </ul>
      </div>

      <div className="mt-4">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[color:var(--warning)]">
          Weaknesses
        </div>
        <ul className="mt-1.5 space-y-1.5">
          {e.weaknesses.length ? e.weaknesses.map((s) => (
            <li key={s} className="flex gap-2 text-sm">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--warning)]" />
              <span className="text-muted-foreground">{s}</span>
            </li>
          )) : <li className="text-xs text-muted-foreground/70">None cited</li>}
        </ul>
      </div>

      {e.evidence.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Evidence
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {e.evidence.map((ev) => (
              <span key={ev} className="rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] text-muted-foreground">
                {ev}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
