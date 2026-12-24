import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const STAGES = ["Discovery", "Screening", "Diligence", "Interview", "Decision"] as const;
export type TrackedStage = (typeof STAGES)[number];

const text = z.string().max(2000);
const link = z
  .string()
  .max(2000)
  .refine((u) => u.startsWith("https://"), "Must be an https link");

const ProfileSchema = z.object({
  id: z.string().regex(/^gh-[A-Za-z0-9-]+$/),
  login: text.min(1),
  name: text.min(1),
  avatarUrl: link,
  bio: text,
  location: text,
  company: text,
  blog: text,
  followers: z.number(),
  publicRepos: z.number(),
  htmlUrl: link,
  topRepo: z
    .object({
      name: text,
      description: text,
      stars: z.number(),
      language: text,
      url: link,
    })
    .optional(),
});
export type FounderProfile = z.infer<typeof ProfileSchema>;

export type TrackedFounder = {
  founderKey: string;
  stage: TrackedStage;
  profile: FounderProfile;
  createdAt: string;
  score: number | null;
  /** Missing facts and contradictions reported by the latest AI analysis. */
  openQuestions: string[];
  hasMemo: boolean;
};

const KeyInput = z.object({ founder_key: z.string().min(1) });

export const listTrackedFounders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<TrackedFounder[]> => {
    const db = context.supabase;
    const [tracked, scores, memos] = await Promise.all([
      db
        .from("tracked_founders")
        .select("founder_key, stage, profile, created_at")
        .order("created_at", { ascending: false }),
      db
        .from("founder_scores")
        .select("founder_key, total, components")
        .order("created_at", { ascending: false }),
      db.from("investment_memos").select("founder_key"),
    ]);
    const error = tracked.error ?? scores.error ?? memos.error;
    if (error) throw new Error(error.message);

    const latest = new Map<string, { total: number; components: unknown }>();
    for (const s of scores.data ?? []) if (!latest.has(s.founder_key)) latest.set(s.founder_key, s);
    const withMemo = new Set((memos.data ?? []).map((m) => m.founder_key));

    return (tracked.data ?? []).map((row) => {
      const score = latest.get(row.founder_key);
      const trust = (
        score?.components as {
          _trust?: { gaps_disclosed?: string[]; contradictions?: string[] };
        } | null
      )?._trust;
      return {
        founderKey: row.founder_key,
        stage: row.stage as TrackedStage,
        profile: row.profile as FounderProfile,
        createdAt: row.created_at,
        score: score?.total ?? null,
        openQuestions: [...(trust?.contradictions ?? []), ...(trust?.gaps_disclosed ?? [])],
        hasMemo: withMemo.has(row.founder_key),
      };
    });
  });

export const saveFounder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => ProfileSchema.parse(data))
  .handler(async ({ data, context }) => {
    // Saving again refreshes the profile but keeps the current stage.
    const { error } = await context.supabase
      .from("tracked_founders")
      .upsert(
        { user_id: context.userId, founder_key: data.id, profile: data },
        { onConflict: "user_id,founder_key" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setFounderStage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => KeyInput.extend({ stage: z.enum(STAGES) }).parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("tracked_founders")
      .update({ stage: data.stage })
      .eq("founder_key", data.founder_key);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Stops tracking a founder. Their scores, memory and memos are kept. */
export const removeFounder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => KeyInput.parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("tracked_founders")
      .delete()
      .eq("founder_key", data.founder_key);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
