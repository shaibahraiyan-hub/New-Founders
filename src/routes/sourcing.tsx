import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Github,
  Linkedin,
  Loader2,
  MapPin,
  Search,
  Star,
  Users,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useTrackedFounders, useTrackedMutations } from "@/hooks/use-tracked-founders";
import { discoverFoundersOnGitHub, type DiscoveredFounder } from "@/lib/discover.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sourcing")({
  head: () => ({
    meta: [
      { title: "Sourcing · New Founders" },
      { name: "description", content: "Discover exceptional first-time founders with live GitHub signals." },
    ],
  }),
  component: Sourcing,
});

const examples = [
  "AI infrastructure founder in Berlin",
  "Healthcare AI with no prior VC funding",
  "Technical founder building enterprise SaaS",
];

const industries = ["AI Infrastructure", "Healthcare AI", "Fintech Infrastructure", "Robotics", "DevTools", "Bio × AI"];
const countries = ["United States", "Germany", "India", "United Kingdom", "Netherlands"];

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        active ? "border-primary/50 bg-primary/15 text-primary" : "border-border bg-surface text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

function Sourcing() {
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState<Set<string>>(new Set());
  const [country, setCountry] = useState<Set<string>>(new Set());
  const { data: tracked } = useTrackedFounders();
  const { save } = useTrackedMutations();
  const savedKeys = useMemo(() => new Set((tracked ?? []).map((t) => t.founderKey)), [tracked]);

  const discoverFn = useServerFn(discoverFoundersOnGitHub);

  const discover = useMutation({
    mutationFn: (vars: { query: string; industries: string[]; countries: string[] }) =>
      discoverFn({ data: { query: vars.query, industries: vars.industries, countries: vars.countries, limit: 12 } }),
  });

  const search = (query: string) =>
    discover.mutate({ query, industries: [...industry], countries: [...country] });

  const toggle = (s: Set<string>, setter: (v: Set<string>) => void, v: string) => {
    const n = new Set(s);
    n.has(v) ? n.delete(v) : n.add(v);
    setter(n);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Sourcing
      </div>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Discover founders</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Search public GitHub profiles, then save the people you want to evaluate.
      </p>

      <div className="mt-5 rounded-xl border border-border bg-card p-4 sm:p-5">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            search(q);
          }}
        >
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search founders"
            placeholder="Keywords or a place, e.g. robotics in Berlin"
            className="h-11 border-border bg-surface text-sm"
          />
          <button
            type="submit"
            disabled={discover.isPending}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {discover.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Search
          </button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Try:</span>
          {examples.map((e) => (
            <button
              key={e}
              disabled={discover.isPending}
              onClick={() => {
                setQ(e);
                search(e);
              }}
              className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs hover:text-foreground">
              {e}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-3 border-t border-border pt-4">
          <FilterRow label="Industry">
            {industries.map((i) => <Chip key={i} label={i} active={industry.has(i)} onClick={() => toggle(industry, setIndustry, i)} />)}
          </FilterRow>
          <FilterRow label="Country">
            {countries.map((c) => <Chip key={c} label={c} active={country.has(c)} onClick={() => toggle(country, setCountry, c)} />)}
          </FilterRow>
        </div>
      </div>

      {(discover.data || discover.isPending || discover.error) && (
        <div className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold tracking-tight">
              <Github className="mr-1.5 inline h-3.5 w-3.5" />
              Discovered on GitHub
              {discover.data && (
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  · {discover.data.founders.length} profiles
                </span>
              )}
            </h2>
            {discover.data && (
              <div className="max-w-md truncate text-[10px] text-muted-foreground" title={discover.data.query}>
                query: <span className="font-mono">{discover.data.query}</span>
              </div>
            )}
          </div>

          {discover.error && (
            <div className="mt-3 rounded-md border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-rose-700">
              GitHub search failed: {String((discover.error as Error).message)}
            </div>
          )}

          {discover.isPending && (
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Searching real GitHub profiles …
            </div>
          )}

          {!!discover.data?.skipped && (
            <p className="mt-2 text-xs text-[color:var(--warning)]">
              {discover.data.skipped} more matched but couldn't be loaded, probably because of
              GitHub's hourly limit. Try again later.
            </p>
          )}

          {discover.data && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {discover.data.founders.map((d) => (
                <DiscoveredCard
                  key={d.id}
                  f={d}
                  saved={savedKeys.has(d.id)}
                  saving={save.isPending && save.variables?.id === d.id}
                  onSave={() => save.mutate(d)}
                />
              ))}
              {discover.data.founders.length === 0 && (
                <div className="col-span-full rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  No GitHub matches — try loosening filters or a broader query.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {discover.isIdle && (
        <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Search above, try an example, or pick filters and press Search.
        </p>
      )}
    </div>
  );
}

function DiscoveredCard({
  f,
  saved,
  saving,
  onSave,
}: {
  f: DiscoveredFounder;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  const initials = f.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
      <div className="flex items-start gap-3">
        {f.avatarUrl ? (
          <img src={f.avatarUrl} alt={f.name} className="h-11 w-11 shrink-0 rounded-full object-cover" />
        ) : (
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary">{initials}</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="truncate text-sm font-semibold text-foreground">{f.name}</div>
            <span className="shrink-0 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">Discovered</span>
          </div>
          <div className="truncate text-xs text-muted-foreground">
            @{f.login}{f.company ? ` · ${f.company}` : ""}
          </div>
          {f.location && (
            <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
              <MapPin className="h-3 w-3" /> {f.location}
            </div>
          )}
        </div>
      </div>

      {f.bio && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{f.bio}</p>}

      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
        <div className="rounded border border-border bg-surface px-2 py-1">
          <div className="flex items-center gap-1 text-muted-foreground"><Users className="h-2.5 w-2.5" /> Followers</div>
          <div className="mt-0.5 font-semibold tabular-nums text-foreground">{f.followers.toLocaleString()}</div>
        </div>
        <div className="rounded border border-border bg-surface px-2 py-1">
          <div className="flex items-center gap-1 text-muted-foreground"><FileText className="h-2.5 w-2.5" /> Repos</div>
          <div className="mt-0.5 font-semibold tabular-nums text-foreground">{f.publicRepos}</div>
        </div>
      </div>

      {f.topRepo && (
        <a href={f.topRepo.url} target="_blank" rel="noreferrer"
          className="mt-2 block rounded-md border border-border bg-surface p-2 hover:border-primary/40">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="truncate">{f.topRepo.name}</span>
            <span className="shrink-0 text-muted-foreground"><Star className="mr-0.5 inline h-2.5 w-2.5" />{f.topRepo.stars.toLocaleString()}</span>
          </div>
          {f.topRepo.description && <div className="mt-0.5 line-clamp-2 text-[10px] text-muted-foreground">{f.topRepo.description}</div>}
        </a>
      )}

      {saved ? (
        <Link
          to="/founders/$id"
          params={{ id: f.id }}
          className="mt-2 inline-flex items-center justify-center gap-1 rounded-md border border-primary/40 bg-primary/10 py-1.5 text-xs font-semibold text-primary"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Saved · Open workspace
        </Link>
      ) : (
        <button
          onClick={onSave}
          disabled={saving}
          className="mt-2 inline-flex items-center justify-center gap-1 rounded-md bg-primary py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save founder"}
        </button>
      )}

      <div className="mt-2 flex gap-1.5">
        <a href={f.htmlUrl} target="_blank" rel="noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-border bg-surface py-1.5 text-[10px] font-semibold hover:border-primary/40">
          <Github className="h-3 w-3" /> Profile <ExternalLink className="h-2.5 w-2.5" />
        </a>
        <a href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(f.name + (f.company ? " " + f.company : ""))}`} target="_blank" rel="noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-border bg-surface py-1.5 text-[10px] font-semibold hover:border-primary/40">
          <Linkedin className="h-3 w-3" /> LinkedIn <ExternalLink className="h-2.5 w-2.5" />
        </a>
        {f.blog && (
          <a href={f.blog.startsWith("http") ? f.blog : `https://${f.blog}`} target="_blank" rel="noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-border bg-surface py-1.5 text-[10px] font-semibold hover:border-primary/40">
            Site <ExternalLink className="h-2.5 w-2.5" />
          </a>
        )}
      </div>
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-20 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
