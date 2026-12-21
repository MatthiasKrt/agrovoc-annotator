import type { Annotation, Concept, Doc } from "./annotations";
import { AppError } from "./i18n/errors";
import { uuid } from "./uuid";

/** A concept the user created because AGROVOC lacks it. Relations may point to AGROVOC or own concepts. */
export interface OwnConcept extends Concept {
  description: string;
  broader: Concept[];
  narrower: Concept[];
}

export const CONCEPTS_KEY = "agrovoc-annotator.concepts";
const URI_PREFIX = "urn:uuid:";

export const isOwn = (c: Concept) => c.uri.startsWith(URI_PREFIX);

export function newOwnConcept(label: string, lang: string): OwnConcept {
  return { uri: URI_PREFIX + uuid(), label, lang, description: "", broader: [], narrower: [] };
}

export function parseConcepts(json: string | null): OwnConcept[] {
  try {
    const concepts = JSON.parse(json ?? "[]");
    if (Array.isArray(concepts)) return concepts;
  } catch {
    // Unreadable storage: start fresh.
  }
  return [];
}

export const loadConcepts = () => parseConcepts(localStorage.getItem(CONCEPTS_KEY));
export const saveConcepts = (concepts: OwnConcept[]) => localStorage.setItem(CONCEPTS_KEY, JSON.stringify(concepts));

export const isConceptUri = (uri: unknown) => typeof uri === "string" && /^(https?:\/\/|urn:uuid:)/.test(uri);

// Annotations and relations hold copies of label and language. These functions bring the copies up to date.
const refresh = <T extends Concept>(ref: T, concepts: OwnConcept[]): T => {
  const c = concepts.find((o) => o.uri === ref.uri);
  return c ? { ...ref, label: c.label, lang: c.lang } : ref;
};

export function refreshAnnotations(doc: Doc, concepts: OwnConcept[]): Doc {
  const update = (a: Annotation) => (isOwn(a.concept) ? { ...a, concept: refresh(a.concept, concepts) } : a);
  return { ...doc, annotations: doc.annotations.map(update) };
}

const refreshRelations = (concepts: OwnConcept[]) =>
  concepts.map((c) => ({
    ...c,
    broader: c.broader.map((r) => refresh(r, concepts)),
    narrower: c.narrower.map((r) => refresh(r, concepts)),
  }));

/** Adds the concept, or replaces the one with the same URI. */
export function putConcept(concepts: OwnConcept[], concept: OwnConcept): OwnConcept[] {
  const exists = concepts.some((c) => c.uri === concept.uri);
  return refreshRelations(exists ? concepts.map((c) => (c.uri === concept.uri ? concept : c)) : [...concepts, concept]);
}

/** Adds imported concepts; for a URI that already exists, the current version is kept. */
export function mergeConcepts(concepts: OwnConcept[], imported: OwnConcept[]): OwnConcept[] {
  const byUri = new Map([...imported, ...concepts].map((c) => [c.uri, c]));
  const added = [...byUri.values()].filter((c) => !concepts.some((o) => o.uri === c.uri));
  return refreshRelations([...concepts, ...added]);
}

export function removeConcept(concepts: OwnConcept[], uri: string): OwnConcept[] {
  const keep = (r: Concept) => r.uri !== uri;
  return concepts
    .filter(keep)
    .map((c) => ({ ...c, broader: c.broader.filter(keep), narrower: c.narrower.filter(keep) }));
}

export function searchOwn(concepts: OwnConcept[], query: string): OwnConcept[] {
  const term = query.trim().replace(/\s+/g, " ").replace(/\*/g, "").toLowerCase();
  return term ? concepts.filter((c) => c.label.toLowerCase().includes(term)) : [];
}

/** The own concepts a document uses, including those reachable through relations. */
export function usedConcepts(doc: Doc, concepts: OwnConcept[]): OwnConcept[] {
  const byUri = new Map(concepts.map((c) => [c.uri, c]));
  const used = new Set<OwnConcept>();
  const queue = doc.annotations.map((a) => a.concept.uri);
  while (queue.length > 0) {
    const c = byUri.get(queue.pop()!);
    if (!c || used.has(c)) continue;
    used.add(c);
    queue.push(...[...c.broader, ...c.narrower].map((r) => r.uri));
  }
  return [...used];
}

/** Reads the `ownConcepts` of an exported document or concept file. Throws if they are malformed. */
export function conceptsFromData(data: any): OwnConcept[] {
  if (!Array.isArray(data?.ownConcepts)) return [];
  const toConcept = (c: any): Concept => {
    if (!isConceptUri(c?.uri) || typeof c.label !== "string") throw new AppError((r) => r.invalidOwnConcept);
    return { uri: c.uri, label: c.label, lang: String(c.lang ?? "") };
  };
  return data.ownConcepts.map((c: any) => {
    const concept = toConcept(c);
    if (!isOwn(concept)) throw new AppError((r) => r.invalidOwnConcept);
    return {
      ...concept,
      description: String(c.description ?? ""),
      broader: (c.broader ?? []).map(toConcept),
      narrower: (c.narrower ?? []).map(toConcept),
    };
  });
}

export const conceptsToJson = (concepts: OwnConcept[]) => JSON.stringify({ ownConcepts: concepts }, null, 2);
