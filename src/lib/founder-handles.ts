/** Per-founder GitHub / Semantic Scholar overrides, kept in localStorage. */
export type FounderHandles = { github?: string; scholar?: string };
export type Handles = Record<string, FounderHandles>;

const HANDLES_KEY = "vc-brain:handles";

export function loadHandles(): Handles {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(HANDLES_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export function saveHandles(h: Handles) {
  if (typeof window === "undefined") return;
  localStorage.setItem(HANDLES_KEY, JSON.stringify(h));
}
