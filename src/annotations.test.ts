import { describe, expect, it } from "vitest";
import { type Annotation, remapAnnotations, segmentText, toCsv, trimSpan } from "./annotations";
import { fromJson, newDoc, toJson, toMinimalJson } from "./storage";

const text = "Maize and winter wheat grow here";
const ann = (id: string, quote: string, source = text): Annotation => {
  const start = source.indexOf(quote);
  return { id, start, end: start + quote.length, concept: { uri: `http://x/${id}`, label: id, lang: "en" } };
};

describe("trimSpan", () => {
  it("drops surrounding whitespace", () => {
    expect(trimSpan("a bc d", { start: 1, end: 5 })).toEqual({ start: 2, end: 4 });
  });
  it("rejects blank selections", () => {
    expect(trimSpan("a  b", { start: 1, end: 3 })).toBeNull();
  });
});

describe("segmentText", () => {
  it("splits overlapping annotations and preserves the text", () => {
    const segments = segmentText(text, [ann("a", "winter wheat"), ann("b", "wheat grow")], null);
    expect(segments.map((s) => text.slice(s.start, s.end)).join("")).toBe(text);
    const both = segments.filter((s) => s.annotations.length === 2);
    expect(both.map((s) => text.slice(s.start, s.end))).toEqual(["wheat"]);
  });
  it("handles empty text", () => {
    expect(segmentText("", [], null)).toEqual([]);
  });
});

describe("remapAnnotations", () => {
  const quotesAfter = (after: string) =>
    remapAnnotations(text, after, [ann("w", "winter wheat")]).map((a) => after.slice(a.start, a.end));

  it.each([
    ["shifts after an earlier edit", "The " + text, ["winter wheat"]],
    ["ignores later edits", text + " now", ["winter wheat"]],
    ["resizes for edits inside", text.replace("winter", "wintery"), ["wintery wheat"]],
    ["does not absorb text inserted before", text.replace("winter", "XY winter"), ["winter wheat"]],
    ["does not absorb text inserted after", text.replace("wheat", "wheat, rye"), ["winter wheat"]],
    ["is cut back at the start", text.replace("and winter", ""), ["wheat"]],
    ["is cut back at the end", text.replace("wheat grow", ""), ["winter"]],
    ["is removed when deleted", text.replace("winter wheat", ""), []],
    ["is removed when replaced", "Something else", []],
  ])("%s", (_name, after, expected) => {
    expect(quotesAfter(after)).toEqual(expected);
  });
});

describe("export", () => {
  it("escapes CSV", () => {
    const source = 'say "hi"';
    expect(toCsv(newDoc("t", source, [ann("a", '"hi"', source)]))).toContain('"4","8","""hi""","http://x/a"');
  });
  it("round-trips JSON", () => {
    const back = fromJson(toJson(newDoc("t", text, [ann("a", "Maize")])));
    expect(back).toMatchObject({ title: "t", text, annotations: [{ start: 0, end: 5, concept: { uri: "http://x/a" } }] });
  });
  it("counts concepts per marked text in minimal JSON", () => {
    const source = "maize, corn, maize";
    const concept = { uri: "http://x/m", label: "maize", lang: "en" };
    const at = (id: string, start: number, end: number): Annotation => ({ id, start, end, concept });
    const doc = newDoc("t", source, [at("3", 13, 18), at("2", 7, 11), at("1", 0, 5)]);
    expect(JSON.parse(toMinimalJson(doc))).toEqual({
      id: doc.id,
      text: source,
      concepts: [
        { uri: "http://x/m", label: "maize", count: 2, text: "maize" },
        { uri: "http://x/m", label: "maize", count: 1, text: "corn" },
      ],
    });
  });
  it("adjusts offsets when importing Windows line breaks", () => {
    const source = "one\r\ntwo";
    const back = fromJson(JSON.stringify({ text: source, annotations: [ann("a", "two", source)] }));
    expect(back.text.slice(back.annotations[0].start, back.annotations[0].end)).toBe("two");
  });
  it("rejects offsets outside the text", () => {
    const doc = { ...newDoc("t", "short"), annotations: [ann("a", "wheat")] };
    expect(() => fromJson(toJson(doc))).toThrow();
  });
});
