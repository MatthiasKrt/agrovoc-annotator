/** English texts. This file defines which texts exist; every other language must provide the same ones. */
export const en = {
  languageName: "English",
  uiLanguage: "Language",

  // Header
  appName: "AGROVOC Annotator",
  document: "Document",
  untitled: "Untitled",
  newDocument: "New",
  openFile: "Open file…",
  importList: "Import list…",
  deleteDocument: "Delete",
  exportJson: "Export JSON",
  exportMinimalJson: "Export minimal JSON",
  exportCsv: "Export CSV",
  listFiles: "List files",
  dismiss: "Dismiss",

  // Text
  title: "Title",
  text: "Text",
  textPlaceholder: "Paste or type your text here, then choose “Start annotating”.",
  startAnnotating: "Start annotating",
  editText: "Edit text",

  // List of texts
  list: "List",
  previous: "Previous",
  next: "Next",
  position: (index: number, total: number) => `${index} of ${total}`,
  doneNext: "Done, next",
  done: "Done",
  reopen: "Reopen",
  finishedTexts: "Finished texts",
  progress: (done: number, total: number) => (done === total ? "All done" : `${done} done`),
  exportList: "Export list",
  exportListMinimal: "Export list (minimal)",
  deleteList: "Delete list",
  textFilesListName: "Text files",

  // Search
  searchAgrovoc: "Search AGROVOC",
  /** The marked text is shown between the two parts. */
  linkTo: ["Link ", " to:"],
  markText: "Mark text to link it to a concept.",
  searchPlaceholder: "Term or concept URI",
  searchLanguage: "Search language",
  searching: "Searching…",
  searchFailed: (reason: string) => `Search failed: ${reason}`,
  uriNotFound: "No AGROVOC concept with this URI has a label in this language.",
  termNotFound: "Not found in AGROVOC. Try the singular or plural, a shorter term, or another language.",
  matched: (label: string) => `(matched “${label}”)`,
  broader: (labels: string) => `Broader: ${labels}`,
  narrower: (labels: string) => `Narrower: ${labels}`,
  openInAgrovoc: "Open in AGROVOC",

  // Annotations
  annotations: (count: number) => `Annotations (${count})`,
  removeAnnotation: (label: string) => `Remove annotation ${label}`,

  // Own concepts
  ownConcept: "Own concept",
  ownConcepts: (count: number) => `Own concepts (${count})`,
  createOwnConcept: "Create own concept",
  createOwnConceptFor: (label: string) => `Create own concept “${label}”`,
  editOwnConcept: "Edit own concept",
  exportOwnConcepts: "Export own concepts",
  edit: "Edit",
  editConcept: (label: string) => `Edit ${label}`,
  deleteConcept: (label: string) => `Delete ${label}`,
  /** The marked text is shown between the two parts. */
  conceptFor: ["For ", ""],
  label: "Label",
  labelLanguage: "Label language",
  duplicateLabel: "You already have an own concept with this label.",
  description: "Description",
  optional: "optional",
  broaderConcepts: "Broader concepts",
  broaderHint: "more general, optional",
  searchBroader: "Search broader concepts",
  narrowerConcepts: "Narrower concepts",
  narrowerHint: "more specific, optional",
  searchNarrower: "Search narrower concepts",
  relationPlaceholder: "Search AGROVOC and own concepts",
  noConceptsToAdd: "No concepts to add.",
  removeRelation: (label: string) => `Remove ${label}`,
  save: "Save",
  create: "Create",
  createAndLink: "Create and link",
  cancel: "Cancel",

  // Confirmations
  confirmDeleteDocument: (title: string) => `Delete “${title}” and its annotations?`,
  confirmDeleteList: (name: string, count: number) =>
    `Delete the list “${name}” with ${count} ${count === 1 ? "text" : "texts"} and all annotations?`,
  confirmDeleteConcept: (label: string, uses: number) =>
    `Delete the own concept “${label}”?` +
    (uses > 0 ? ` This also removes ${uses} ${uses === 1 ? "annotation" : "annotations"} in your texts.` : ""),

  // Notices
  listImported: (name: string, count: number, skipped: number) =>
    `Imported ${count} ${count === 1 ? "text" : "texts"} as “${name}”.` +
    (skipped > 0 ? ` Skipped ${skipped} without text.` : ""),
  conceptsAdded: (count: number) =>
    `Added ${count} own ${count === 1 ? "concept" : "concepts"}. Concepts you already had were not changed.`,

  // Errors
  saveFailed: "Could not save: browser storage is full or blocked. Export your work as JSON.",
  openFailed: (file: string, reason: string) => `Could not open ${file}: ${reason}`,
  importFailed: (reason: string) => `Could not import the list: ${reason}`,
  /** Reasons, shown after a colon. */
  reasons: {
    network: "AGROVOC could not be reached",
    status: (status: number) => `AGROVOC answered with status ${status}`,
    invalidJson: "the file is not valid JSON",
    notAnExport: "the file is not an AGROVOC Annotator export",
    invalidAnnotation: "the file contains an invalid annotation",
    invalidOwnConcept: "the file contains an invalid own concept",
    unclosedQuote: "a quoted CSV cell is never closed",
    noTextColumn: "the first row must name a column “text”",
    noTextInEntry: (position: number) => `entry ${position} has no “text”`,
    notAnArray: "the file does not contain a JSON array",
    emptyList: "the list contains no texts",
    mixedFiles: "choose either one JSON or CSV file, or only text files",
    listTooLarge: "it does not fit into the browser storage. Split it, or delete finished lists first",
  },
};

export type Messages = typeof en;
