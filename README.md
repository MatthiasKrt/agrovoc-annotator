# AGROVOC Annotator

A local web app for linking words and passages in a text to concepts from [AGROVOC](https://agrovoc.fao.org/), the FAO's multilingual agricultural thesaurus. You can search AGROVOC directly in the app.

## Getting started

Requires [Node.js](https://nodejs.org/) (developed with version 22) and an internet connection for the AGROVOC search.

```
npm install
npm run dev
```

Then open the address shown in the terminal, normally http://localhost:5173.

## Usage

1. Paste a text, or open a `.txt`, `.md` or `.json` file, then click **Start annotating**.
2. Mark one or more words by dragging, or double-click a single word. The search starts with the marked text.
3. Click a search result to link it to the marked text. ↗ opens the concept's AGROVOC page.

A passage can have several concepts, and passages can overlap. Click an overlap repeatedly to cycle through its annotations.

If you edit the text later, annotations move with their words. An annotation is removed only if all of its text is deleted or replaced.

### Search

- The search finds labels and synonyms that begin with the search term, in the selected language.
- Use `*` as a wildcard, for example `*wheat`.
- Paste a concept URI to look up that concept directly.

## Saving and exporting

Documents are saved automatically in the browser's local storage. They exist only in that browser and at that address, and clearing the browser data deletes them. **Use Export JSON as a backup.**

| Format | Content |
| --- | --- |
| JSON | Title, text and annotations. Can be opened in the app again. |
| Minimal JSON | Text and concepts with counts, without positions. Cannot be opened in the app again. |
| CSV | One row per annotation: `start`, `end`, `text`, `uri`, `label`, `lang` |

A minimal JSON export:

```json
{
  "id": "b1d7a0de-5a0f-4c5e-8f43-0c1f5f6f2f9e",
  "text": "Farmers grow maize. Maize needs water, and maize needs sun.",
  "concepts": [
    { "uri": "http://aims.fao.org/aos/agrovoc/c_12332", "label": "maize", "count": 2, "text": "maize" },
    { "uri": "http://aims.fao.org/aos/agrovoc/c_12332", "label": "maize", "count": 1, "text": "Maize" }
  ]
}
```

`id` identifies the document in the app. `count` is the number of annotations with the same concept and exactly the same marked text (`text`); occurrences that are not annotated are not counted.

An annotation in the full JSON export:

```json
{
  "id": "3f0c9a52-6c1e-4c57-9d0b-2f4f1f0f7a11",
  "start": 13,
  "end": 18,
  "concept": {
    "uri": "http://aims.fao.org/aos/agrovoc/c_12332",
    "label": "maize",
    "lang": "en"
  },
  "text": "maize"
}
```

`start` is the position of the first character, counted from 0, and `end` is the position after the last one. Positions are UTF-16 code units, as in JavaScript. In languages that count differently, such as Python, they are off after characters like emoji.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Unit tests |
| `npm run typecheck` | Type check |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build locally |

The app is built with Vite, React and TypeScript and has no backend. It calls the public AGROVOC REST API from the browser. See [CLAUDE.md](CLAUDE.md) for the architecture.
