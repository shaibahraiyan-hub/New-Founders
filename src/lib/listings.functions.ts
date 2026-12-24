import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { INDUSTRIES } from "./products";

export const LISTING_INDUSTRIES = [...INDUSTRIES, "Other"];
export const ROUNDS = ["Pre-seed", "Seed", "Series A", "Later"] as const;

const COLUMNS =
  "company, founder_name, pitch, description, industry, location, round, raising_usd, website, github, contact_email, published";

const required = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);
const optional = (label: string, max: number) => z.string().trim().max(max, `${label} is too long`);

/** Lets people type "example.com" without the https:// part. */
const link = (label: string) =>
  optional(label, 290)
    .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
    .refine((v) => !v || URL.canParse(v), `${label} isn't a valid link`);

const ListingSchema = z.object({
  company: required("Startup name", 100),
  founder_name: required("Your name", 100),
  pitch: required("One-line pitch", 160),
  description: optional("Description", 2000),
  industry: z.string().refine((v) => LISTING_INDUSTRIES.includes(v), "Pick an industry"),
  location: optional("Location", 100),
  round: z.enum(ROUNDS),
  raising_usd: z.number().int().min(1).max(1_000_000_000).nullable(),
  website: link("Website"),
  github: link("GitHub link")
    .transform((v) => v.replace(/^https?:\/\/(www\.)?github\.com\//i, "https://github.com/"))
    .refine((v) => !v || v.startsWith("https://github.com/"), "Use a github.com link"),
  contact_email: z.string().trim().email("Enter a valid contact email").max(254),
  published: z.boolean(),
});
export type ListingInput = z.input<typeof ListingSchema>;
export type Listing = z.output<typeof ListingSchema>;

export const listListings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<(Listing & { user_id: string })[]> => {
    const { data, error } = await context.supabase
      .from("startup_listings")
      .select(`user_id, ${COLUMNS}`)
      .eq("published", true)
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data as unknown as (Listing & { user_id: string })[];
  });

export const getMyListing = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Listing | null> => {
    const { data, error } = await context.supabase
      .from("startup_listings")
      .select(COLUMNS)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data as unknown as Listing | null;
  });

export const saveMyListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => {
    const parsed = ListingSchema.safeParse(data);
    if (!parsed.success) throw new Error(parsed.error.issues[0].message);
    return parsed.data;
  })
  .handler(async ({ data, context }): Promise<Listing> => {
    const { error } = await context.supabase
      .from("startup_listings")
      .upsert({ ...data, user_id: context.userId });
    if (error) throw new Error(error.message);
    return data;
  });

export const deleteMyListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("startup_listings")
      .delete()
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
