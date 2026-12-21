import { useEffect, useMemo, useState } from "react";
import { type Hit, searchConcepts } from "./agrovoc";
import { type OwnConcept, searchOwn } from "./ownConcepts";

export type Result =
  | { state: "idle" | "loading" }
  | { state: "done"; hits: Hit[] }
  | { state: "failed"; error: unknown };

/** Searches the own concepts immediately, in all languages, and AGROVOC after a short pause in typing. */
export function useConceptSearch(query: string, lang: string, concepts: OwnConcept[]) {
  const [result, setResult] = useState<Result>({ state: "idle" });
  const own = useMemo(() => searchOwn(concepts, query), [concepts, query]);

  useEffect(() => {
    if (!query.trim()) {
      setResult({ state: "idle" });
      return;
    }
    setResult({ state: "loading" });
    const controller = new AbortController();
    const show = (r: Result) => !controller.signal.aborted && setResult(r);
    const timer = setTimeout(() => {
      searchConcepts(query, lang, controller.signal).then(
        (hits) => show({ state: "done", hits }),
        (error: unknown) => show({ state: "failed", error }),
      );
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, lang]);

  return { own, result };
}
