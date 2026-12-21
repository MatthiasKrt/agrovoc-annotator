import { useState } from "react";
import type { Concept } from "./annotations";
import { LanguageSelect } from "./LanguageSelect";
import { isOwn, type OwnConcept } from "./ownConcepts";
import { useConceptSearch } from "./useConceptSearch";

interface PickerProps {
  legend: string;
  hint: string;
  lang: string;
  concepts: OwnConcept[];
  /** URIs that cannot be chosen: the concept itself and everything already related to it. */
  excluded: string[];
  value: Concept[];
  onChange: (value: Concept[]) => void;
}

function RelationPicker({ legend, hint, lang, concepts, excluded, value, onChange }: PickerProps) {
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
                aria-label={`Remove ${c.label}`}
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
        aria-label={`Search ${legend.toLowerCase()}`}
        placeholder="Search AGROVOC and own concepts"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        // Enter would otherwise save the unfinished form.
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      />
      {result.state === "loading" && <p className="hint">Searching…</p>}
      {result.state === "failed" && <p className="error">Search failed: {result.message}</p>}
      {result.state === "done" && choices.length === 0 && <p className="hint">No concepts to add.</p>}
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
                <strong>{c.label}</strong> {isOwn(c) && <span className="badge">Own concept</span>}
                {c.broader.length > 0 && (
                  <small>Broader: {c.broader.map((b) => (typeof b === "string" ? b : b.label)).join(", ")}</small>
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
      aria-label="Own concept"
      onSubmit={(e) => {
        e.preventDefault();
        if (label && !duplicate) onSave({ ...concept, label, description: concept.description.trim() });
      }}
    >
      <h2>{isNew ? "Create own concept" : "Edit own concept"}</h2>
      {isNew && selectedText !== null && (
        <p className="target">For <mark className="pending">{selectedText}</mark></p>
      )}
      <label htmlFor="concept-label">Label</label>
      <div className="row">
        <input
          id="concept-label"
          autoFocus
          required
          value={concept.label}
          onChange={(e) => change({ label: e.target.value })}
        />
        <LanguageSelect label="Label language" value={concept.lang} onChange={(lang) => change({ lang })} />
      </div>
      {duplicate && <p className="error">You already have an own concept with this label.</p>}
      <label htmlFor="concept-description">Description <small className="hint">optional</small></label>
      <textarea
        id="concept-description"
        rows={3}
        value={concept.description}
        onChange={(e) => change({ description: e.target.value })}
      />
      <RelationPicker
        {...picker}
        legend="Broader concepts"
        hint="more general, optional"
        value={concept.broader}
        onChange={(broader) => change({ broader })}
      />
      <RelationPicker
        {...picker}
        legend="Narrower concepts"
        hint="more specific, optional"
        value={concept.narrower}
        onChange={(narrower) => change({ narrower })}
      />
      <div className="row">
        <button className="primary" disabled={!label || duplicate}>
          {!isNew ? "Save" : selectedText !== null ? "Create and link" : "Create"}
        </button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
