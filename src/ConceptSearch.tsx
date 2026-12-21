import { useEffect, useState } from "react";
import { browseUrl, type Hit, isUri, LANGUAGES, searchConcepts } from "./agrovoc";
import type { Concept } from "./annotations";

interface Props {
  /** Marked text; replaces the query whenever `selectionKey` changes. */
  selectedText: string | null;
  selectionKey: string;
  onLink: (concept: Concept) => void;
}

type Result =
  | { state: "idle" | "loading" }
  | { state: "done"; hits: Hit[] }
  | { state: "failed"; message: string };

const LANG_KEY = "agrovoc-annotator.lang";
const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

export function ConceptSearch({ selectedText, selectionKey, onLink }: Props) {
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) ?? "en");
  const [result, setResult] = useState<Result>({ state: "idle" });

  useEffect(() => {
    if (selectedText !== null) setQuery(selectedText.replace(/\s+/g, " "));
  }, [selectionKey]);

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
        (e: Error) => show({ state: "failed", message: e.message }),
      );
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, lang]);

  return (
    <section>
      <h2>Search AGROVOC</h2>
      <p className="target">
        {selectedText !== null ? (
          <>Link <mark className="pending">{selectedText}</mark> to:</>
        ) : (
          "Mark text to link it to a concept."
        )}
      </p>
      <div className="row">
        <input
          type="search"
          aria-label="Search AGROVOC"
          placeholder="Term or concept URI"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Search language"
          value={lang}
          onChange={(e) => {
            setLang(e.target.value);
            localStorage.setItem(LANG_KEY, e.target.value);
          }}
        >
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>{languageNames.of(l)}</option>
          ))}
        </select>
      </div>
      <div className="results" aria-live="polite">
        {result.state === "loading" && <p className="hint">Searching…</p>}
        {result.state === "failed" && <p className="error">Search failed: {result.message}</p>}
        {result.state === "done" && result.hits.length === 0 && (
          <p className="hint">
            {isUri(query)
              ? "No AGROVOC concept with this URI has a label in this language."
              : "No concepts found. Try the singular or plural, a shorter term, or another language."}
          </p>
        )}
        {result.state === "done" && (
          <ul>
            {result.hits.map((h) => (
              <li key={h.uri}>
                <button
                  className="hit"
                  disabled={selectedText === null}
                  onClick={() => onLink({ uri: h.uri, label: h.label, lang: h.lang })}
                >
                  <strong>{h.label}</strong>
                  {h.altLabel && <span> (matched “{h.altLabel}”)</span>}
                  {h.broader.length > 0 && <small>Broader: {h.broader.join(", ")}</small>}
                  <small className="uri">{h.uri}</small>
                </button>
                <a href={browseUrl(h)} target="_blank" rel="noreferrer" title="Open in AGROVOC">↗</a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
