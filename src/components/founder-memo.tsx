import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import { TRACKED_KEY } from "@/hooks/use-tracked-founders";
import { generateMemo, getLatestMemo } from "@/lib/memo.functions";

export function FounderMemo({ founderKey, analyzed }: { founderKey: string; analyzed: boolean }) {
  const qc = useQueryClient();
  const getFn = useServerFn(getLatestMemo);
  const generateFn = useServerFn(generateMemo);
  const {
    data: memo,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["memo", founderKey],
    queryFn: () => getFn({ data: { founder_key: founderKey } }),
  });
  const generate = useMutation({
    mutationFn: () => generateFn({ data: { founder_key: founderKey } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["memo", founderKey] });
      await qc.invalidateQueries({ queryKey: TRACKED_KEY });
      toast.success("Memo written");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Investment memo</h2>
          <p className="text-xs text-muted-foreground">
            {memo
              ? `AI draft · ${new Date(memo.createdAt).toLocaleString()}`
              : "Written from the AI analysis, your notes and your thesis."}
          </p>
        </div>
        <button
          onClick={() => generate.mutate()}
          disabled={!analyzed || generate.isPending}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          <FileText className="h-3.5 w-3.5" />
          {generate.isPending ? "Writing…" : memo ? "Rewrite memo" : "Write memo"}
        </button>
      </div>

      {!memo && (
        <p className="mt-6 text-sm text-muted-foreground">
          {isLoading
            ? "Loading…"
            : error
              ? `Couldn't load the memo: ${error.message}`
              : analyzed
                ? "No memo yet."
                : "Run the AI analysis on the Overview tab first."}
        </p>
      )}

      {memo && (
        <div className="mt-6 max-w-3xl space-y-5 text-sm leading-relaxed">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-primary">{memo.recommendation}</span>
            <span className="text-xs text-muted-foreground">{memo.confidence}% confidence</span>
          </div>
          {memo.sections.map((s) => (
            <section key={s.title}>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-1 whitespace-pre-line text-muted-foreground">{s.body}</p>
            </section>
          ))}
          {memo.nextSteps.length > 0 && (
            <section>
              <h3 className="font-semibold">Next steps</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                {memo.nextSteps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
