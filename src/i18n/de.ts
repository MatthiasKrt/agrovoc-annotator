import type { Messages } from "./en";

/** German texts. */
export const de: Messages = {
  languageName: "Deutsch",
  uiLanguage: "Sprache",

  // Header
  appName: "AGROVOC Annotator",
  document: "Dokument",
  untitled: "Ohne Titel",
  newDocument: "Neu",
  openFile: "Datei öffnen…",
  importList: "Liste importieren…",
  deleteDocument: "Löschen",
  exportJson: "JSON-Export",
  exportMinimalJson: "JSON-Export (minimal)",
  exportCsv: "CSV-Export",
  listFiles: "Dateien der Liste",
  dismiss: "Schließen",

  // Text
  title: "Titel",
  text: "Text",
  textPlaceholder: "Text hier einfügen oder eingeben, dann „Annotieren“ wählen.",
  startAnnotating: "Annotieren",
  editText: "Text bearbeiten",

  // List of texts
  list: "Liste",
  previous: "Zurück",
  next: "Weiter",
  position: (index, total) => `${index} von ${total}`,
  doneNext: "Fertig, weiter",
  done: "Fertig",
  reopen: "Wieder öffnen",
  finishedTexts: "Fertige Texte",
  progress: (done, total) => (done === total ? "Alle fertig" : `${done} fertig`),
  exportList: "Liste exportieren",
  exportListMinimal: "Liste exportieren (minimal)",
  deleteList: "Liste löschen",
  textFilesListName: "Textdateien",

  // Search
  searchAgrovoc: "AGROVOC durchsuchen",
  linkTo: ["", " verknüpfen mit:"],
  markText: "Text markieren, um ihn mit einem Konzept zu verknüpfen.",
  searchPlaceholder: "Begriff oder Konzept-URI",
  searchLanguage: "Suchsprache",
  searching: "Suche läuft…",
  searchFailed: (reason) => `Suche fehlgeschlagen: ${reason}`,
  uriNotFound: "Kein AGROVOC-Konzept mit dieser URI hat eine Bezeichnung in dieser Sprache.",
  termNotFound:
    "Nicht in AGROVOC gefunden. Vielleicht hilft Singular oder Plural, ein kürzerer Begriff oder eine andere Sprache.",
  matched: (label) => `(Treffer: „${label}“)`,
  broader: (labels) => `Übergeordnet: ${labels}`,
  narrower: (labels) => `Untergeordnet: ${labels}`,
  openInAgrovoc: "In AGROVOC öffnen",

  // Annotations
  annotations: (count) => `Annotationen (${count})`,
  removeAnnotation: (label) => `Annotation ${label} entfernen`,

  // Own concepts
  ownConcept: "Eigenes Konzept",
  ownConcepts: (count) => `Eigene Konzepte (${count})`,
  createOwnConcept: "Eigenes Konzept anlegen",
  createOwnConceptFor: (label) => `Eigenes Konzept „${label}“ anlegen`,
  editOwnConcept: "Eigenes Konzept bearbeiten",
  exportOwnConcepts: "Eigene Konzepte exportieren",
  edit: "Bearbeiten",
  editConcept: (label) => `${label} bearbeiten`,
  deleteConcept: (label) => `${label} löschen`,
  conceptFor: ["Für ", ""],
  label: "Bezeichnung",
  labelLanguage: "Sprache der Bezeichnung",
  duplicateLabel: "Es gibt bereits ein eigenes Konzept mit dieser Bezeichnung.",
  description: "Beschreibung",
  optional: "optional",
  broaderConcepts: "Übergeordnete Konzepte",
  broaderHint: "allgemeiner, optional",
  searchBroader: "Übergeordnete Konzepte suchen",
  narrowerConcepts: "Untergeordnete Konzepte",
  narrowerHint: "spezieller, optional",
  searchNarrower: "Untergeordnete Konzepte suchen",
  relationPlaceholder: "AGROVOC und eigene Konzepte",
  noConceptsToAdd: "Keine passenden Konzepte.",
  removeRelation: (label) => `${label} entfernen`,
  save: "Speichern",
  create: "Anlegen",
  createAndLink: "Anlegen und verknüpfen",
  cancel: "Abbrechen",

  // Confirmations
  confirmDeleteDocument: (title) => `„${title}“ mit allen Annotationen löschen?`,
  confirmDeleteList: (name, count) =>
    `Die Liste „${name}“ mit ${count} ${count === 1 ? "Text" : "Texten"} und allen Annotationen löschen?`,
  confirmDeleteConcept: (label, uses) =>
    `Das eigene Konzept „${label}“ löschen?` +
    (uses > 0
      ? ` Dadurch ${uses === 1 ? "wird auch 1 Annotation" : `werden auch ${uses} Annotationen`} in den Texten entfernt.`
      : ""),

  // Notices
  listImported: (name, count, skipped) =>
    `${count} ${count === 1 ? "Text" : "Texte"} als „${name}“ importiert.` +
    (skipped > 0 ? ` ${skipped} ohne Text übersprungen.` : ""),
  conceptsAdded: (count) =>
    `${count} ${count === 1 ? "eigenes Konzept" : "eigene Konzepte"} hinzugefügt. Bereits vorhandene Konzepte wurden nicht geändert.`,

  // Errors
  saveFailed:
    "Speichern nicht möglich: Der Browserspeicher ist voll oder gesperrt. Bitte die Arbeit als JSON exportieren.",
  openFailed: (file, reason) => `${file} konnte nicht geöffnet werden: ${reason}`,
  importFailed: (reason) => `Die Liste konnte nicht importiert werden: ${reason}`,
  reasons: {
    network: "AGROVOC ist nicht erreichbar",
    status: (status) => `AGROVOC antwortete mit Status ${status}`,
    invalidJson: "Die Datei enthält kein gültiges JSON",
    notAnExport: "Die Datei ist kein Export des AGROVOC Annotators",
    invalidAnnotation: "Die Datei enthält eine ungültige Annotation",
    invalidOwnConcept: "Die Datei enthält ein ungültiges eigenes Konzept",
    unclosedQuote: "Eine CSV-Zelle in Anführungszeichen wird nie geschlossen",
    noTextColumn: "Die erste Zeile muss eine Spalte „text“ enthalten",
    noTextInEntry: (position) => `Eintrag ${position} hat kein Feld „text“`,
    notAnArray: "Die Datei enthält kein JSON-Array",
    emptyList: "Die Liste enthält keine Texte",
    mixedFiles: "Bitte entweder eine JSON- oder CSV-Datei oder nur Textdateien auswählen",
    listTooLarge:
      "Sie passt nicht in den Browserspeicher. Bitte die Liste aufteilen oder zuerst fertige Listen löschen",
  },
};
