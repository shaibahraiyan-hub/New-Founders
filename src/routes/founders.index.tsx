import { createFileRoute } from "@tanstack/react-router";
import { FounderCard } from "@/components/founder-card";
import { TrackedCard, TrackedStatus } from "@/components/tracked-card";
import { founders as samples } from "@/features/founders/data";
import { useTrackedFounders } from "@/hooks/use-tracked-founders";

export const Route = createFileRoute("/founders/")({
  head: () => ({
    meta: [
      { title: "Founder Workspace · New Founders" },
      { name: "description", content: "Every founder in your pipeline." },
    ],
  }),
  component: FoundersIndex,
});

function FoundersIndex() {
  const query = useTrackedFounders();
  const founders = query.data ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Founder Workspace
      </div>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Your founders</h1>

      {founders.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {founders.map((f) => (
            <TrackedCard key={f.founderKey} founder={f} />
          ))}
        </div>
      ) : (
        <TrackedStatus query={query} />
      )}

      <h2 className="mt-10 text-sm font-semibold tracking-tight">Sample profiles</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Made-up founders that show what a filled-in workspace looks like.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {samples.map((f) => (
          <FounderCard key={f.id} founder={f} />
        ))}
      </div>
    </div>
  );
}
