import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { FormEvent, ReactNode } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteMyListing,
  getMyListing,
  LISTING_INDUSTRIES,
  ROUNDS,
  saveMyListing,
  type Listing,
  type ListingInput,
} from "@/lib/listings.functions";

export const Route = createFileRoute("/my-startup")({
  head: () => ({
    meta: [
      { title: "My startup · New Founders" },
      { name: "description", content: "Add your startup so investors can find you." },
    ],
  }),
  component: MyStartup,
});

const KEY = ["my-listing"];

function MyStartup() {
  const load = useServerFn(getMyListing);
  const query = useQuery({ queryKey: KEY, queryFn: () => load(), refetchOnWindowFocus: false });

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">My startup</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Looking for an investor? Add your startup and it appears at the top of Discover.
      </p>
      {query.data !== undefined ? (
        <ListingForm key={query.data ? "edit" : "new"} listing={query.data} />
      ) : (
        <p className="mt-6 text-sm text-muted-foreground">
          {query.error ? `Couldn't load your startup: ${query.error.message}` : "Loading…"}
        </p>
      )}
    </div>
  );
}

function ListingForm({ listing }: { listing: Listing | null }) {
  const qc = useQueryClient();
  const saveFn = useServerFn(saveMyListing);
  const deleteFn = useServerFn(deleteMyListing);
  const onError = (err: Error) => toast.error(err.message);

  const save = useMutation({
    mutationFn: (data: ListingInput) => saveFn({ data }),
    onSuccess: (saved) => {
      qc.setQueryData(KEY, saved);
      qc.invalidateQueries({ queryKey: ["listings"] });
      toast.success(saved.published ? "Your startup is live on Discover" : "Saved, but hidden");
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => deleteFn(),
    onSuccess: () => {
      qc.setQueryData(KEY, null);
      qc.invalidateQueries({ queryKey: ["listings"] });
      toast.success("Your startup was deleted");
    },
    onError,
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "");
    save.mutate({
      company: get("company"),
      founder_name: get("founder_name"),
      pitch: get("pitch"),
      description: get("description"),
      industry: get("industry"),
      location: get("location"),
      round: get("round") as Listing["round"],
      raising_usd: get("raising_usd") ? Number(get("raising_usd")) : null,
      website: get("website"),
      github: get("github"),
      contact_email: get("contact_email"),
      published: form.has("published"),
    });
  }

  const select = "h-9 w-full rounded-md border border-border bg-surface px-2 text-sm";
  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Startup name">
          <Input name="company" required maxLength={100} defaultValue={listing?.company} />
        </Field>
        <Field label="Your name">
          <Input
            name="founder_name"
            required
            maxLength={100}
            defaultValue={listing?.founder_name}
          />
        </Field>
      </div>
      <Field label="One-line pitch">
        <Input
          name="pitch"
          required
          maxLength={160}
          placeholder="What you make, and for whom"
          defaultValue={listing?.pitch}
        />
      </Field>
      <Field label="More about it (optional)">
        <Textarea
          name="description"
          rows={4}
          maxLength={2000}
          placeholder="Progress so far, customers, team, what the money is for"
          defaultValue={listing?.description}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Industry">
          <select name="industry" className={select} defaultValue={listing?.industry}>
            {LISTING_INDUSTRIES.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </Field>
        <Field label="Location (optional)">
          <Input name="location" maxLength={100} defaultValue={listing?.location} />
        </Field>
        <Field label="Round">
          <select name="round" className={select} defaultValue={listing?.round}>
            {ROUNDS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="Raising, in US dollars (optional)">
          <Input
            name="raising_usd"
            type="number"
            min={1}
            max={1_000_000_000}
            placeholder="500000"
            defaultValue={listing?.raising_usd ?? ""}
          />
        </Field>
        <Field label="Website (optional)">
          <Input
            name="website"
            maxLength={290}
            placeholder="example.com"
            defaultValue={listing?.website}
          />
        </Field>
        <Field label="GitHub (optional)">
          <Input
            name="github"
            maxLength={290}
            placeholder="github.com/you/project"
            defaultValue={listing?.github}
          />
        </Field>
      </div>
      <Field label="Contact email for investors">
        <Input
          name="contact_email"
          type="email"
          required
          maxLength={254}
          defaultValue={listing?.contact_email}
        />
      </Field>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="published"
          defaultChecked={listing?.published ?? true}
          className="mt-1"
        />
        <span>
          Show on Discover
          <span className="block text-xs text-muted-foreground">
            Anyone with a New Founders account will see everything here, including your contact
            email.
          </span>
        </span>
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={save.isPending}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
        {listing && (
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => window.confirm("Delete your startup profile?") && remove.mutate()}
            className="text-sm text-muted-foreground hover:text-destructive"
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
