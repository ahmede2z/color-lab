# ColorLab Stage 4: Documents Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep data sheets and references inside ColorLab, and reach them from the records they belong to.

**Architecture:** A document is one folder: `record.json` plus every file version. Files are streamed to a temporary name, then renamed. Links are stored on the document, so other record files do not change.

**Tech Stack:** As stage 3. No AI, no internet.

**Spec:** `docs/superpowers/specs/2026-12-26-colorlab-design.md`, section 6 "Documents". PRD 5.7 and workflow D.

## Global Constraints

- 100 MB per file. Several files can be uploaded together.
- PDFs, images and plain text open inside ColorLab. Everything else is downloaded.
- Replacing a file keeps the earlier one and every link.
- Search covers the details entered, not text inside files.

## Decisions for this stage

- Uploading creates the document at once, titled with the file's name. Details can be added then or later.
- The file list belongs to the helper. Saving details can never change it.
- Web pages and SVG drawings are only downloaded, because they can contain scripts.
- Plain text that is not UTF-8 is read as Windows Arabic.

## Review Focus

1. Names with Arabic letters, or characters Windows does not allow (Task 1).
2. An upload that stops halfway leaves nothing behind (Task 1).
3. Details being edited while the file is replaced: both are kept (Task 2).
4. The file was removed from the data folder by hand: a clear message (Task 1).
5. Two files with the same name: two separate documents (Task 1).

---

### Task 1: File storage

**Files:** Create `server/documents.ts`, `server/documents.test.ts`. Modify `shared/records.ts`, `shared/links.ts`, `server/records.ts`, `server/record-routes.ts`.

**Interfaces:**
- `DocumentData` with `files: { number; name; size; uploadedAt }[]` and `links: { collection; id; name }[]`
- `POST /api/documents` and `POST /api/documents/:id/files` take the file as the body, its name in `X-File-Name`, and for the second its `X-Revision`
- `GET /api/documents/:id/files/:number`, with `?download=1` to save it

- [ ] Write failing tests, implement, pass, commit.

### Task 2: Document screens

**Files:** Create `web/src/pages/Documents.tsx`, `web/src/pages/Document.tsx`, `web/src/ui/Upload.tsx`. Remove `Upcoming.tsx`. Test `e2e/documents.spec.ts`.

- [ ] Browser tests: workflow D, several files, replace while editing, wrong size, delete and restore, search.

### Task 3: Documents on related records

**Files:** Create `web/src/ui/DocumentPanel.tsx`. Modify the material, supplier, recipe, color and fabric pages.

- [ ] Browser tests: attach, upload in place, remove a link, and a recipe showing its materials' documents.

### Task 4: Finish

- [ ] Run every check, look at screenshots in both languages, update `README.md`, rebuild and check the package.
