import type { Concept } from "./annotations";
import { AppError } from "./i18n/errors";

// Public Skosmos REST API; it sends permissive CORS headers, so no proxy is needed.
const API = "https://agrovoc.fao.org/browse/rest/v1/agrovoc";
const MAX_HITS = 40;

export const LANGUAGES = [
  "ar", "be", "ca", "cs", "da", "de", "el", "en", "es", "et", "fa", "fi", "fr", "hi", "hu", "it", "ja", "ka", "km",
  "ko", "la", "lo", "ms", "my", "nb", "nl", "nn", "pl", "pt", "pt-BR", "ro", "ru", "sk", "sr", "sv", "sw", "te",
  "th", "tr", "uk", "vi", "zh",
];

export interface Hit extends Concept {
  /** The synonym that matched, when it was not the preferred label. */
  altLabel?: string;
  broader: string[];
}

export const isUri = (query: string) => /^https?:\/\//.test(query.trim());

/** The site itself is not available in German, but `clang` sets the language of the concept data. */
export const browseUrl = (c: Concept, contentLang: string) =>
  `https://agrovoc.fao.org/browse/agrovoc/en/page/?uri=${encodeURIComponent(c.uri)}&clang=${contentLang}`;

async function get(path: string, params: Record<string, string>, signal: AbortSignal) {
  const res = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, { signal }).catch(() => {
    throw new AppError((r) => r.network);
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new AppError((r) => r.status(res.status));
  return res.json();
}

/** Finds concepts by the beginning of a label, or looks up a single concept if given its URI. */
export async function searchConcepts(query: string, lang: string, signal: AbortSignal): Promise<Hit[]> {
  const term = query.trim().replace(/\s+/g, " ");
  if (isUri(term)) {
    const data = await get("label", { uri: term, lang }, signal);
    return data?.prefLabel ? [{ uri: term, label: data.prefLabel, lang, broader: [] }] : [];
  }
  const data = await get(
    "search",
    {
      query: term.includes("*") ? term : `${term}*`,
      lang,
      labellang: lang,
      fields: "broader",
      unique: "true",
      maxhits: String(MAX_HITS),
    },
    signal,
  );
  return rankHits((data?.results ?? []).map(toHit), term);
}

function toHit(r: any): Hit {
  return {
    uri: r.uri,
    label: r.prefLabel ?? r.altLabel ?? r.localname,
    lang: r.lang,
    altLabel: r.altLabel,
    broader: (r.broader ?? []).map((b: any) => b.prefLabel).filter(Boolean),
  };
}

/** Exact label matches first; otherwise keeps the API's alphabetical order. */
export function rankHits(hits: Hit[], term: string): Hit[] {
  const t = term.toLowerCase();
  const rank = (h: Hit) => (h.label.toLowerCase() === t ? 0 : h.altLabel?.toLowerCase() === t ? 1 : 2);
  return [...hits].sort((a, b) => rank(a) - rank(b));
}
