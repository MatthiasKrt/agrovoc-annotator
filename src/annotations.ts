export interface Concept {
  uri: string;
  label: string;
  lang: string;
}

/** Half-open range [start, end) in UTF-16 code units (JavaScript string indices). */
export interface Span {
  start: number;
  end: number;
}

export interface Annotation extends Span {
  id: string;
  concept: Concept;
}

export interface Doc {
  id: string;
  title: string;
  text: string;
  annotations: Annotation[];
  /** Id given in the imported file. Not necessarily unique, so `id` identifies the document in the app. */
  sourceId?: string;
  /** Name of the imported list the document belongs to. */
  list?: string;
  /** Marked as finished while working through a list. */
  done?: boolean;
}

export interface Segment extends Span {
  annotations: Annotation[];
  pending: boolean;
}

export const byPosition = (a: Span, b: Span) => a.start - b.start || a.end - b.end;

/** Drops surrounding whitespace from a selection; null if nothing is left. */
export function trimSpan(text: string, { start, end }: Span): Span | null {
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  return start < end ? { start, end } : null;
}

/** Cuts the text at every annotation boundary, so overlapping annotations can be rendered flat. */
export function segmentText(text: string, annotations: Annotation[], pending: Span | null): Segment[] {
  const cuts = new Set([0, text.length]);
  for (const s of pending ? [...annotations, pending] : annotations) {
    cuts.add(s.start);
    cuts.add(s.end);
  }
  const points = [...cuts].sort((a, b) => a - b);
  const covers = (s: Span, start: number, end: number) => s.start <= start && s.end >= end;
  return points.slice(1).map((end, i) => {
    const start = points[i];
    return {
      start,
      end,
      annotations: annotations.filter((a) => covers(a, start, end)),
      pending: pending !== null && covers(pending, start, end),
    };
  });
}

/**
 * Moves annotations along with a single text edit. Edits inside an annotation resize it, edits
 * across its boundary cut it back to the untouched part, and it is removed if all of its text was
 * deleted or replaced.
 */
export function remapAnnotations(before: string, after: string, annotations: Annotation[]): Annotation[] {
  const max = Math.min(before.length, after.length);
  let prefix = 0;
  while (prefix < max && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (suffix < max - prefix && before[before.length - 1 - suffix] === after[after.length - 1 - suffix]) suffix++;

  // The edit replaced before[prefix, editEnd) by after[prefix, newEditEnd).
  const editEnd = before.length - suffix;
  const newEditEnd = after.length - suffix;
  const delta = after.length - before.length;

  return annotations.flatMap((a) => {
    if (a.start >= prefix && a.end <= editEnd) return [];
    const start = a.start < prefix ? a.start : a.start >= editEnd ? a.start + delta : newEditEnd;
    const end = a.end <= prefix ? a.end : a.end >= editEnd ? a.end + delta : prefix;
    const span = trimSpan(after, { start, end });
    return span ? [{ ...a, ...span }] : [];
  });
}

export function toCsv(doc: Doc): string {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [...doc.annotations]
    .sort(byPosition)
    .map((a) => [a.start, a.end, doc.text.slice(a.start, a.end), a.concept.uri, a.concept.label, a.concept.lang]);
  return [["start", "end", "text", "uri", "label", "lang"], ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
