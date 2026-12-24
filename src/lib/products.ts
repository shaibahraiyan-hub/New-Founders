/** Pure helpers for finding promising products on GitHub. */

export const INDUSTRY_TOPICS = {
  "AI agents": ["ai-agents", "llm", "rag"],
  Healthcare: ["healthcare", "medical", "health"],
  Fintech: ["fintech", "payments", "trading"],
  Robotics: ["robotics", "ros2", "embodied-ai"],
  DevTools: ["developer-tools", "devtools", "cli"],
  Biotech: ["bioinformatics", "genomics", "drug-discovery"],
} as const;
export type Industry = keyof typeof INDUSTRY_TOPICS;
export const INDUSTRIES = Object.keys(INDUSTRY_TOPICS) as Industry[];

export type ProductSort = "stars" | "growth";

const DAY_MS = 24 * 60 * 60 * 1000;
const day = (daysAgo: number, now: number) =>
  new Date(now - daysAgo * DAY_MS).toISOString().slice(0, 10);

/**
 * One search per topic, because GitHub treats several topics as "must have all".
 * Limits: launched in the last year, updated in the last month, 20 to 5,000 stars.
 */
export function buildProductQueries(
  input: { text?: string; industry?: Industry },
  now = Date.now(),
): string[] {
  const words = (input.text ?? "").match(/[\p{L}\p{N}]+/gu) ?? [];
  const base = [
    ...words.slice(0, 6).map((w) => w.toLowerCase()),
    "stars:20..5000",
    `created:>${day(365, now)}`,
    `pushed:>${day(30, now)}`,
  ].join(" ");
  return input.industry
    ? INDUSTRY_TOPICS[input.industry].map((topic) => `${base} topic:${topic}`)
    : [base];
}

/** Average stars gained per month since launch. */
export function starsPerMonth(stars: number, createdAt: string, now = Date.now()): number {
  const months = Math.max(1, (now - new Date(createdAt).getTime()) / (30 * DAY_MS));
  return Math.round(stars / months);
}

const BIG_COMPANIES = new Set(
  (
    "microsoft google googleapis google-deepmind google-gemini nvidia nvlabs aws amazon-science " +
    "awslabs facebook facebookresearch meta-llama apple openai anthropics alibaba tencent " +
    "bytedance baidu huawei ibm intel oracle salesforce adobe cloudflare vercel github"
  ).split(" "),
);

/** Drops link lists, courses and large companies: none are founders to back. */
export function isLikelyProduct(repo: { name: string; description: string | null; owner: string }) {
  if (BIG_COMPANIES.has(repo.owner.toLowerCase())) return false;
  return !/\b(awesome|curated list|tutorials?|course|cheat ?sheet|interview questions)\b/i.test(
    `${repo.name.replace(/[-_]/g, " ")} ${repo.description ?? ""}`,
  );
}

export const saysFounder = (text: string) => /\b(co-?founder|founder|ceo)\b/i.test(text);

export const mentionsRaising = (text: string) =>
  /\b(pre-?seed|fundraising|raising (a |our |money|funds|capital)|(looking for|seeking) (an? )?(investors?|investment|funding))/i.test(
    text,
  );
