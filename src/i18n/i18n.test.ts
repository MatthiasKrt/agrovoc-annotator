import { expect, it } from "vitest";
import { parseList } from "../lists";
import { initialLanguage, UI_LANGUAGES } from ".";
import { reasonFor } from "./errors";

const { de, en } = UI_LANGUAGES;

it("chooses the saved language, then the browser language, then English", () => {
  expect(initialLanguage("en", ["de-DE"])).toBe("en");
  expect(initialLanguage(null, ["fr", "de-AT", "en"])).toBe("de");
  expect(initialLanguage("xx", ["fr"])).toBe("en");
  expect(initialLanguage("toString", [])).toBe("en");
});

it("translates the reason of an error", () => {
  const failure = (content: string) => {
    try {
      parseList(content, "json");
    } catch (e) {
      return e;
    }
  };
  expect(reasonFor(failure('["a", {}]'), en)).toBe("entry 2 has no “text”");
  expect(reasonFor(failure('["a", {}]'), de)).toBe("Eintrag 2 hat kein Feld „text“");
  expect(reasonFor(failure("[oops"), de)).toBe(de.reasons.invalidJson);
});
