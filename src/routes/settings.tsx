import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { getThesis, saveThesis, type Thesis } from "@/lib/thesis.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · New Founders" },
      { name: "description", content: "Configure your investment thesis and workspace." },
    ],
  }),
  component: Settings,
});

const sectorOptions = ["AI Infra", "Healthcare AI", "Fintech", "DevTools", "Bio × AI", "Robotics", "Climate"];
const geoOptions = ["North America", "Europe", "LatAm", "SEA", "India", "Africa"];
const stageOptions = ["Pre-seed", "Seed", "Series A"];

const EMPTY: Thesis = {
  sectors: [],
  geographies: [],
  stages: [],
  checkSize: null,
  ownershipTarget: null,
  risk: 50,
};

function Settings() {
  const load = useServerFn(getThesis);
  const query = useQuery({
    queryKey: ["thesis"],
    queryFn: () => load(),
    refetchOnWindowFocus: false,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Settings
      </div>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Investment thesis</h1>
      {query.data !== undefined ? (
        <ThesisForm initial={query.data ?? EMPTY} />
      ) : (
        <p className="mt-6 text-sm text-muted-foreground">
          {query.error ? `Couldn't load your thesis: ${query.error.message}` : "Loading…"}
        </p>
      )}
    </div>
  );
}

function ThesisForm({ initial }: { initial: Thesis }) {
  const qc = useQueryClient();
  const saveFn = useServerFn(saveThesis);
  const [sectors, setSectors] = useState(new Set(initial.sectors));
  const [geos, setGeos] = useState(new Set(initial.geographies));
  const [stages, setStages] = useState(new Set(initial.stages));
  const [check, setCheck] = useState(
    initial.checkSize === null ? "" : String(initial.checkSize / 1_000_000),
  );
  const [ownership, setOwnership] = useState(
    initial.ownershipTarget === null ? "" : String(initial.ownershipTarget),
  );
  const [risk, setRisk] = useState(initial.risk);

  const save = useMutation({
    mutationFn: (thesis: Thesis) => saveFn({ data: thesis }),
    onSuccess: (_res, thesis) => {
      qc.setQueryData(["thesis"], thesis);
      toast.success("Thesis saved");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate({
      sectors: [...sectors],
      geographies: [...geos],
      stages: [...stages],
      checkSize: check === "" ? null : Math.round(Number(check) * 1_000_000),
      ownershipTarget: ownership === "" ? null : Number(ownership),
      risk,
    });
  }

  const toggle = (s: Set<string>, set: (v: Set<string>) => void, v: string) => {
    const n = new Set(s);
    n.has(v) ? n.delete(v) : n.add(v);
    set(n);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Section title="What you invest in" subtitle="Used when writing investment memos.">
        <Field label="Preferred sectors">
          <div className="flex flex-wrap gap-2">
            {sectorOptions.map((s) => (
              <Chip key={s} active={sectors.has(s)} onClick={() => toggle(sectors, setSectors, s)}>{s}</Chip>
            ))}
          </div>
        </Field>
        <Field label="Preferred geography">
          <div className="flex flex-wrap gap-2">
            {geoOptions.map((s) => (
              <Chip key={s} active={geos.has(s)} onClick={() => toggle(geos, setGeos, s)}>{s}</Chip>
            ))}
          </div>
        </Field>
        <Field label="Preferred stage">
          <div className="flex flex-wrap gap-2">
            {stageOptions.map((s) => (
              <Chip key={s} active={stages.has(s)} onClick={() => toggle(stages, setStages, s)}>{s}</Chip>
            ))}
          </div>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Check size (USD, millions)">
            <Input type="number" min={0} max={2000} step="any" value={check} onChange={(e) => setCheck(e.target.value)} className="bg-surface" />
          </Field>
          <Field label="Ownership target (%)">
            <Input type="number" min={0} max={100} step="any" value={ownership} onChange={(e) => setOwnership(e.target.value)} className="bg-surface" />
          </Field>
        </div>
        <Field label={`Risk tolerance · ${risk}/100`}>
          <input
            type="range"
            min={0}
            max={100}
            value={risk}
            onChange={(e) => setRisk(Number(e.target.value))}
            className="w-full accent-[color:var(--primary)]"
          />
        </Field>
      </Section>

      <button
        type="submit"
        disabled={save.isPending}
        className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
      >
        {save.isPending ? "Saving…" : "Save thesis"}
      </button>
    </form>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-xl border border-border bg-card p-5">
      <div className="text-sm font-semibold">{title}</div>
      <div className="text-xs text-muted-foreground">{subtitle}</div>
      <div className="mt-4 space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      {children}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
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
