# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Single-user web app for linking passages of a text to AGROVOC concept URIs. Vite, React and TypeScript, without a backend.

## Commands

- `npm run dev`: development server
- `npm run build`: type check and production build into `dist/`
- `npm run typecheck`: type check only
- `npm test`: all tests (Vitest)
- `npx vitest run src/annotations.test.ts -t "round-trips JSON"`: a single test

There is no linter.

`Dockerfile` builds the app and serves it with nginx (`nginx.conf`) on port 8080. It may be served over plain HTTP, where browsers disable APIs that need a secure context, such as `crypto.randomUUID`; use `uuid()` instead.

## Architecture

- `App.tsx` owns all state (documents, pending selection, active annotation) and saves the documents to `localStorage` on every change. It listens to `storage` events so that several open tabs do not overwrite each other.
- `annotations.ts` holds the data model and the pure logic. `storage.ts` handles persistence and JSON import/export.
- `lists.ts` imports and exports lists of texts. A list is not an entity of its own: its documents share a `list` name, and `ListBar.tsx` navigates between them. `sourceId` keeps the id from the imported file for exports; `id` is always generated.
- `ownConcepts.ts` holds concepts the user created because AGROVOC lacks them. They are shared by all documents, stored under their own `localStorage` key and identified by `urn:uuid:` URIs. Annotations and relations keep copies of label and language, so changes to a concept must go through `putConcept` and `refreshAnnotations`. Full JSON exports embed the own concepts they use as `ownConcepts`.
- `useConceptSearch.ts` searches own concepts and AGROVOC together, for the search panel and the relation pickers in `ConceptForm.tsx`.
- `i18n/` holds all visible texts, one file per language. `en.ts` defines the keys (`Messages`), so the type check fails if another language is incomplete. Components read texts with `useI18n()`. Code outside of components throws `AppError` with a reason that is translated when shown; messages kept in state are functions of the texts for the same reason. Changing the interface language also sets the AGROVOC search language, which can then be changed on its own.
- `agrovoc.ts` calls the public Skosmos REST API of AGROVOC directly from the browser (it allows CORS). Search is by label prefix in one language; a query that is a URI is looked up as a concept instead.

Annotations are standoff: offsets into the plain text, which is never modified by annotating. Consequences:

- Annotations may overlap, and one passage may have several concepts. `segmentText` cuts the text at every boundary so it can be rendered flat.
- `AnnotatedText` derives offsets from the DOM selection, so its container must render exactly the document text. Any extra text node in it (badges, labels) shifts the offsets.
- Text changes must go through `remapAnnotations`, which assumes a single contiguous edit.
- Text always uses `\n`, because textareas normalise line breaks. Imports convert offsets accordingly.
- Offsets, also in exports, are UTF-16 code units. They differ from Python string indices after characters such as emoji.
