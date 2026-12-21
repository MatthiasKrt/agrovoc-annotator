import { describe, expect, it } from "vitest";
import { decode, listToJson, listToMinimalJson, nextOpen, parseList, uniqueListName } from "./lists";
import { newDoc } from "./storage";

describe("parseList", () => {
  it("reads strings and objects from JSON", () => {
    const { docs } = parseList('["Maize grows", {"id": 7, "text": "Wheat"}, {"title": "T", "text": "Rye"}]', "json");
    expect(docs.map((d) => [d.sourceId, d.title, d.text])).toEqual([
      [undefined, "Maize grows", "Maize grows"],
      ["7", "7", "Wheat"],
      [undefined, "T", "Rye"],
    ]);
  });
  it("skips and counts empty texts", () => {
    expect(parseList('["a", " ", {"text": ""}]', "json")).toMatchObject({ docs: [{ text: "a" }], skipped: 2 });
  });
  it.each([
    ["a single object", '{"text": "a"}', "json"],
    ["an entry without text", '["a", {"id": 1}]', "json"],
    ["an empty list", "[]", "json"],
    ["CSV without a text column", "id,body\n1,a", "csv"],
    ["an unclosed CSV quote", 'text\n"a', "csv"],
  ] as const)("rejects %s", (_name, content, format) => {
    expect(() => parseList(content, format)).toThrow();
  });
  it("reads CSV with quotes, delimiters and line breaks in cells", () => {
    const { docs } = parseList('ID,Text\r\n1,"Maize, ""sweet""\r\nand rye"\r\n\r\n2,Wheat\r\n', "csv");
    expect(docs.map((d) => [d.sourceId, d.text])).toEqual([["1", 'Maize, "sweet"\nand rye'], ["2", "Wheat"]]);
  });
  it.each([";", "\t"])("detects the CSV delimiter %j", (d) => {
    expect(parseList(`id${d}text\n1${d}Mais, Weizen`, "csv").docs[0].text).toBe("Mais, Weizen");
  });
});

it("decodes Windows-1252 when the file is not UTF-8", () => {
  expect(decode(new Uint8Array([0x47, 0xfc]).buffer)).toBe("Gü");
  expect(decode(new TextEncoder().encode("﻿Gü").buffer as ArrayBuffer)).toBe("Gü");
});

it("numbers list names that are taken", () => {
  expect(uniqueListName("a", [{ ...newDoc(), list: "a" }, { ...newDoc(), list: "a (2)" }])).toBe("a (3)");
});

it("finds the next open text and wraps around", () => {
  const [a, b, c] = ["a", "b", "c"].map((t) => newDoc(t, t));
  expect(nextOpen([a, { ...b, done: true }, c], a)).toBe(c);
  expect(nextOpen([a, b, c], c)).toBe(a);
  expect(nextOpen([a, { ...b, done: true }], a)).toBeUndefined();
});

it("exports lists with the imported ids and restores annotations and progress", () => {
  const { docs } = parseList('[{"id": "x1", "text": "Maize grows"}, "Rye"]', "json");
  docs[0].annotations = [{ id: "1", start: 0, end: 5, concept: { uri: "http://x/m", label: "maize", lang: "en" } }];
  docs[0].done = true;
  expect(JSON.parse(listToMinimalJson(docs))[0]).toEqual({
    id: "x1",
    text: "Maize grows",
    concepts: [{ uri: "http://x/m", label: "maize", count: 1, text: "Maize" }],
  });
  const back = parseList(listToJson(docs), "json").docs;
  expect(back[0]).toMatchObject({ sourceId: "x1", done: true, annotations: [{ start: 0, end: 5 }] });
  expect(back[1]).toMatchObject({ text: "Rye", annotations: [] });
  expect(back[1].done).toBeFalsy();
});
