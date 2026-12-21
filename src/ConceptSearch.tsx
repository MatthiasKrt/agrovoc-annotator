import { useEffect, useState } from "react";
import { browseUrl, isUri } from "./agrovoc";
import type { Concept } from "./annotations";
import { LanguageSelect } from "./LanguageSelect";
import type { OwnConcept } from "./ownConcepts";
import { useConceptSearch } from "./useConceptSearch";

interface Props {
  /** Marked text; replaces the query whenever `selectionKey` changes. */
  selectedText: string | null;
  selectionKey: string;
  concepts: OwnConcept[];
  onLink: (concept: Concept) => void;
  onCreate: (label: string, lang: string) => void;
}

const LANG_KEY = "agrovoc-annotator.lang";

export function ConceptSearch({ selectedText, selectionKey, concepts, onLink, onCreate }: Props) {
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) ?? "en");
  const { own, result } = useConceptSearch(query, lang, concepts);
  const newLabel = isUri(query) ? "" : query.replace(/\*/g, "").trim();

  useEffect(() => {
    if (selectedText !== null) setQuery(selectedText.replace(/\s+/g, " "));
  }, [selectionKey]);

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
        <LanguageSelect
          label="Search language"
          value={lang}
          onChange={(l) => {
            setLang(l);
            localStorage.setItem(LANG_KEY, l);
          }}
        />
      </div>
      <div className="results" aria-live="polite">
        {own.length > 0 && (
          <ul>
            {own.map((c) => (
              <li key={c.uri}>
                <button
                  className="hit"
                  disabled={selectedText === null}
                  onClick={() => onLink({ uri: c.uri, label: c.label, lang: c.lang })}
                >
                  <strong>{c.label}</strong> <span className="badge">Own concept</span>
                  {c.broader.length > 0 && <small>Broader: {c.broader.map((b) => b.label).join(", ")}</small>}
                  {c.description && <small>{c.description}</small>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {result.state === "loading" && <p className="hint">Searching…</p>}
        {result.state === "failed" && <p className="error">Search failed: {result.message}</p>}
        {result.state === "done" && result.hits.length === 0 && (
          <p className="hint">
            {isUri(query)
              ? "No AGROVOC concept with this URI has a label in this language."
              : "Not found in AGROVOC. Try the singular or plural, a shorter term, or another language."}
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
      <p>
        <button onClick={() => onCreate(newLabel, lang)}>
          {newLabel ? `Create own concept “${newLabel.length > 40 ? newLabel.slice(0, 40) + "…" : newLabel}”` : "Create own concept"}
        </button>
      </p>
    </section>
  );
}
