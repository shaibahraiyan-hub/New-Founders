import { Link } from "@tanstack/react-router";
import { ArrowUpRight, FileText, MapPin, Star } from "lucide-react";
import type { TrackedFounder } from "@/lib/tracked.functions";

export function TrackedCard({ founder }: { founder: TrackedFounder }) {
  const p = founder.profile;
  return (
    <Link
      to="/founders/$id"
      params={{ id: founder.founderKey }}
      className="flex flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30"
    >
      <div className="flex items-start gap-3">
        <img src={p.avatarUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="truncate text-sm font-semibold text-foreground">{p.name}</div>
            <span className="shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              {founder.stage}
            </span>
          </div>
          <div className="truncate text-xs text-muted-foreground">
            @{p.login}
            {p.company ? ` · ${p.company}` : ""}
          </div>
          {p.location && (
            <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
              <MapPin className="h-3 w-3" /> {p.location}
            </div>
          )}
        </div>
      </div>
      {p.topRepo && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs font-medium">
          <span className="truncate">{p.topRepo.name}</span>
          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
            <Star className="h-3 w-3" /> {p.topRepo.stars.toLocaleString()}
          </span>
        </div>
      )}
      {p.bio && <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{p.bio}</p>}
      <div className="mt-auto flex items-center justify-between pt-3 text-xs">
        <span className="text-muted-foreground">
          {founder.score === null ? (
            "Not analyzed yet"
          ) : (
            <>
              AI score <span className="font-semibold text-foreground">{founder.score}/100</span>
            </>
          )}
          {founder.hasMemo && (
            <span className="ml-2 inline-flex items-center gap-1">
              <FileText className="h-3 w-3" /> Memo
            </span>
          )}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-primary">
          Open <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}

/** Loading, error and empty states shared by every page that lists saved founders. */
export function TrackedStatus({
  query,
  empty = "No founders saved yet.",
}: {
  query: { isLoading: boolean; error: Error | null; refetch: () => unknown };
  empty?: string;
}) {
  const box =
    "mt-6 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground";
  if (query.isLoading) return <div className={box}>Loading founders…</div>;
  if (query.error) {
    return (
      <div className={box}>
        Couldn't load your founders: {query.error.message}{" "}
        <button
          onClick={() => query.refetch()}
          className="font-medium text-primary hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }
  return (
    <div className={box}>
      {empty}{" "}
      <Link to="/sourcing" className="font-medium text-primary hover:underline">
        Discover products
      </Link>
    </div>
  );
}
