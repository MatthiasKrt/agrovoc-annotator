import { useCallback, useEffect, useRef, useState } from "react";
import { browseUrl } from "./agrovoc";
import { AnnotatedText } from "./AnnotatedText";
import { byPosition, type Concept, type Doc, remapAnnotations, type Span, toCsv } from "./annotations";
import { ConceptSearch } from "./ConceptSearch";
import { DOCS_KEY, fromJson, loadDocs, newDoc, parseDocs, saveDocs, toJson, toMinimalJson } from "./storage";

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name.replace(/[\\/:*?"<>|]/g, "_");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function App() {
  const [docs, setDocs] = useState<Doc[]>(loadDocs);
  const [docId, setDocId] = useState(docs[0].id);
  const [editing, setEditing] = useState(docs[0].text === "");
  const [pending, setPending] = useState<Span | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const doc = docs.find((d) => d.id === docId) ?? docs[0];

  useEffect(() => {
    try {
      saveDocs(docs);
    } catch {
      setError("Could not save: browser storage is full or blocked. Export your work as JSON.");
    }
  }, [docs]);

  // Adopt changes from other tabs, which would otherwise be overwritten by the next save here.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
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

  const remove = () => {
    if (!confirm(`Delete “${doc.title}” and its annotations?`)) return;
    const rest = docs.filter((d) => d.id !== doc.id);
    const next = rest.length > 0 ? rest : [newDoc()];
    setDocs(next);
    show(next[0]);
  };

  const openFile = async (file: File) => {
    setError(null);
    try {
      const content = await file.text();
      add(/\.json$/i.test(file.name) ? fromJson(content) : newDoc(file.name.replace(/\.[^.]+$/, ""), content));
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

  const onSelect = useCallback((span: Span | null) => {
    setPending(span);
    if (span) setActiveId(null);
  }, []);

  const sorted = [...doc.annotations].sort(byPosition);

  return (
    <>
      <header>
        <h1>AGROVOC Annotator</h1>
        <select aria-label="Document" value={doc.id} onChange={(e) => show(docs.find((d) => d.id === e.target.value)!)}>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>{d.title || "Untitled"}</option>
          ))}
        </select>
        <button onClick={() => add(newDoc())}>New</button>
        <button onClick={() => fileInput.current?.click()}>Open file…</button>
        <button onClick={remove}>Delete</button>
        <span className="spacer" />
        <button onClick={() => download(`${doc.title}.json`, "application/json", toJson(doc))}>Export JSON</button>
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
      </header>
      {error && (
        <p className="error banner" role="alert">
          {error} <button onClick={() => setError(null)}>Dismiss</button>
        </p>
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
          <ConceptSearch
            selectedText={pending && doc.text.slice(pending.start, pending.end)}
            selectionKey={pending ? `${doc.id}:${pending.start}-${pending.end}` : ""}
            onLink={link}
          />
          <section>
            <h2>Annotations ({sorted.length})</h2>
            <ul className="annotations">
              {sorted.map((a) => (
                <li key={a.id} className={a.id === activeId ? "active" : ""} onClick={() => setActiveId(a.id)}>
                  <div>
                    <q>{doc.text.slice(a.start, a.end)}</q> → <strong>{a.concept.label}</strong>
                    <a className="uri" href={browseUrl(a.concept)} target="_blank" rel="noreferrer">
                      {a.concept.uri}
                    </a>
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
        </aside>
      </main>
    </>
  );
}
