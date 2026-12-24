import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ThesisSchema = z.object({
  sectors: z.array(z.string().max(60)).max(20),
  geographies: z.array(z.string().max(60)).max(20),
  stages: z.array(z.string().max(60)).max(20),
  /** US dollars */
  checkSize: z.number().int().min(0).max(2_000_000_000).nullable(),
  ownershipTarget: z.number().min(0).max(100).nullable(),
  risk: z.number().int().min(0).max(100),
});
export type Thesis = z.infer<typeof ThesisSchema>;

export const getThesis = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Thesis | null> => {
    const { data, error } = await context.supabase
      .from("thesis_settings")
      .select("sectors, geographies, stages, check_size_max, ownership_target, risk_tolerance")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
      sectors: data.sectors,
      geographies: data.geographies,
      stages: data.stages,
      checkSize: data.check_size_max,
      ownershipTarget: data.ownership_target,
      risk: Number(data.risk_tolerance ?? 50),
    };
  });

export const saveThesis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => ThesisSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("thesis_settings").upsert({
      user_id: context.userId,
      sectors: data.sectors,
      geographies: data.geographies,
      stages: data.stages,
      check_size_max: data.checkSize,
      ownership_target: data.ownershipTarget,
      risk_tolerance: String(data.risk),
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
