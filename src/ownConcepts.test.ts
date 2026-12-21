import { describe, expect, it } from "vitest";
import type { Annotation, Concept } from "./annotations";
import { listToJson, parseList } from "./lists";
import {
  conceptsFromData,
  conceptsToJson,
  mergeConcepts,
  newOwnConcept,
  putConcept,
  refreshAnnotations,
  removeConcept,
  searchOwn,
  usedConcepts,
} from "./ownConcepts";
import { fromJson, newDoc, toJson } from "./storage";

const maize: Concept = { uri: "http://aims.fao.org/aos/agrovoc/c_12332", label: "maize", lang: "en" };
const ref = ({ uri, label, lang }: Concept): Concept => ({ uri, label, lang });
const annotate = (concept: Concept): Annotation => ({ id: "1", start: 0, end: 4, concept: ref(concept) });

const parent = { ...newOwnConcept("smart farming", "en"), broader: [maize] };
const child = { ...newOwnConcept("Farm robots", "en"), description: "Robots", broader: [ref(parent)] };
const other = newOwnConcept("other", "en");

describe("own concepts", () => {
  it("are found by any part of the label", () => {
    expect(searchOwn([parent, child], "ROBOT*")).toEqual([child]);
    expect(searchOwn([parent], " ")).toEqual([]);
  });
  it("pass a new label on to relations and annotations", () => {
    const concepts = putConcept([parent, child], { ...parent, label: "digital farming" });
    expect(concepts[1].broader[0].label).toBe("digital farming");
    const doc = refreshAnnotations(newDoc("t", "text", [annotate(parent), annotate(maize)]), concepts);
    expect(doc.annotations.map((a) => a.concept.label)).toEqual(["digital farming", "maize"]);
  });
  it("disappear from relations when removed", () => {
    expect(removeConcept([parent, child], parent.uri)).toEqual([{ ...child, broader: [] }]);
  });
  it("keep the current version when merging", () => {
    const merged = mergeConcepts([{ ...parent, label: "current" }], [parent, child, child]);
    expect(merged.map((c) => c.label)).toEqual(["current", "Farm robots"]);
    expect(merged[1].broader[0].label).toBe("current");
  });
  it("are collected through relations, also circular ones", () => {
    const loop = { ...parent, narrower: [ref(child)] };
    expect(usedConcepts(newDoc("t", "text", [annotate(child)]), [loop, child, other])).toEqual([child, loop]);
  });
});

describe("export of own concepts", () => {
  const concepts = [parent, child, other];
  const doc = newDoc("t", "text", [annotate(child)]);

  it("is part of the document export", () => {
    const json = toJson(doc, concepts);
    expect(conceptsFromData(JSON.parse(json))).toEqual([child, parent]);
    expect(fromJson(json).annotations[0].concept).toEqual(ref(child));
  });
  it("is part of the list export", () => {
    expect(parseList(listToJson([doc, doc], concepts), "json").concepts).toEqual([child, parent, child, parent]);
  });
  it("is left out when there are none", () => {
    expect(JSON.parse(toJson(newDoc("t", "text"), concepts))).not.toHaveProperty("ownConcepts");
  });
  it("round-trips as a separate file", () => {
    expect(conceptsFromData(JSON.parse(conceptsToJson(concepts)))).toEqual(concepts);
  });
  it.each([
    ["an AGROVOC URI", { ...maize }],
    ["a missing label", { uri: other.uri }],
    ["an invalid relation", { ...other, broader: [{ uri: "javascript:x", label: "x" }] }],
  ])("rejects %s", (_name, concept) => {
    expect(() => conceptsFromData({ ownConcepts: [concept] })).toThrow();
  });
});
