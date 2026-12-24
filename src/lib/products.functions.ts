import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  buildProductQueries,
  INDUSTRIES,
  isLikelyProduct,
  mentionsRaising,
  saysFounder,
  starsPerMonth,
  type Industry,
} from "./products";
import type { FounderProfile } from "./tracked.functions";

export type Product = {
  id: number;
  name: string;
  description: string;
  url: string;
  website: string;
  stars: number;
  starsPerMonth: number;
  createdAt: string;
  owner: string;
  ownerAvatar: string;
  isTeam: boolean;
  founder: boolean;
  raising: boolean;
  /** Null when GitHub wouldn't return the owner's details. */
  profile: FounderProfile | null;
};

type Repo = {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  stargazers_count: number;
  language: string | null;
  created_at: string;
  owner: { login: string; type: string; avatar_url: string };
};
type Owner = {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  location: string | null;
  company: string | null;
  blog: string | null;
  followers: number;
  public_repos: number;
  html_url: string;
};

const PAGE_SIZE = 12;

async function gh<T>(path: string): Promise<T> {
  const token = process.env["GITHUB_PERSONAL_ACCESS_TOKEN"] ?? process.env["GITHUB_TOKEN"];
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "new-founders",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 401)
    throw new Error("GitHub rejected the saved token. Replace it in Lovable.");
  if (res.status === 403 || res.status === 429) {
    throw new Error("GitHub's request limit was reached. Try again in a few minutes.");
  }
  if (!res.ok) throw new Error(`GitHub error ${res.status}`);
  return res.json() as Promise<T>;
}

const Input = z.object({
  text: z.string().max(200).optional(),
  industry: z.enum(INDUSTRIES as [Industry, ...Industry[]]).optional(),
  sort: z.enum(["stars", "growth"]),
});

export const findProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }): Promise<Product[]> => {
    const pages = await Promise.all(
      buildProductQueries(data).map((q) =>
        gh<{ items: Repo[] }>(
          `/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=50`,
        ),
      ),
    );

    const growth = (r: Repo) => starsPerMonth(r.stargazers_count, r.created_at);
    const unique = new Map(pages.flatMap((p) => p.items).map((r) => [r.id, r]));
    const repos = [...unique.values()]
      .filter((r) =>
        isLikelyProduct({ name: r.name, description: r.description, owner: r.owner.login }),
      )
      .sort((a, b) =>
        data.sort === "growth" ? growth(b) - growth(a) : b.stargazers_count - a.stargazers_count,
      )
      .slice(0, PAGE_SIZE);

    const logins = [...new Set(repos.map((r) => r.owner.login))];
    const owners = new Map(
      await Promise.all(
        logins.map(
          async (login) =>
            [
              login,
              await gh<Owner>(`/users/${encodeURIComponent(login)}`).catch(() => null),
            ] as const,
        ),
      ),
    );

    return repos.map((r) => {
      const o = owners.get(r.owner.login) ?? null;
      const about = `${o?.bio ?? ""} ${o?.company ?? ""}`;
      return {
        id: r.id,
        name: r.name,
        description: r.description ?? "",
        url: r.html_url,
        website: /^https?:\/\//.test(r.homepage ?? "") ? r.homepage! : "",
        stars: r.stargazers_count,
        starsPerMonth: growth(r),
        createdAt: r.created_at,
        owner: o?.name || r.owner.login,
        ownerAvatar: r.owner.avatar_url,
        isTeam: r.owner.type === "Organization",
        founder: saysFounder(about),
        raising: mentionsRaising(`${about} ${r.description ?? ""}`),
        profile: o && {
          id: `gh-${o.login}`,
          login: o.login,
          name: o.name || o.login,
          avatarUrl: o.avatar_url,
          bio: o.bio ?? "",
          location: o.location ?? "",
          company: o.company ?? "",
          blog: o.blog ?? "",
          followers: o.followers,
          publicRepos: o.public_repos,
          htmlUrl: o.html_url,
          topRepo: {
            name: r.name,
            description: (r.description ?? "").slice(0, 2000),
            stars: r.stargazers_count,
            language: r.language ?? "",
            url: r.html_url,
          },
        },
      };
    });
  });
