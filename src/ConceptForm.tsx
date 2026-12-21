import { useState } from "react";
import type { Concept } from "./annotations";
import { useI18n } from "./i18n";
import { reasonFor } from "./i18n/errors";
import { LanguageSelect } from "./LanguageSelect";
import { isOwn, type OwnConcept } from "./ownConcepts";
import { useConceptSearch } from "./useConceptSearch";

interface PickerProps {
  legend: string;
  searchLabel: string;
  hint: string;
  lang: string;
  concepts: OwnConcept[];
  /** URIs that cannot be chosen: the concept itself and everything already related to it. */
  excluded: string[];
  value: Concept[];
  onChange: (value: Concept[]) => void;
}

function RelationPicker({ legend, searchLabel, hint, lang, concepts, excluded, value, onChange }: PickerProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const { own, result } = useConceptSearch(query, lang, concepts);
  const agrovoc = result.state === "done" ? result.hits : [];
  const choices: (Concept & { broader: (string | Concept)[] })[] = [...own, ...agrovoc].filter(
    (c) => !excluded.includes(c.uri),
  );

  return (
    <fieldset>
      <legend>{legend} <small className="hint">{hint}</small></legend>
      {value.length > 0 && (
        <ul className="chips">
          {value.map((c) => (
            <li key={c.uri} title={c.uri}>
              {c.label}
              <button
                type="button"
                aria-label={t.removeRelation(c.label)}
                onClick={() => onChange(value.filter((v) => v.uri !== c.uri))}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        type="search"
        aria-label={searchLabel}
        placeholder={t.relationPlaceholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        // Enter would otherwise save the unfinished form.
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      />
      {result.state === "loading" && <p className="hint">{t.searching}</p>}
      {result.state === "failed" && <p className="error">{t.searchFailed(reasonFor(result.error, t))}</p>}
      {result.state === "done" && choices.length === 0 && <p className="hint">{t.noConceptsToAdd}</p>}
      {choices.length > 0 && (
        <ul className="choices">
          {choices.map((c) => (
            <li key={c.uri}>
              <button
                type="button"
                className="hit"
                onClick={() => {
                  onChange([...value, { uri: c.uri, label: c.label, lang: c.lang }]);
                  setQuery("");
                }}
              >
                <strong>{c.label}</strong> {isOwn(c) && <span className="badge">{t.ownConcept}</span>}
                {c.broader.length > 0 && (
                  <small>{t.broader(c.broader.map((b) => (typeof b === "string" ? b : b.label)).join(", "))}</small>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

interface Props {
  initial: OwnConcept;
  concepts: OwnConcept[];
  /** Marked text that a new concept will be linked to. */
  selectedText: string | null;
  onSave: (concept: OwnConcept) => void;
  onCancel: () => void;
}

export function ConceptForm({ initial, concepts, selectedText, onSave, onCancel }: Props) {
  const { t } = useI18n();
  const [concept, setConcept] = useState(initial);
  const isNew = !concepts.some((c) => c.uri === initial.uri);
  const label = concept.label.trim().replace(/\s+/g, " ");
  const duplicate = concepts.some(
    (c) => c.uri !== concept.uri && c.lang === concept.lang && c.label.toLowerCase() === label.toLowerCase(),
  );
  const change = (part: Partial<OwnConcept>) => setConcept((c) => ({ ...c, ...part }));
  const picker = {
    lang: concept.lang,
    concepts,
    excluded: [concept, ...concept.broader, ...concept.narrower].map((c) => c.uri),
  };

  return (
    <form
      className="concept-form"
      aria-label={t.ownConcept}
      onSubmit={(e) => {
        e.preventDefault();
        if (label && !duplicate) onSave({ ...concept, label, description: concept.description.trim() });
      }}
    >
      <h2>{isNew ? t.createOwnConcept : t.editOwnConcept}</h2>
      {isNew && selectedText !== null && (
        <p className="target">{t.conceptFor[0]}<mark className="pending">{selectedText}</mark>{t.conceptFor[1]}</p>
      )}
      <label htmlFor="concept-label">{t.label}</label>
      <div className="row">
        <input
          id="concept-label"
          autoFocus
          required
          value={concept.label}
          onChange={(e) => change({ label: e.target.value })}
        />
        <LanguageSelect label={t.labelLanguage} value={concept.lang} onChange={(lang) => change({ lang })} />
      </div>
      {duplicate && <p className="error">{t.duplicateLabel}</p>}
      <label htmlFor="concept-description">{t.description} <small className="hint">{t.optional}</small></label>
      <textarea
        id="concept-description"
        rows={3}
        value={concept.description}
        onChange={(e) => change({ description: e.target.value })}
      />
      <RelationPicker
        {...picker}
        legend={t.broaderConcepts}
        searchLabel={t.searchBroader}
        hint={t.broaderHint}
        value={concept.broader}
        onChange={(broader) => change({ broader })}
      />
      <RelationPicker
        {...picker}
        legend={t.narrowerConcepts}
        searchLabel={t.searchNarrower}
        hint={t.narrowerHint}
        value={concept.narrower}
        onChange={(narrower) => change({ narrower })}
      />
      <div className="row">
        <button className="primary" disabled={!label || duplicate}>
          {!isNew ? t.save : selectedText !== null ? t.createAndLink : t.create}
        </button>
        <button type="button" onClick={onCancel}>{t.cancel}</button>
      </div>
    </form>
  );
}
