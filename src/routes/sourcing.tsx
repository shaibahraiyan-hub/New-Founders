import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Globe, Loader2, MapPin, Search, Star, TrendingUp } from "lucide-react";
import { StartupListings } from "@/components/startup-listings";
import { Input } from "@/components/ui/input";
import { useTrackedFounders, useTrackedMutations } from "@/hooks/use-tracked-founders";
import { INDUSTRIES, type Industry, type ProductSort } from "@/lib/products";
import { findProducts, type Product } from "@/lib/products.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sourcing")({
  head: () => ({
    meta: [
      { title: "Discover · New Founders" },
      {
        name: "description",
        content: "New products gaining stars on GitHub, and who builds them.",
      },
    ],
  }),
  component: Discover,
});

function Discover() {
  const [draft, setDraft] = useState("");
  const [text, setText] = useState("");
  const [industry, setIndustry] = useState<Industry | undefined>();
  const [sort, setSort] = useState<ProductSort>("stars");

  const findFn = useServerFn(findProducts);
  const products = useQuery({
    queryKey: ["products", text, industry, sort],
    queryFn: () => findFn({ data: { text: text || undefined, industry, sort } }),
    staleTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    retry: false,
    placeholderData: keepPreviousData,
  });

  const { data: tracked } = useTrackedFounders();
  const { save } = useTrackedMutations();
  const savedKeys = useMemo(() => new Set((tracked ?? []).map((t) => t.founderKey)), [tracked]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Discover startups</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Founders looking for investors, and new products gaining stars on GitHub.
      </p>

      <form
        className="mt-5 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setText(draft.trim());
        }}
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Search startups and products"
          placeholder="Search, e.g. invoice"
          className="h-10 border-border bg-surface text-sm"
        />
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Search className="h-4 w-4" /> Search
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Chip active={!industry} onClick={() => setIndustry(undefined)}>
          All
        </Chip>
        {INDUSTRIES.map((i) => (
          <Chip key={i} active={industry === i} onClick={() => setIndustry(i)}>
            {i}
          </Chip>
        ))}
      </div>

      <StartupListings text={text} industry={industry} />

      <div className="mt-10 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Rising on GitHub</h2>
          <p className="text-xs text-muted-foreground">
            Launched in the last year, updated in the last month, 20 to 5,000 stars.
          </p>
        </div>
        <select
          aria-label="Sort by"
          value={sort}
          onChange={(e) => setSort(e.target.value as ProductSort)}
          className="h-8 shrink-0 rounded-md border border-border bg-surface px-2 text-xs"
        >
          <option value="stars">Most stars</option>
          <option value="growth">Fastest growing</option>
        </select>
      </div>

      {products.isFetching && (
        <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Searching GitHub…
        </p>
      )}
      {products.error && !products.isFetching && (
        <p className="mt-6 text-sm text-destructive">
          {products.error.message}{" "}
          <button onClick={() => products.refetch()} className="font-medium underline">
            Try again
          </button>
        </p>
      )}
      {products.data?.length === 0 && !products.isFetching && (
        <p className="mt-6 text-sm text-muted-foreground">
          No products found. Try fewer words or another industry.
        </p>
      )}

      {!products.error && (
        <div
          className={cn(
            "mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3",
            products.isPlaceholderData && "opacity-50",
          )}
        >
          {products.data?.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              saved={savedKeys.has(p.profile?.id ?? "")}
              saving={save.isPending && save.variables?.id === p.profile?.id}
              onSave={() => p.profile && save.mutate(p.profile)}
            />
          ))}
        </div>
      )}

      <p className="mt-6 text-xs text-muted-foreground">
        "Founder" and "Raising" appear only when someone says so on their public GitHub profile or
        product description. Most people don't, so a missing label doesn't mean they aren't looking.
      </p>
    </div>
  );
}

function ProductCard({
  product: p,
  saved,
  saving,
  onSave,
}: {
  product: Product;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  const launched = new Date(p.createdAt).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
  return (
    <article className="flex flex-col rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <a
          href={p.url}
          target="_blank"
          rel="noreferrer"
          className="min-w-0 truncate font-semibold hover:text-primary"
        >
          {p.name}
        </a>
        <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums">
          <Star className="h-4 w-4 fill-current text-[color:var(--warning)]" />
          {p.stars.toLocaleString()}
        </span>
      </div>
      <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">
        {p.description || "No description."}
      </p>

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <TrendingUp className="h-3 w-3" /> about {p.starsPerMonth.toLocaleString()} stars a month
        </span>
        <span>Launched {launched}</span>
        {p.website && (
          <a
            href={p.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            <Globe className="h-3 w-3" /> Website
          </a>
        )}
      </div>

      <div className="mt-auto pt-4">
        <div className="flex items-center gap-2 border-t border-border pt-3">
          <img src={p.ownerAvatar} alt="" className="h-8 w-8 rounded-full" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-medium">{p.owner}</span>
              {p.isTeam && <Label>Team</Label>}
              {p.founder && <Label>Founder</Label>}
              {p.raising && <Label>Raising</Label>}
            </div>
            {p.profile?.location && (
              <div className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                <MapPin className="h-3 w-3 shrink-0" /> {p.profile.location}
              </div>
            )}
          </div>
          {saved && p.profile ? (
            <Link
              to="/founders/$id"
              params={{ id: p.profile.id }}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Open
            </Link>
          ) : (
            <button
              onClick={onSave}
              disabled={saving || !p.profile}
              title={p.profile ? undefined : "GitHub didn't return this owner's details"}
              className="shrink-0 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function Label({ children }: { children: string }) {
  return (
    <span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
      {children}
    </span>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        active
          ? "border-primary/50 bg-primary/15 text-primary"
          : "border-border bg-surface text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
