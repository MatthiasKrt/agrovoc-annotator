import type { Doc } from "./annotations";
import { conceptsFromData, type OwnConcept } from "./ownConcepts";
import { docFromData, minimalData, newDoc, toData } from "./storage";

export interface ImportedList {
  docs: Doc[];
  /** Own concepts used in the list; may contain duplicates. */
  concepts: OwnConcept[];
  /** Number of entries left out because they contain no text. */
  skipped: number;
}

/** Decodes UTF-8, falling back to Windows-1252, which Excel uses for plain CSV files. */
export function decode(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function parseCsv(csv: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    if (row.some((c) => c !== "")) rows.push(row);
    row = [];
    cell = "";
  };
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (csv[i + 1] === '"') cell += csv[++i];
      else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === delimiter) {
      row.push(cell);
      cell = "";
    } else if (c === "\n") endRow();
    else if (c !== "\r") cell += c;
  }
  if (quoted) throw new Error("a quoted CSV cell is never closed");
  endRow();
  return rows;
}

function csvItems(csv: string): unknown[] {
  const headerLine = csv.split(/\r?\n/, 1)[0];
  const count = (d: string) => headerLine.split(d).length;
  const delimiter = [",", ";", "\t"].reduce((best, d) => (count(d) > count(best) ? d : best));
  const [header = [], ...rows] = parseCsv(csv, delimiter);
  const names = header.map((h) => h.trim().toLowerCase());
  if (!names.includes("text")) throw new Error("the first row must name a column “text”");
  return rows.map((r) => Object.fromEntries(names.map((name, i) => [name, r[i] ?? ""])));
}

function toDoc(item: any, position: number): Doc | null {
  const data = typeof item === "string" ? { text: item } : item;
  if (typeof data?.text !== "string") throw new Error(`entry ${position} has no “text”`);
  if (!data.text.trim()) return null;
  const id = data.id === undefined || data.id === null || data.id === "" ? undefined : String(data.id);
  const title = String(data.title || id || data.text.trim().replace(/\s+/g, " ").slice(0, 40));
  if (Array.isArray(data.annotations)) return docFromData({ ...data, id, title });
  return { ...newDoc(title, data.text), sourceId: id };
}

/** Reads a list from the content of a .json or .csv file. */
export function parseList(content: string, format: "json" | "csv"): ImportedList {
  const items = format === "csv" ? csvItems(content) : JSON.parse(content);
  if (!Array.isArray(items)) throw new Error("the file does not contain a JSON array");
  const docs = items.map((item, i) => toDoc(item, i + 1)).filter((d) => d !== null);
  if (docs.length === 0) throw new Error("the list contains no texts");
  return { docs, concepts: items.flatMap(conceptsFromData), skipped: items.length - docs.length };
}

/** Appends a number if the name is taken, so that importing a file twice yields two separate lists. */
export function uniqueListName(name: string, docs: Doc[]): string {
  const taken = new Set(docs.map((d) => d.list));
  let result = name;
  for (let n = 2; taken.has(result); n++) result = `${name} (${n})`;
  return result;
}

/** The next unfinished text after `current`, starting over at the top; undefined if all others are done. */
export function nextOpen(list: Doc[], current: Doc): Doc | undefined {
  const i = list.findIndex((d) => d.id === current.id);
  return [...list.slice(i + 1), ...list.slice(0, i)].find((d) => !d.done);
}

export const listToJson = (list: Doc[], concepts?: OwnConcept[]) =>
  JSON.stringify(list.map((d) => toData(d, concepts)), null, 2);
export const listToMinimalJson = (list: Doc[]) => JSON.stringify(list.map(minimalData), null, 2);
