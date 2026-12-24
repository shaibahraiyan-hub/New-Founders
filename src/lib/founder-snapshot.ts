import type { GithubSignal } from "./enrich.functions";
import type { FounderSnapshot } from "./scoring.functions";
import type { TrackedFounder } from "./tracked.functions";

/** What the AI analysis is told about a saved founder: public GitHub facts only. */
export function toSnapshot(founder: TrackedFounder, github?: GithubSignal | null): FounderSnapshot {
  const p = founder.profile;
  return {
    id: founder.founderKey,
    name: p.name,
    company: p.company || "Not disclosed",
    stage: founder.stage,
    country: p.location || undefined,
    bio: p.bio || undefined,
    research: {
      github: github ?? {
        login: p.login,
        followers: p.followers,
        public_repos: p.publicRepos,
        url: p.htmlUrl,
        top_repo: p.topRepo,
      },
      website: p.blog || undefined,
    },
  };
}
