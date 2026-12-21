import { useEffect, useState } from "react";
import { browseUrl, isUri } from "./agrovoc";
import type { Concept } from "./annotations";
import { useI18n } from "./i18n";
import { reasonFor } from "./i18n/errors";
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

export function ConceptSearch({ selectedText, selectionKey, concepts, onLink, onCreate }: Props) {
  const { t, uiLang, agrovocLang, setAgrovocLang } = useI18n();
  const [query, setQuery] = useState("");
  const { own, result } = useConceptSearch(query, agrovocLang, concepts);
  const newLabel = isUri(query) ? "" : query.replace(/\*/g, "").trim();

  useEffect(() => {
    if (selectedText !== null) setQuery(selectedText.replace(/\s+/g, " "));
  }, [selectionKey]);

  return (
    <section>
      <h2>{t.searchAgrovoc}</h2>
      <p className="target">
        {selectedText !== null ? (
          <>{t.linkTo[0]}<mark className="pending">{selectedText}</mark>{t.linkTo[1]}</>
        ) : (
          t.markText
        )}
      </p>
      <div className="row">
        <input
          type="search"
          aria-label={t.searchAgrovoc}
          placeholder={t.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <LanguageSelect label={t.searchLanguage} value={agrovocLang} onChange={setAgrovocLang} />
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
                  <strong>{c.label}</strong> <span className="badge">{t.ownConcept}</span>
                  {c.broader.length > 0 && <small>{t.broader(c.broader.map((b) => b.label).join(", "))}</small>}
                  {c.description && <small>{c.description}</small>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {result.state === "loading" && <p className="hint">{t.searching}</p>}
        {result.state === "failed" && <p className="error">{t.searchFailed(reasonFor(result.error, t))}</p>}
        {result.state === "done" && result.hits.length === 0 && (
          <p className="hint">
            {isUri(query) ? t.uriNotFound : t.termNotFound}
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
                  {h.altLabel && <span> {t.matched(h.altLabel)}</span>}
                  {h.broader.length > 0 && <small>{t.broader(h.broader.join(", "))}</small>}
                  <small className="uri">{h.uri}</small>
                </button>
                <a href={browseUrl(h, uiLang)} target="_blank" rel="noreferrer" title={t.openInAgrovoc}>↗</a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p>
        <button onClick={() => onCreate(newLabel, agrovocLang)}>
          {newLabel
            ? t.createOwnConceptFor(newLabel.length > 40 ? newLabel.slice(0, 40) + "…" : newLabel)
            : t.createOwnConcept}
        </button>
      </p>
    </section>
  );
}
