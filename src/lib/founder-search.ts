/** Turns a plain-language search ("AI founder in Berlin") into usable terms. */

// Filler, plus words that neither founder profiles nor GitHub bios can answer.
const IGNORED = new Set(
  (
    "a an and at by for from in into is of on or the to who with without no not " +
    "founder founders startup startups company companies building builds build " +
    "technical looking find show me prior previous vc venture funding funded raised"
  ).split(" "),
);

export function searchTerms(text: string): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return [...new Set(words)].filter((w) => !IGNORED.has(w));
}

/**
 * Rank items by how many search terms they match, best first. Terms no item
 * contains are skipped, and an item must match at least half of the rest.
 */
export function rankByQuery<T>(items: T[], query: string, textOf: (item: T) => string): T[] {
  const phrase = query.trim().toLowerCase();
  if (!phrase) return items;

  const docs = items.map((item) => {
    const text = textOf(item).toLowerCase();
    return { item, text, words: text.match(/[\p{L}\p{N}]+/gu) ?? [] };
  });
  // Short terms must match a whole word, so "ai" doesn't match "aires".
  const has = (words: string[], term: string) =>
    words.some((w) => (term.length <= 2 ? w === term : w.startsWith(term)));

  const terms = searchTerms(phrase).filter((t) => docs.some((d) => has(d.words, t)));

  return docs
    .map((d) => ({
      item: d.item,
      score: d.text.includes(phrase)
        ? Infinity
        : terms.length
          ? terms.filter((t) => has(d.words, t)).length / terms.length
          : 0,
    }))
    .filter((r) => r.score >= 0.5)
    .sort((a, b) => (a.score === b.score ? 0 : b.score - a.score))
    .map((r) => r.item);
}

/* ---------- GitHub user search ---------- */

const INDUSTRY_KEYWORDS: Record<string, string[]> = {
  "AI Infrastructure": ["llm", "rag", '"ai agents"'],
  "Healthcare AI": ["healthcare", '"medical imaging"', "clinical"],
  "Fintech Infrastructure": ["fintech", "payments", "ledger"],
  Robotics: ["robotics", "ros", "manipulation"],
  DevTools: ['"developer tools"', "devtools", "cli"],
  "Bio × AI": ["bioinformatics", "genomics", '"protein folding"'],
};

const COUNTRY_CITIES: Record<string, string[]> = {
  "United States": ["San Francisco", "New York", "Seattle", "Boston"],
  Germany: ["Berlin", "Munich"],
  India: ["Bangalore", "Mumbai"],
  "United Kingdom": ["London"],
  Netherlands: ["Amsterdam"],
};

/** Take one from each list in turn, so no selected filter is crowded out. */
function interleave(lists: string[][], max: number): string[] {
  const out: string[] = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) {
    for (const l of lists) if (i < l.length) out.push(l[i]);
  }
  return [...new Set(out)].slice(0, max);
}

export function buildGithubUserQuery(input: {
  query?: string;
  industries?: string[];
  countries?: string[];
  minFollowers?: number;
}): string {
  // Places named in the text become location filters rather than keywords.
  let text = ` ${(input.query ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  const places: string[] = [];
  for (const place of Object.entries(COUNTRY_CITIES).flatMap(([c, cities]) => [c, ...cities])) {
    const needle = ` ${place.toLowerCase()} `;
    if (text.includes(needle)) {
      places.push(place);
      text = text.replace(needle, " ");
    }
  }

  const parts = searchTerms(text).slice(0, 5);

  // GitHub allows at most five boolean operators, i.e. six OR-ed keywords.
  // Don't wrap them in parentheses: user search then returns few or no results.
  const keywords = interleave(
    (input.industries ?? []).map((i) => INDUSTRY_KEYWORDS[i] ?? []),
    6,
  );
  if (keywords.length) parts.push(keywords.join(" OR "));

  const locations = places.length
    ? places
    : interleave(
        (input.countries ?? []).map((c) => COUNTRY_CITIES[c] ?? []),
        5,
      );
  locations.forEach((l) => parts.push(`location:"${l}"`));

  parts.push(`followers:>=${input.minFollowers ?? 50}`, "type:user");
  return parts.join(" ");
}
