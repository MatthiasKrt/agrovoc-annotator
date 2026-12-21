import { type Annotation, byPosition, type Doc } from "./annotations";
import { AppError } from "./i18n/errors";
import { isConceptUri, type OwnConcept, usedConcepts } from "./ownConcepts";
import { uuid } from "./uuid";

export const DOCS_KEY = "agrovoc-annotator.docs";

// Textareas normalise line breaks to \n, so the stored text must use \n too or offsets would shift.
const normalize = (text: string) => text.replace(/\r\n?/g, "\n");

export function newDoc(title = "", text = "", annotations: Annotation[] = []): Doc {
  return { id: uuid(), title, text: normalize(text), annotations };
}

export function parseDocs(json: string | null): Doc[] {
  try {
    const docs = JSON.parse(json ?? "[]");
    if (Array.isArray(docs) && docs.length > 0) return docs;
  } catch {
    // Unreadable storage: start fresh.
  }
  return [newDoc()];
}

export const loadDocs = () => parseDocs(localStorage.getItem(DOCS_KEY));
export const saveDocs = (docs: Doc[]) => localStorage.setItem(DOCS_KEY, JSON.stringify(docs));

/** Includes the own concepts that the document uses, so that the export is complete. */
export function toData(doc: Doc, concepts: OwnConcept[] = []) {
  const { sourceId, title, text, annotations, done } = doc;
  const used = usedConcepts(doc, concepts);
  const withQuote = annotations.map((a) => ({ ...a, text: text.slice(a.start, a.end) }));
  return { id: sourceId, title, text, done, annotations: withQuote, ownConcepts: used.length > 0 ? used : undefined };
}

export const toJson = (doc: Doc, concepts?: OwnConcept[]) => JSON.stringify(toData(doc, concepts), null, 2);

/** One entry per concept and marked text, in order of first occurrence. Has no offsets, so it cannot be imported. */
export function minimalData({ id, sourceId, text, annotations }: Doc) {
  const concepts = new Map<string, { uri: string; label: string; count: number; text: string }>();
  for (const a of [...annotations].sort(byPosition)) {
    const marked = text.slice(a.start, a.end);
    const key = JSON.stringify([a.concept.uri, marked]);
    const entry = concepts.get(key);
    if (entry) entry.count++;
    else concepts.set(key, { uri: a.concept.uri, label: a.concept.label, count: 1, text: marked });
  }
  return { id: sourceId ?? id, text, concepts: [...concepts.values()] };
}

export const toMinimalJson = (doc: Doc) => JSON.stringify(minimalData(doc), null, 2);

export const fromJson = (json: string) => docFromData(JSON.parse(json));

/** Reverses toData. Throws if the data is malformed or offsets do not fit the text. */
export function docFromData(data: any): Doc {
  if (typeof data?.text !== "string" || !Array.isArray(data.annotations)) {
    throw new AppError((r) => r.notAnExport);
  }
  const offset = (o: number) => normalize(data.text.slice(0, o)).length;
  const annotations = data.annotations.map((a: any): Annotation => {
    const valid =
      Number.isInteger(a?.start) &&
      Number.isInteger(a?.end) &&
      a.start >= 0 &&
      a.start < a.end &&
      a.end <= data.text.length &&
      isConceptUri(a.concept?.uri);
    if (!valid) throw new AppError((r) => r.invalidAnnotation);
    const { uri, label, lang } = a.concept;
    return {
      id: uuid(),
      start: offset(a.start),
      end: offset(a.end),
      concept: { uri, label: String(label ?? uri), lang: String(lang ?? "") },
    };
  });
  return {
    ...newDoc(String(data.title ?? ""), data.text, annotations),
    sourceId: data.id === undefined || data.id === null ? undefined : String(data.id),
    done: data.done === true,
  };
}
