import { type Annotation, byPosition, type Doc } from "./annotations";

export const DOCS_KEY = "agrovoc-annotator.docs";

// Textareas normalise line breaks to \n, so the stored text must use \n too or offsets would shift.
const normalize = (text: string) => text.replace(/\r\n?/g, "\n");

export function newDoc(title = "Untitled", text = "", annotations: Annotation[] = []): Doc {
  return { id: crypto.randomUUID(), title, text: normalize(text), annotations };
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

export function toJson({ title, text, annotations }: Doc): string {
  const withQuote = annotations.map((a) => ({ ...a, text: text.slice(a.start, a.end) }));
  return JSON.stringify({ title, text, annotations: withQuote }, null, 2);
}

/** One entry per concept and marked text, in order of first occurrence. Has no offsets, so it cannot be imported. */
export function toMinimalJson({ id, text, annotations }: Doc): string {
  const concepts = new Map<string, { uri: string; label: string; count: number; text: string }>();
  for (const a of [...annotations].sort(byPosition)) {
    const marked = text.slice(a.start, a.end);
    const key = JSON.stringify([a.concept.uri, marked]);
    const entry = concepts.get(key);
    if (entry) entry.count++;
    else concepts.set(key, { uri: a.concept.uri, label: a.concept.label, count: 1, text: marked });
  }
  return JSON.stringify({ id, text, concepts: [...concepts.values()] }, null, 2);
}

/** Reads a file written by toJson. Throws if it is malformed or offsets do not fit the text. */
export function fromJson(json: string): Doc {
  const data = JSON.parse(json);
  if (typeof data?.text !== "string" || !Array.isArray(data.annotations)) {
    throw new Error("not an AGROVOC Annotator export");
  }
  const offset = (o: number) => normalize(data.text.slice(0, o)).length;
  const annotations = data.annotations.map((a: any): Annotation => {
    const valid =
      Number.isInteger(a?.start) &&
      Number.isInteger(a?.end) &&
      a.start >= 0 &&
      a.start < a.end &&
      a.end <= data.text.length &&
      /^https?:\/\//.test(a.concept?.uri);
    if (!valid) throw new Error("the file contains an invalid annotation");
    const { uri, label, lang } = a.concept;
    return {
      id: crypto.randomUUID(),
      start: offset(a.start),
      end: offset(a.end),
      concept: { uri, label: String(label ?? uri), lang: String(lang ?? "") },
    };
  });
  return newDoc(String(data.title ?? "Untitled"), data.text, annotations);
}
