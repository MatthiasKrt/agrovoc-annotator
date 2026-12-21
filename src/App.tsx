import { useCallback, useEffect, useRef, useState } from "react";
import { browseUrl } from "./agrovoc";
import { AnnotatedText } from "./AnnotatedText";
import { byPosition, type Concept, type Doc, remapAnnotations, type Span, toCsv } from "./annotations";
import { ConceptForm } from "./ConceptForm";
import { ConceptSearch } from "./ConceptSearch";
import { ListBar } from "./ListBar";
import { decode, listToJson, listToMinimalJson, parseList, uniqueListName } from "./lists";
import {
  CONCEPTS_KEY,
  conceptsFromData,
  conceptsToJson,
  isOwn,
  loadConcepts,
  mergeConcepts,
  newOwnConcept,
  type OwnConcept,
  parseConcepts,
  putConcept,
  refreshAnnotations,
  removeConcept,
  saveConcepts,
} from "./ownConcepts";
import { DOCS_KEY, fromJson, loadDocs, newDoc, parseDocs, saveDocs, toJson, toMinimalJson } from "./storage";

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name.replace(/[\\/:*?"<>|]/g, "_");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const docOption = (d: Doc) => (
  <option key={d.id} value={d.id}>{(d.done ? "✓ " : "") + (d.title || "Untitled")}</option>
);

export function App() {
  const [docs, setDocs] = useState<Doc[]>(loadDocs);
  const [concepts, setConcepts] = useState<OwnConcept[]>(loadConcepts);
  /** The own concept open in the form, new or existing. */
  const [draft, setDraft] = useState<OwnConcept | null>(null);
  const [docId, setDocId] = useState(docs[0].id);
  const [editing, setEditing] = useState(docs[0].text === "");
  const [pending, setPending] = useState<Span | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const listInput = useRef<HTMLInputElement>(null);
  const doc = docs.find((d) => d.id === docId) ?? docs[0];
  const list = doc.list === undefined ? null : docs.filter((d) => d.list === doc.list);
  const listNames = [...new Set(docs.flatMap((d) => d.list ?? []))];

  useEffect(() => {
    try {
      saveDocs(docs);
      saveConcepts(concepts);
    } catch {
      setError("Could not save: browser storage is full or blocked. Export your work as JSON.");
    }
  }, [docs, concepts]);

  // Adopt changes from other tabs, which would otherwise be overwritten by the next save here.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CONCEPTS_KEY) setConcepts(parseConcepts(e.newValue));
      if (e.key !== DOCS_KEY) return;
      setPending(null);
      setDocs(parseDocs(e.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = (change: (d: Doc) => Doc) => setDocs((all) => all.map((d) => (d.id === doc.id ? change(d) : d)));

  const show = (d: Doc) => {
    setDocId(d.id);
    setEditing(d.text === "");
    setPending(null);
    setActiveId(null);
  };

  const add = (d: Doc) => {
    setDocs((all) => [...all, d]);
    show(d);
  };

  const removeAll = (removed: Doc[]) => {
    const position = docs.indexOf(removed[0]);
    const rest = docs.filter((d) => !removed.includes(d));
    const next = rest.length > 0 ? rest : [newDoc()];
    setDocs(next);
    show(next[Math.min(position, next.length - 1)]);
  };

  const remove = () => {
    if (confirm(`Delete “${doc.title}” and its annotations?`)) removeAll([doc]);
  };

  const removeList = () => {
    if (list && confirm(`Delete the list “${doc.list}” with ${list.length} texts and all their annotations?`)) {
      removeAll(list);
    }
  };

  /** Imports one .json or .csv file with many texts, or any number of text files with one text each. */
  const importList = async (files: File[]) => {
    setError(null);
    setNotice(null);
    const format = /\.(json|csv)$/i.exec(files[0].name)?.[1].toLowerCase() as "json" | "csv" | undefined;
    try {
      if (files.length > 1 && files.some((f) => /\.(json|csv)$/i.test(f.name))) {
        throw new Error("choose either one JSON or CSV file, or only text files");
      }
      const contents = await Promise.all(files.map(async (f) => decode(await f.arrayBuffer())));
      const { docs: added, concepts: imported, skipped } = format
        ? parseList(contents[0], format)
        : parseList(
            JSON.stringify(files.map((f, i) => ({ id: f.name, title: f.name.replace(/\.[^.]+$/, ""), text: contents[i] }))),
            "json",
          );
      const stored = loadDocs();
      const name = uniqueListName(format ? files[0].name.replace(/\.[^.]+$/, "") : "Text files", stored);
      const merged = mergeConcepts(concepts, imported);
      const docsInList = added.map((d) => ({ ...refreshAnnotations(d, merged), list: name }));
      try {
        saveConcepts(merged);
        saveDocs([...stored, ...docsInList]);
      } catch {
        throw new Error("it does not fit into the browser storage. Split it, or delete finished lists first");
      }
      setConcepts(merged);
      setDocs((all) => [...all, ...docsInList]);
      show(docsInList.find((d) => !d.done) ?? docsInList[0]);
      setNotice(
        `Imported ${added.length} text${added.length === 1 ? "" : "s"} as “${name}”.` +
          (skipped > 0 ? ` Skipped ${skipped} without text.` : ""),
      );
    } catch (e) {
      setError(`Could not import the list: ${(e as Error).message}`);
    }
  };

  const openFile = async (file: File) => {
    setError(null);
    setNotice(null);
    try {
      const content = await file.text();
      if (!/\.json$/i.test(file.name)) {
        add(newDoc(file.name.replace(/\.[^.]+$/, ""), content));
        return;
      }
      const data = JSON.parse(content);
      const merged = mergeConcepts(concepts, conceptsFromData(data));
      if (Array.isArray(data?.ownConcepts) && data.text === undefined) {
        const count = merged.length - concepts.length;
        setNotice(`Added ${count} own concept${count === 1 ? "" : "s"}. Concepts you already had were not changed.`);
      } else {
        add(refreshAnnotations(fromJson(content), merged));
      }
      setConcepts(merged);
    } catch (e) {
      setError(`Could not open ${file.name}: ${(e as Error).message}`);
    }
  };

  const link = (concept: Concept) => {
    if (!pending) return;
    const existing = doc.annotations.find(
      (a) => a.start === pending.start && a.end === pending.end && a.concept.uri === concept.uri,
    );
    const id = existing?.id ?? crypto.randomUUID();
    if (!existing) update((d) => ({ ...d, annotations: [...d.annotations, { id, ...pending, concept }] }));
    setActiveId(id);
    setPending(null);
  };

  const saveDraft = (concept: OwnConcept) => {
    const next = putConcept(concepts, concept);
    const isNew = next.length > concepts.length;
    setConcepts(next);
    setDraft(null);
    if (isNew) link({ uri: concept.uri, label: concept.label, lang: concept.lang });
    else setDocs((all) => all.map((d) => refreshAnnotations(d, next)));
  };

  const deleteConcept = ({ uri, label }: OwnConcept) => {
    const uses = docs.flatMap((d) => d.annotations).filter((a) => a.concept.uri === uri).length;
    const consequence = uses > 0 ? ` This also removes ${uses} annotation${uses === 1 ? "" : "s"} in your texts.` : "";
    if (!confirm(`Delete the own concept “${label}”?${consequence}`)) return;
    setConcepts(removeConcept(concepts, uri));
    setDocs((all) => all.map((d) => ({ ...d, annotations: d.annotations.filter((a) => a.concept.uri !== uri) })));
    setDraft(null);
  };

  const onSelect = useCallback((span: Span | null) => {
    setPending(span);
    if (span) setActiveId(null);
  }, []);

  const selectedText = pending && doc.text.slice(pending.start, pending.end);
  const sorted = [...doc.annotations].sort(byPosition);

  return (
    <>
      <header>
        <h1>AGROVOC Annotator</h1>
        <select aria-label="Document" value={doc.id} onChange={(e) => show(docs.find((d) => d.id === e.target.value)!)}>
          {docs.filter((d) => d.list === undefined).map(docOption)}
          {listNames.map((name) => (
            <optgroup key={name} label={name}>{docs.filter((d) => d.list === name).map(docOption)}</optgroup>
          ))}
        </select>
        <button onClick={() => add(newDoc())}>New</button>
        <button onClick={() => fileInput.current?.click()}>Open file…</button>
        <button onClick={() => listInput.current?.click()}>Import list…</button>
        <button onClick={remove}>Delete</button>
        <span className="spacer" />
        <button onClick={() => download(`${doc.title}.json`, "application/json", toJson(doc, concepts))}>Export JSON</button>
        <button onClick={() => download(`${doc.title}.minimal.json`, "application/json", toMinimalJson(doc))}>
          Export minimal JSON
        </button>
        {/* The byte order mark makes Excel read the file as UTF-8. */}
        <button onClick={() => download(`${doc.title}.csv`, "text/csv", "﻿" + toCsv(doc))}>Export CSV</button>
        <input
          ref={fileInput}
          type="file"
          accept=".txt,.md,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void openFile(file);
            e.target.value = "";
          }}
        />
        <input
          ref={listInput}
          type="file"
          aria-label="List files"
          accept=".json,.csv,.txt,.md"
          multiple
          hidden
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            if (files.length > 0) void importList(files);
            e.target.value = "";
          }}
        />
      </header>
      {error && (
        <p className="error banner" role="alert">
          {error} <button onClick={() => setError(null)}>Dismiss</button>
        </p>
      )}
      {notice && (
        <p className="banner" role="status">
          {notice} <button onClick={() => setNotice(null)}>Dismiss</button>
        </p>
      )}
      {list && (
        <ListBar
          list={list}
          current={doc}
          onShow={show}
          onDone={(done) => update((d) => ({ ...d, done }))}
          onExport={() => download(`${doc.list}.json`, "application/json", listToJson(list, concepts))}
          onExportMinimal={() => download(`${doc.list}.minimal.json`, "application/json", listToMinimalJson(list))}
          onDelete={removeList}
        />
      )}
      <main>
        <article>
          <div className="row">
            <input
              className="title"
              aria-label="Title"
              value={doc.title}
              onChange={(e) => update((d) => ({ ...d, title: e.target.value }))}
            />
            <button
              className="primary"
              onClick={() => {
                setPending(null);
                setEditing(!editing);
              }}
            >
              {editing ? "Start annotating" : "Edit text"}
            </button>
          </div>
          {editing ? (
            <textarea
              aria-label="Text"
              autoFocus
              placeholder="Paste or type your text here, then choose “Start annotating”."
              value={doc.text}
              onChange={(e) => {
                const text = e.target.value;
                update((d) => ({ ...d, text, annotations: remapAnnotations(d.text, text, d.annotations) }));
              }}
            />
          ) : (
            <AnnotatedText
              key={doc.id}
              text={doc.text}
              annotations={doc.annotations}
              pending={pending}
              activeId={activeId}
              onSelect={onSelect}
              onActivate={setActiveId}
            />
          )}
        </article>
        <aside>
          {draft ? (
            <ConceptForm
              key={draft.uri}
              initial={draft}
              concepts={concepts}
              selectedText={selectedText}
              onSave={saveDraft}
              onCancel={() => setDraft(null)}
            />
          ) : (
            <ConceptSearch
              selectedText={selectedText}
              selectionKey={pending ? `${doc.id}:${pending.start}-${pending.end}` : ""}
              concepts={concepts}
              onLink={link}
              onCreate={(label, lang) => setDraft(newOwnConcept(label, lang))}
            />
          )}
          <section>
            <h2>Annotations ({sorted.length})</h2>
            <ul className="annotations">
              {sorted.map((a) => (
                <li key={a.id} className={a.id === activeId ? "active" : ""} onClick={() => setActiveId(a.id)}>
                  <div>
                    <q>{doc.text.slice(a.start, a.end)}</q> → <strong>{a.concept.label}</strong>
                    {isOwn(a.concept) ? (
                      <> <span className="badge">Own concept</span></>
                    ) : (
                      <a className="uri" href={browseUrl(a.concept)} target="_blank" rel="noreferrer">
                        {a.concept.uri}
                      </a>
                    )}
                  </div>
                  <button
                    aria-label={`Remove annotation ${a.concept.label}`}
                    onClick={() => update((d) => ({ ...d, annotations: d.annotations.filter((x) => x.id !== a.id) }))}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {concepts.length > 0 && (
            <details className="own">
              <summary>Own concepts ({concepts.length})</summary>
              <ul>
                {concepts.map((c) => (
                  <li key={c.uri}>
                    <div>
                      <strong>{c.label}</strong>
                      {c.description && <small>{c.description}</small>}
                      {c.broader.length > 0 && <small>Broader: {c.broader.map((r) => r.label).join(", ")}</small>}
                      {c.narrower.length > 0 && <small>Narrower: {c.narrower.map((r) => r.label).join(", ")}</small>}
                    </div>
                    <button aria-label={`Edit ${c.label}`} onClick={() => setDraft(c)}>Edit</button>
                    <button aria-label={`Delete ${c.label}`} onClick={() => deleteConcept(c)}>✕</button>
                  </li>
                ))}
              </ul>
              <button onClick={() => download("own-concepts.json", "application/json", conceptsToJson(concepts))}>
                Export own concepts
              </button>
            </details>
          )}
        </aside>
      </main>
    </>
  );
}
