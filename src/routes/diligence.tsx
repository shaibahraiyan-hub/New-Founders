import { createFileRoute, Link } from "@tanstack/react-router";
import { TrackedStatus } from "@/components/tracked-card";
import { useTrackedFounders } from "@/hooks/use-tracked-founders";

export const Route = createFileRoute("/diligence")({
  head: () => ({
    meta: [
      { title: "Diligence · New Founders" },
      { name: "description", content: "Open questions for the founders you're evaluating." },
    ],
  }),
  component: Diligence,
});

function Diligence() {
  const query = useTrackedFounders();
  const active = (query.data ?? []).filter(
    (f) => f.stage === "Diligence" || f.stage === "Interview",
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Diligence
      </div>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Active diligence</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Founders in the Diligence or Interview stage, with what the AI analysis couldn't confirm.
      </p>

      {active.length === 0 && (
        <TrackedStatus
          query={query}
          empty="No founders in diligence. Change a founder's stage in their workspace."
        />
      )}
      <div className="mt-6 space-y-3">
        {active.map((f) => (
          <div key={f.founderKey} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-4">
              <Link
                to="/founders/$id"
                params={{ id: f.founderKey }}
                className="text-sm font-semibold hover:text-primary"
              >
                {f.profile.name}
              </Link>
              <span className="text-xs text-muted-foreground">
                {f.stage}
                {f.score !== null && ` · ${f.score}/100`}
              </span>
            </div>
            {f.openQuestions.length > 0 ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {f.openQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                {f.score === null
                  ? "Run the AI analysis to list open questions."
                  : "The latest analysis raised no open questions."}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
