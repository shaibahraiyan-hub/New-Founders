import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Github, Globe, Mail, MapPin } from "lucide-react";
import { listListings, type Listing } from "@/lib/listings.functions";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
});

/** Startups whose founders signed up and said they want an investor. */
export function StartupListings({ text, industry }: { text: string; industry?: string }) {
  const load = useServerFn(listListings);
  const query = useQuery({ queryKey: ["listings"], queryFn: () => load() });

  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const all = query.data ?? [];
  const shown = all.filter((l) => {
    const haystack =
      `${l.company} ${l.founder_name} ${l.pitch} ${l.description} ${l.industry} ${l.location}`.toLowerCase();
    return (!industry || l.industry === industry) && words.every((w) => haystack.includes(w));
  });

  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Looking for investors</h2>
        <Link
          to="/my-startup"
          className="shrink-0 text-sm font-medium text-primary hover:underline"
        >
          Add your startup
        </Link>
      </div>
      <p className="text-xs text-muted-foreground">
        Added by the founders themselves. New Founders hasn't checked these details.
      </p>
      {shown.length > 0 ? (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((l) => (
            <ListingCard key={l.user_id} listing={l} />
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {query.isLoading
            ? "Loading startups…"
            : query.error
              ? `Couldn't load startups: ${query.error.message}`
              : all.length
                ? "No startups match this search."
                : "No startups have signed up yet."}
        </p>
      )}
    </section>
  );
}

function ListingCard({ listing: l }: { listing: Listing }) {
  const external = "inline-flex items-center gap-1 text-primary hover:underline";
  return (
    <article className="flex flex-col rounded-xl border border-primary/40 bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 truncate font-semibold">{l.company}</h3>
        <span className="shrink-0 rounded bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
          {l.round}
          {l.raising_usd ? ` · ${money.format(l.raising_usd)}` : ""}
        </span>
      </div>
      <p className="mt-1 break-words text-sm">{l.pitch}</p>
      {l.description && (
        <details className="mt-2 text-sm text-muted-foreground">
          <summary className="cursor-pointer text-xs">More</summary>
          <p className="mt-1 whitespace-pre-line break-words">{l.description}</p>
        </details>
      )}
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>{l.industry}</span>
        {l.location && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" /> {l.location}
          </span>
        )}
        {l.website && (
          <a href={l.website} target="_blank" rel="noreferrer nofollow" className={external}>
            <Globe className="h-3 w-3" /> Website
          </a>
        )}
        {l.github && (
          <a href={l.github} target="_blank" rel="noreferrer nofollow" className={external}>
            <Github className="h-3 w-3" /> GitHub
          </a>
        )}
      </div>
      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="min-w-0 truncate text-sm font-medium">{l.founder_name}</span>
          <a
            href={`mailto:${l.contact_email}`}
            title={l.contact_email}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            <Mail className="h-3.5 w-3.5" /> Contact
          </a>
        </div>
      </div>
    </article>
  );
}
